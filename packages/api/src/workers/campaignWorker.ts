import Bull from 'bull';
import { logger } from '../utils/logger';
import { AppDataSource } from '../config/database';
import { Campaign, CampaignStatus } from '../models/Campaign';
import { Contact, ContactStatus } from '../models/Contact';
import { Template } from '../models/Template';
import { CampaignEvent, CampaignEventType } from '../models/CampaignEvent';
import { emailService } from '../services/emailService';
import { renderTemplate } from '@campaign/shared';

const shouldUseRealQueues = process.env.NODE_ENV !== 'test';

function createNoopQueue() {
  const queue: any = {
    process: () => queue,
    on: () => queue,
    add: async () => undefined,
    addBulk: async () => undefined,
    close: async () => undefined,
    removeAllListeners: () => undefined,
  };
  return queue;
}

export const campaignQueue = shouldUseRealQueues
  ? new Bull('campaign-execution', {
      redis: process.env.REDIS_URL || 'redis://localhost:6379',
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 200,
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    })
  : createNoopQueue();

export const emailQueue = shouldUseRealQueues
  ? new Bull('email-sending', {
      redis: process.env.REDIS_URL || 'redis://localhost:6379',
      defaultJobOptions: {
        removeOnComplete: 1000,
        removeOnFail: 500,
        attempts: 5,
        backoff: { type: 'exponential', delay: 2000 },
      },
    })
  : createNoopQueue();

const BATCH_SIZE = 100;

if (shouldUseRealQueues) {
  // Campaign execution worker: resolves audience + queues per-contact email jobs
  campaignQueue.process('execute-campaign', async (job: any) => {
    const { campaignId } = job.data;
    logger.info(`Starting campaign execution: ${campaignId}`);

    const campaignRepo = AppDataSource.getRepository(Campaign);
    const contactRepo = AppDataSource.getRepository(Contact);
    const campaign = await campaignRepo.findOne({ where: { id: campaignId } });

    if (!campaign || campaign.status !== CampaignStatus.RUNNING) {
      logger.warn(`Campaign ${campaignId} is not in RUNNING state, skipping`);
      return;
    }

    try {
      // Fetch active contacts for the organization
      const contacts = await contactRepo.find({
        where: { organizationId: campaign.organizationId, status: ContactStatus.ACTIVE },
        select: ['id', 'email', 'firstName', 'lastName'],
      });

      campaign.totalRecipients = contacts.length;
      await campaignRepo.save(campaign);

      logger.info(`Campaign ${campaignId}: queuing ${contacts.length} contacts in batches of ${BATCH_SIZE}`);

      // Queue in batches
      for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
        const batch = contacts.slice(i, i + BATCH_SIZE);
        const jobs = batch.map((contact) => ({
          name: 'send-email',
          data: {
            campaignId,
            contactId: contact.id,
            to: contact.email,
            firstName: contact.firstName || '',
            templateId: campaign.templateId,
            organizationId: campaign.organizationId,
          },
        }));
        await emailQueue.addBulk(jobs);
      }

      logger.info(`Campaign ${campaignId}: all ${contacts.length} jobs queued`);
    } catch (error) {
      logger.error(`Campaign ${campaignId} failed:`, error);
      campaign.status = CampaignStatus.FAILED;
      await campaignRepo.save(campaign);
      throw error;
    }
  });

  // Email sending worker: renders template + sends real email
  emailQueue.process('send-email', async (job: any) => {
    const { to, campaignId, contactId, firstName, templateId, organizationId } = job.data;
    const campaignRepo = AppDataSource.getRepository(Campaign);
    const templateRepo = AppDataSource.getRepository(Template);

    let subject = 'A message for you';
    let html = `<p>Hello ${firstName || 'there'},</p>`;

    if (templateId) {
      const template = await templateRepo.findOne({ where: { id: templateId, organizationId } });
      if (template) {
        subject = renderTemplate(template.subject || subject, { firstName: firstName || 'there' });
        html = renderTemplate(template.htmlContent || template.content, { firstName: firstName || 'there' });
      }
    }

    const result = await emailService.sendCampaignEmail(to, subject, html, campaignId, contactId);

    // Increment sent counter atomically and log the event
    if (result.success) {
      await campaignRepo
        .createQueryBuilder()
        .update(Campaign)
        .set({ totalSent: () => '"totalSent" + 1' })
        .where('id = :id', { id: campaignId })
        .execute();
        
      await AppDataSource.getRepository(CampaignEvent).insert({
        campaignId,
        contactId,
        organizationId,
        type: CampaignEventType.SENT,
      });
    }

    logger.info(`Email ${result.success ? '✓ sent' : '✗ failed'} → ${to} [campaign ${campaignId}]`);
  });

  // Error listeners
  campaignQueue.on('failed', (job: any, err: Error) => {
    logger.error(`Campaign job ${job.id} failed:`, err);
  });

  emailQueue.on('failed', (job: any, err: Error) => {
    logger.error(`Email job ${job.id} failed:`, err);
  });
}

export async function startWorkers(): Promise<void> {
  logger.info('Campaign and email workers started');
}

export async function stopWorkers(): Promise<void> {
  await Promise.allSettled([campaignQueue.close(), emailQueue.close()]);
  campaignQueue.removeAllListeners();
  emailQueue.removeAllListeners();
  logger.info('Workers stopped');
}

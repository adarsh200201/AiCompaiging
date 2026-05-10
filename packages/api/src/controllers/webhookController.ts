import { Router, Request, Response } from 'express';
import { logger } from '../utils/logger';
import { AppDataSource } from '../config/database';
import { Campaign } from '../models/Campaign';
import { Contact, ContactStatus } from '../models/Contact';
import { CampaignEvent, CampaignEventType } from '../models/CampaignEvent';

export const webhookRouter = Router();

interface EmailEvent {
  event: string;
  email: string;
  campaign_id?: string;
  contact_id?: string;
  timestamp?: number;
  url?: string;
}

async function updateCampaignCounter(campaignId: string, field: keyof Campaign): Promise<void> {
  if (!campaignId) return;
  const repo = AppDataSource.getRepository(Campaign);
  await repo
    .createQueryBuilder()
    .update(Campaign)
    .set({ [field]: () => `"${field}" + 1` })
    .where('id = :id', { id: campaignId })
    .execute();
}

async function logEvent(campaignId: string, contactId: string | undefined, eventUrlEmail: string, type: CampaignEventType, meta?: Record<string, any>) {
  if (!campaignId) return;
  const repo = AppDataSource.getRepository(CampaignEvent);
  
  // Try to find contactId if email is provided but no contactId
  let cid = contactId;
  let organizationId = '';
  
  const campaign = await AppDataSource.getRepository(Campaign).findOne({ where: { id: campaignId }, select: ['organizationId'] });
  if (campaign) {
    organizationId = campaign.organizationId;
    if (!cid && eventUrlEmail) {
      const contact = await AppDataSource.getRepository(Contact).findOne({ where: { email: eventUrlEmail.toLowerCase(), organizationId }});
      if (contact) cid = contact.id;
    }
  }

  if (organizationId) {
    await repo.insert({
      campaignId,
      contactId: cid,
      organizationId,
      type,
      metadata: meta,
    });
  }
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

async function updateContactStatus(
  email: string,
  status: ContactStatus,
): Promise<void> {
  if (!email) return;

  const repo = AppDataSource.getRepository(Contact);
  await repo
    .createQueryBuilder()
    .update(Contact)
    .set({ status })
    .where('email = :email', { email: email.toLowerCase() })
    .execute();
}

async function updateContactStatusByPhone(
  phone: string,
  status: ContactStatus,
): Promise<void> {
  if (!phone) return;

  const cleanedPhone = normalizePhone(phone);
  const repo = AppDataSource.getRepository(Contact);
  await repo
    .createQueryBuilder()
    .update(Contact)
    .set({ status })
    .where(
      "REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', '') = :phone",
      { phone: cleanedPhone },
    )
    .execute();
}

async function logSmsEvent(
  campaignId: string,
  contactId: string | undefined,
  phone: string,
  type: CampaignEventType,
  meta?: Record<string, any>,
) {
  if (!campaignId) return;

  const repo = AppDataSource.getRepository(CampaignEvent);

  let cid = contactId;
  let organizationId = '';

  const campaign = await AppDataSource.getRepository(Campaign).findOne({
    where: { id: campaignId },
    select: ['organizationId'],
  });

  if (campaign) {
    organizationId = campaign.organizationId;
    if (!cid && phone) {
      const normalizedPhone = normalizePhone(phone);
      const contact = await AppDataSource.getRepository(Contact)
        .createQueryBuilder('contact')
        .where(
          "REPLACE(REPLACE(REPLACE(REPLACE(contact.phone, ' ', ''), '-', ''), '(', ''), ')', '') = :phone",
          { phone: normalizedPhone },
        )
        .select(['contact.id'])
        .getOne();

      if (contact) cid = contact.id;
    }
  }

  if (organizationId) {
    await repo.insert({
      campaignId,
      contactId: cid,
      organizationId,
      type,
      metadata: meta,
    });
  }
}

// POST /api/v1/webhooks/email/events
// Handles email provider webhooks (SendGrid, Mailgun, etc.)
webhookRouter.post('/email/events', async (req: Request, res: Response): Promise<void> => {
  const events: EmailEvent[] = Array.isArray(req.body) ? req.body : [req.body];

  for (const event of events) {
    const { event: type, email, campaign_id, contact_id } = event;

    try {
      logger.info(`Email webhook: ${type} for ${email}`);

      switch (type) {
        case 'delivered':
          await updateCampaignCounter(campaign_id!, 'totalDelivered');
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.DELIVERED);
          break;

        case 'open':
          await updateCampaignCounter(campaign_id!, 'totalOpened');
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.OPENED);
          // Update contact last contacted
          if (email) {
            await AppDataSource.getRepository(Contact)
              .createQueryBuilder()
              .update(Contact)
              .set({ emailsOpened: () => '"emailsOpened" + 1' })
              .where('email = :email', { email: email.toLowerCase() })
              .execute();
          }
          break;

        case 'click':
          await updateCampaignCounter(campaign_id!, 'totalClicked');
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.CLICKED, { url: event.url });
          if (email) {
            await AppDataSource.getRepository(Contact)
              .createQueryBuilder()
              .update(Contact)
              .set({ emailsClicked: () => '"emailsClicked" + 1' })
              .where('email = :email', { email: email.toLowerCase() })
              .execute();
          }
          break;

        case 'bounce':
        case 'blocked':
          await updateCampaignCounter(campaign_id!, 'totalBounced');
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.BOUNCED);
          await updateContactStatus(email, ContactStatus.BOUNCED);
          break;

        case 'unsubscribe':
          await updateCampaignCounter(campaign_id!, 'totalUnsubscribed');
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.UNSUBSCRIBED);
          await updateContactStatus(email, ContactStatus.UNSUBSCRIBED);
          break;

        case 'spamreport':
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.SPAM);
          await updateContactStatus(email, ContactStatus.SPAM);
          break;

        default:
          logger.warn(`Unhandled webhook event type: ${type}`);
      }
    } catch (err) {
      logger.error(`Webhook processing error for event ${type}:`, err);
    }
  }

  res.status(200).json({ received: true, count: events.length });
});

interface SmsEvent {
  event: string;
  phone?: string;
  to?: string;
  from?: string;
  campaign_id?: string;
  contact_id?: string;
  timestamp?: number;
  url?: string;
}

// POST /api/v1/webhooks/sms/events
webhookRouter.post('/sms/events', async (req: Request, res: Response): Promise<void> => {
  const events: SmsEvent[] = Array.isArray(req.body) ? req.body : [req.body];

  for (const event of events) {
    const { event: type, phone, to, from, campaign_id, contact_id } = event;
    const phoneNumber = phone || to || from || '';

    try {
      logger.info(`SMS webhook: ${type} for ${phoneNumber}`);

      switch (type) {
        case 'delivered':
          await updateCampaignCounter(campaign_id!, 'totalDelivered');
          await logSmsEvent(campaign_id!, contact_id, phoneNumber, CampaignEventType.DELIVERED);
          break;

        case 'click':
          await updateCampaignCounter(campaign_id!, 'totalClicked');
          await logSmsEvent(campaign_id!, contact_id, phoneNumber, CampaignEventType.CLICKED, { url: event.url });
          break;

        case 'failed':
        case 'undelivered':
          await updateCampaignCounter(campaign_id!, 'totalBounced');
          await logSmsEvent(campaign_id!, contact_id, phoneNumber, CampaignEventType.BOUNCED);
          await updateContactStatusByPhone(phoneNumber, ContactStatus.BOUNCED);
          break;

        case 'unsubscribe':
        case 'optout':
          await updateCampaignCounter(campaign_id!, 'totalUnsubscribed');
          await logSmsEvent(campaign_id!, contact_id, phoneNumber, CampaignEventType.UNSUBSCRIBED);
          await updateContactStatusByPhone(phoneNumber, ContactStatus.UNSUBSCRIBED);
          break;

        case 'spam':
        case 'spamreport':
          await logSmsEvent(campaign_id!, contact_id, phoneNumber, CampaignEventType.SPAM);
          await updateContactStatusByPhone(phoneNumber, ContactStatus.SPAM);
          break;

        default:
          logger.warn(`Unhandled SMS webhook event type: ${type}`);
      }
    } catch (err) {
      logger.error(`SMS webhook processing error for event ${type}:`, err);
    }
  }

  res.status(200).json({ received: true, count: events.length });
});

// GET /api/v1/track/open/:campaignId/:contactId (email open pixel)
webhookRouter.get(
  '/track/open/:campaignId/:contactId',
  async (req: Request, res: Response): Promise<void> => {
    const { campaignId, contactId } = req.params;
    try {
      await updateCampaignCounter(campaignId, 'totalOpened');
      await logEvent(campaignId, contactId, '', CampaignEventType.OPENED);
      logger.info(`Open tracked: campaign=${campaignId} contact=${contactId}`);
    } catch (err) {
      logger.error('Error tracking open:', err);
    }
    // Return 1x1 transparent GIF
    const pixel = Buffer.from(
      'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      'base64',
    );
    res.writeHead(200, {
      'Content-Type': 'image/gif',
      'Content-Length': pixel.length,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
    res.end(pixel);
  },
);

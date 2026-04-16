import { Router, Request, Response } from 'express';
import { logger } from '../utils/logger';
import { AppDataSource } from '../config/database';
import { Campaign } from '../models/Campaign';
import { Contact } from '../models/Contact';
import { CampaignEvent, CampaignEventType } from '../models/CampaignEvent';

export const webhookRouter = Router();

interface EmailEvent {
  event: string;
  email: string;
  campaign_id?: string;
  contact_id?: string;
  timestamp?: number;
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

async function updateContactStatus(
  email: string,
  status: 'unsubscribed' | 'bounced' | 'spam',
): Promise<void> {
  const repo = AppDataSource.getRepository(Contact);
  await repo
    .createQueryBuilder()
    .update(Contact)
    .set({ status })
    .where('email = :email', { email: email.toLowerCase() })
    .execute();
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
          await updateContactStatus(email, 'bounced');
          break;

        case 'unsubscribe':
          await updateCampaignCounter(campaign_id!, 'totalUnsubscribed');
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.UNSUBSCRIBED);
          await updateContactStatus(email, 'unsubscribed');
          break;

        case 'spamreport':
          await logEvent(campaign_id!, contact_id, email, CampaignEventType.SPAM);
          await updateContactStatus(email, 'spam');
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

// POST /api/v1/webhooks/sms/events
webhookRouter.post('/sms/events', async (req: Request, res: Response): Promise<void> => {
  logger.info('SMS webhook received', req.body);
  // TODO: Handle SMS delivery/click events
  res.status(200).json({ received: true });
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

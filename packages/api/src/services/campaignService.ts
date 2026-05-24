import { AppDataSource } from '../config/database';
import { Campaign, CampaignStatus, CampaignType } from '../models/Campaign';
import { createError } from '../middleware/errorHandler';
import { cacheGet, cacheSet, cacheDel } from '../config/redis';
import { campaignQueue } from '../workers/campaignWorker';
import { logger } from '../utils/logger';

interface FindAllOptions {
  organizationId: string;
  page: number;
  limit: number;
  status?: CampaignStatus;
  type?: CampaignType;
  search?: string;
}

interface CreateCampaignDto {
  name: string;
  type: CampaignType;
  description?: string;
  templateId?: string;
  audienceFilters?: Record<string, unknown>;
  settings?: Record<string, unknown>;
  scheduledAt?: Date;
  organizationId: string;
  createdById: string;
}

export class CampaignService {
  private campaignRepo = AppDataSource.getRepository(Campaign);

  async findAll(options: FindAllOptions): Promise<{ data: Campaign[]; total: number; page: number; limit: number }> {
    const { organizationId, page, limit, status, type, search } = options;

    const qb = this.campaignRepo
      .createQueryBuilder('c')
      .where('c.organizationId = :organizationId', { organizationId })
      .orderBy('c.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (status) qb.andWhere('c.status = :status', { status });
    if (type) qb.andWhere('c.type = :type', { type });
    if (search) qb.andWhere('c.name ILIKE :search', { search: `%${search}%` });

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findById(id: string, organizationId: string): Promise<Campaign> {
    const cacheKey = `campaign:${id}`;
    const cached = await cacheGet<Campaign>(cacheKey);
    if (cached) return cached;

    const campaign = await this.campaignRepo.findOne({
      where: { id, organizationId },
      relations: ['createdBy'],
    });
    if (!campaign) throw createError('Campaign not found', 404, 'NOT_FOUND');

    await cacheSet(cacheKey, campaign, 300);
    return campaign;
  }

  async create(dto: CreateCampaignDto): Promise<Campaign> {
    const campaign = this.campaignRepo.create(dto);
    await this.campaignRepo.save(campaign);
    logger.info(`Campaign created: ${campaign.id}`);
    return campaign;
  }

  async update(id: string, organizationId: string, updates: Partial<Campaign>): Promise<Campaign> {
    const campaign = await this.findById(id, organizationId);

    if (campaign.status === CampaignStatus.RUNNING) {
      throw createError('Cannot update a running campaign', 400, 'CAMPAIGN_RUNNING');
    }

    Object.assign(campaign, updates);
    await this.campaignRepo.save(campaign);
    await cacheDel(`campaign:${id}`);
    return campaign;
  }

  async delete(id: string, organizationId: string): Promise<void> {
    const campaign = await this.findById(id, organizationId);
    if (campaign.status === CampaignStatus.RUNNING) {
      throw createError('Cannot delete a running campaign', 400, 'CAMPAIGN_RUNNING');
    }
    await this.campaignRepo.remove(campaign);
    await cacheDel(`campaign:${id}`);
  }

  async launch(id: string, organizationId: string): Promise<Campaign> {
    const campaign = await this.findById(id, organizationId);

    if (![CampaignStatus.DRAFT, CampaignStatus.PAUSED, CampaignStatus.SCHEDULED].includes(campaign.status)) {
      throw createError(`Cannot launch campaign with status: ${campaign.status}`, 400, 'INVALID_STATUS');
    }

    campaign.status = CampaignStatus.RUNNING;
    campaign.startedAt = new Date();
    await this.campaignRepo.save(campaign);
    await cacheDel(`campaign:${id}`);

    // Queue the campaign execution
    await campaignQueue.add('execute-campaign', { campaignId: id }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });

    logger.info(`Campaign launched: ${id}`);
    return campaign;
  }

  async pause(id: string, organizationId: string): Promise<Campaign> {
    const campaign = await this.findById(id, organizationId);

    if (campaign.status !== CampaignStatus.RUNNING) {
      throw createError('Only running campaigns can be paused', 400, 'INVALID_STATUS');
    }

    campaign.status = CampaignStatus.PAUSED;
    await this.campaignRepo.save(campaign);
    await cacheDel(`campaign:${id}`);
    return campaign;
  }

  async resume(id: string, organizationId: string): Promise<Campaign> {
    const campaign = await this.findById(id, organizationId);

    if (campaign.status !== CampaignStatus.PAUSED) {
      throw createError('Only paused campaigns can be resumed', 400, 'INVALID_STATUS');
    }

    campaign.status = CampaignStatus.RUNNING;
    campaign.pausedAt = null!;
    await this.campaignRepo.save(campaign);
    await cacheDel(`campaign:${id}`);

    await campaignQueue.add('execute-campaign', { campaignId: id }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });

    return campaign;
  }

  async getStats(id: string, organizationId: string): Promise<Record<string, number>> {
    const campaign = await this.findById(id, organizationId);
    return {
      totalRecipients: campaign.totalRecipients,
      totalSent: campaign.totalSent,
      totalDelivered: campaign.totalDelivered,
      totalOpened: campaign.totalOpened,
      totalClicked: campaign.totalClicked,
      totalBounced: campaign.totalBounced,
      totalUnsubscribed: campaign.totalUnsubscribed,
      openRate: campaign.openRate,
      clickRate: campaign.clickRate,
    };
  }
}

import { AppDataSource } from '../config/database';
import { Campaign } from '../models/Campaign';
import { Contact } from '../models/Contact';
import { CampaignEvent } from '../models/CampaignEvent';
import { cacheGet, cacheSet } from '../config/redis';
import { startOfDay, subDays, format } from 'date-fns';

interface DateRange {
  startDate?: string;
  endDate?: string;
}

export class AnalyticsService {
  private campaignRepo = AppDataSource.getRepository(Campaign);
  private contactRepo = AppDataSource.getRepository(Contact);
  private eventRepo = AppDataSource.getRepository(CampaignEvent);

  async getOverview(
    organizationId: string,
    dateRange: DateRange,
  ): Promise<{
    totalCampaigns: number;
    totalContacts: number;
    totalSent: number;
    totalOpened: number;
    totalClicked: number;
    avgOpenRate: number;
    avgClickRate: number;
    chartData: Array<{ date: string; sent: number; opened: number; clicked: number }>;
  }> {
    const cacheKey = `analytics:overview:${organizationId}`;
    const cached = (await cacheGet(cacheKey)) as {
      totalCampaigns: number;
      totalContacts: number;
      totalSent: number;
      totalOpened: number;
      totalClicked: number;
      avgOpenRate: number;
      avgClickRate: number;
      chartData: Array<{ date: string; sent: number; opened: number; clicked: number }>;
    } | null;
    if (cached) return cached;

    const [totalCampaigns, totalContacts, campaigns] = await Promise.all([
      this.campaignRepo.count({ where: { organizationId } }),
      this.contactRepo.count({ where: { organizationId } }),
      this.campaignRepo.find({ where: { organizationId } }),
    ]);

    const totalSent = campaigns.reduce((sum, c) => sum + c.totalSent, 0);
    const totalOpened = campaigns.reduce((sum, c) => sum + c.totalOpened, 0);
    const totalClicked = campaigns.reduce((sum, c) => sum + c.totalClicked, 0);

    const thirtyDaysAgo = subDays(new Date(), 30);
    const dateQuery = `
      SELECT DATE("createdAt") as date,
             COUNT(*) FILTER (WHERE type = 'sent') as sent,
             COUNT(*) FILTER (WHERE type = 'opened') as opened,
             COUNT(*) FILTER (WHERE type = 'clicked') as clicked
      FROM campaign_events
      WHERE "organizationId" = $1 AND "createdAt" >= $2
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `;
    const rawEvents = (await this.eventRepo.query(dateQuery, [organizationId, thirtyDaysAgo])) || [];

    const chartData = rawEvents.map((r: any) => ({
      date: format(new Date(r.date), 'MMM dd'),
      sent: parseInt(r.sent, 10),
      opened: parseInt(r.opened, 10),
      clicked: parseInt(r.clicked, 10),
    }));

    const overview = {
      totalCampaigns,
      totalContacts,
      totalSent,
      totalOpened,
      totalClicked,
      avgOpenRate: totalSent > 0 ? (totalOpened / totalSent) * 100 : 0,
      avgClickRate: totalSent > 0 ? (totalClicked / totalSent) * 100 : 0,
      chartData, // new!
    };

    await cacheSet(cacheKey, overview, 300);
    return overview;
  }

  async getCampaignAnalytics(campaignId: string, organizationId: string, granularity: 'hour' | 'day' | 'week') {
    const campaign = await this.campaignRepo.findOne({ where: { id: campaignId, organizationId } });
    if (!campaign) return null;

    const rawEvents = (await this.eventRepo.query(`
      SELECT DATE("createdAt") as date,
             COUNT(*) FILTER (WHERE type = 'sent') as sent,
             COUNT(*) FILTER (WHERE type = 'opened') as opened,
             COUNT(*) FILTER (WHERE type = 'clicked') as clicked
      FROM campaign_events
      WHERE "campaignId" = $1
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `, [campaignId])) || [];

    const timeSeries = rawEvents.map((r: any) => ({
      date: format(new Date(r.date), 'MMM dd'),
      sent: parseInt(r.sent, 10),
      opened: parseInt(r.opened, 10),
      clicked: parseInt(r.clicked, 10),
    }));

    return {
      campaign: {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
      },
      metrics: {
        sent: campaign.totalSent,
        delivered: campaign.totalDelivered,
        opened: campaign.totalOpened,
        clicked: campaign.totalClicked,
        bounced: campaign.totalBounced,
        unsubscribed: campaign.totalUnsubscribed,
        openRate: campaign.openRate,
        clickRate: campaign.clickRate,
      },
      timeSeries,
    };
  }

  async getContactGrowth(organizationId: string, period: string) {
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    const startDate = subDays(new Date(), days);

    const contactQuery = `
      SELECT DATE("createdAt") as date, COUNT(*) as count
      FROM contacts
      WHERE "organizationId" = $1 AND "createdAt" >= $2
      GROUP BY DATE("createdAt")
      ORDER BY date ASC
    `;

    const rawContacts = (await this.contactRepo.query(contactQuery, [organizationId, startDate])) || [];

    const data = rawContacts.map((r: any) => ({
      date: format(new Date(r.date), 'MMM dd'),
      count: parseInt(r.count, 10),
    }));

    return { period, days, data };
  }

  async getTopCampaigns(organizationId: string, metric: string, limit: number) {
    const campaigns = await this.campaignRepo.find({ where: { organizationId } });

    const sorted = campaigns.sort((a, b) => {
      if (metric === 'openRate') return b.openRate - a.openRate;
      if (metric === 'clickRate') return b.clickRate - a.clickRate;
      if (metric === 'sent') return b.totalSent - a.totalSent;
      return b.totalDelivered - a.totalDelivered;
    });

    return sorted.slice(0, limit).map((c) => ({
      id: c.id,
      name: c.name,
      openRate: c.openRate,
      clickRate: c.clickRate,
      totalSent: c.totalSent,
    }));
  }
}

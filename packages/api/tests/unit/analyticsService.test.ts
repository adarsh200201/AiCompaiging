import { AnalyticsService } from '../../src/services/analyticsService';
import { Campaign, CampaignStatus } from '../../src/models/Campaign';
import { Contact } from '../../src/models/Contact';
import { CampaignEvent } from '../../src/models/CampaignEvent';

// Mock dependencies
jest.mock('../../src/config/database');
jest.mock('../../src/config/redis');

const mockCampaignRepo = {
  count: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
};

const mockContactRepo = {
  count: jest.fn(),
  query: jest.fn(),
};

const mockEventRepo = {
  query: jest.fn(),
};

jest.mock('../../src/config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn((entity) => {
      if (entity === Campaign) return mockCampaignRepo;
      if (entity === Contact) return mockContactRepo;
      if (entity === CampaignEvent) return mockEventRepo;
    }),
  },
}));

var mockCacheGet: jest.Mock;
var mockCacheSet: jest.Mock;

jest.mock('../../src/config/redis', () => {
  mockCacheGet = jest.fn();
  mockCacheSet = jest.fn();
  return {
    cacheGet: mockCacheGet,
    cacheSet: mockCacheSet,
  };
});

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;

  beforeEach(() => {
    jest.clearAllMocks();
    analyticsService = new AnalyticsService();
  });

  describe('getOverview', () => {
    const organizationId = 'org-id';
    const dateRange = { startDate: '2024-01-01', endDate: '2024-01-31' };

    it('should return cached overview if available', async () => {
      const cachedData = { totalCampaigns: 5, totalContacts: 100 };
      mockCacheGet.mockResolvedValue(cachedData);

      const result = await analyticsService.getOverview(organizationId, dateRange);

      expect(mockCacheGet).toHaveBeenCalledWith(`analytics:overview:${organizationId}`);
      expect(result).toEqual(cachedData);
      expect(mockCampaignRepo.count).not.toHaveBeenCalled();
    });

    it('should calculate overview metrics from database', async () => {
      const mockCampaigns = [
        { totalSent: 100, totalOpened: 50, totalClicked: 10 },
        { totalSent: 200, totalOpened: 80, totalClicked: 20 },
      ];
      const mockEvents = [
        { date: '2024-01-01', sent: '50', opened: '25', clicked: '5' },
        { date: '2024-01-02', sent: '30', opened: '15', clicked: '3' },
      ];

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.count.mockResolvedValue(2);
      mockContactRepo.count.mockResolvedValue(150);
      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);
      mockEventRepo.query.mockResolvedValue(mockEvents);

      const result = await analyticsService.getOverview(organizationId, dateRange);

      expect(mockCampaignRepo.count).toHaveBeenCalledWith({ where: { organizationId } });
      expect(mockContactRepo.count).toHaveBeenCalledWith({ where: { organizationId } });
      expect(mockCampaignRepo.find).toHaveBeenCalledWith({ where: { organizationId } });
      expect(mockEventRepo.query).toHaveBeenCalled();
      expect(mockCacheSet).toHaveBeenCalledWith(`analytics:overview:${organizationId}`, expect.any(Object), 300);

      expect(result).toEqual({
        totalCampaigns: 2,
        totalContacts: 150,
        totalSent: 300,
        totalOpened: 130,
        totalClicked: 30,
        avgOpenRate: 43.333333333333336,
        avgClickRate: 10,
        chartData: [
          { date: 'Jan 01', sent: 50, opened: 25, clicked: 5 },
          { date: 'Jan 02', sent: 30, opened: 15, clicked: 3 },
        ],
      });
    });

    it('should handle zero sent campaigns', async () => {
      const mockCampaigns = [{ totalSent: 0, totalOpened: 0, totalClicked: 0 }];
      const mockEvents: Array<{ date: string; sent: string; opened: string; clicked: string }> = [];

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.count.mockResolvedValue(1);
      mockContactRepo.count.mockResolvedValue(50);
      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);
      mockEventRepo.query.mockResolvedValue(mockEvents);

      const result: any = await analyticsService.getOverview(organizationId, dateRange);

      expect(result.avgOpenRate).toBe(0);
      expect(result.avgClickRate).toBe(0);
      expect(result.chartData).toEqual([]);
    });
  });

  describe('getCampaignAnalytics', () => {
    const campaignId = 'campaign-id';
    const organizationId = 'org-id';

    it('should return null if campaign not found', async () => {
      mockCampaignRepo.findOne.mockResolvedValue(null);

      const result = await analyticsService.getCampaignAnalytics(campaignId, organizationId, 'day');

      expect(mockCampaignRepo.findOne).toHaveBeenCalledWith({ where: { id: campaignId, organizationId } });
      expect(result).toBeNull();
    });

    it('should return campaign analytics with time series', async () => {
      const mockCampaign = {
        id: campaignId,
        name: 'Test Campaign',
        status: CampaignStatus.COMPLETED,
        totalSent: 100,
        totalDelivered: 95,
        totalOpened: 50,
        totalClicked: 10,
        totalBounced: 5,
        totalUnsubscribed: 2,
        openRate: 52.6,
        clickRate: 10.5,
      };

      const mockEvents = [
        { date: '2024-01-01', sent: '50', opened: '25', clicked: '5' },
        { date: '2024-01-02', sent: '50', opened: '25', clicked: '5' },
      ];

      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);
      mockEventRepo.query.mockResolvedValue(mockEvents);

      const result = await analyticsService.getCampaignAnalytics(campaignId, organizationId, 'day');

      expect(mockCampaignRepo.findOne).toHaveBeenCalledWith({ where: { id: campaignId, organizationId } });
      expect(mockEventRepo.query).toHaveBeenCalledWith(expect.stringContaining('"campaignId" = $1'), [campaignId]);

      expect(result).toEqual({
        campaign: {
          id: campaignId,
          name: 'Test Campaign',
          status: CampaignStatus.COMPLETED,
        },
        metrics: {
          sent: 100,
          delivered: 95,
          opened: 50,
          clicked: 10,
          bounced: 5,
          unsubscribed: 2,
          openRate: 52.6,
          clickRate: 10.5,
        },
        timeSeries: [
          { date: 'Jan 01', sent: 50, opened: 25, clicked: 5 },
          { date: 'Jan 02', sent: 50, opened: 25, clicked: 5 },
        ],
      });
    });
  });

  describe('getContactGrowth', () => {
    it('should return contact growth data structure', async () => {
      const result = await analyticsService.getContactGrowth('org-id', '30d');

      expect(result).toEqual({
        period: '30d',
        days: 30,
        data: [], // Currently returns empty as noted in implementation
      });
    });

    it('should handle different periods', async () => {
      const result7d = await analyticsService.getContactGrowth('org-id', '7d');
      const result90d = await analyticsService.getContactGrowth('org-id', '90d');

      expect(result7d.days).toBe(7);
      expect(result90d.days).toBe(90);
    });
  });

  describe('getTopCampaigns', () => {
    const organizationId = 'org-id';

    it('should return top campaigns by open rate', async () => {
      const mockCampaigns = [
        { id: '1', name: 'Campaign A', openRate: 30, clickRate: 5, totalSent: 100 },
        { id: '2', name: 'Campaign B', openRate: 50, clickRate: 10, totalSent: 200 },
        { id: '3', name: 'Campaign C', openRate: 40, clickRate: 8, totalSent: 150 },
      ];

      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);

      const result = await analyticsService.getTopCampaigns(organizationId, 'openRate', 2);

      expect(mockCampaignRepo.find).toHaveBeenCalledWith({ where: { organizationId } });
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('2'); // Highest open rate
      expect(result[1].id).toBe('3'); // Second highest
    });

    it('should return top campaigns by click rate', async () => {
      const mockCampaigns = [
        { id: '1', name: 'Campaign A', openRate: 30, clickRate: 5, totalSent: 100 },
        { id: '2', name: 'Campaign B', openRate: 50, clickRate: 10, totalSent: 200 },
      ];

      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);

      const result = await analyticsService.getTopCampaigns(organizationId, 'clickRate', 5);

      expect(result[0].id).toBe('2'); // Highest click rate
      expect(result[1].id).toBe('1'); // Lower click rate
    });

    it('should return top campaigns by total sent', async () => {
      const mockCampaigns = [
        { id: '1', name: 'Campaign A', openRate: 30, clickRate: 5, totalSent: 100 },
        { id: '2', name: 'Campaign B', openRate: 50, clickRate: 10, totalSent: 200 },
        { id: '3', name: 'Campaign C', openRate: 40, clickRate: 8, totalSent: 150 },
      ];

      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);

      const result = await analyticsService.getTopCampaigns(organizationId, 'sent', 3);

      expect(result[0].id).toBe('2'); // Most sent
      expect(result[1].id).toBe('3'); // Second most
      expect(result[2].id).toBe('1'); // Least sent
    });

    it('should limit results to specified number', async () => {
      const mockCampaigns = Array.from({ length: 10 }, (_, i) => ({
        id: `${i}`,
        name: `Campaign ${i}`,
        openRate: 50 - i,
        clickRate: 10 - i,
        totalSent: 100 - i,
      }));

      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);

      const result = await analyticsService.getTopCampaigns(organizationId, 'openRate', 3);

      expect(result).toHaveLength(3);
    });

    it('should return all campaigns if limit exceeds available', async () => {
      const mockCampaigns = [
        { id: '1', name: 'Campaign A', openRate: 30, clickRate: 5, totalSent: 100 },
      ];

      mockCampaignRepo.find.mockResolvedValue(mockCampaigns);

      const result = await analyticsService.getTopCampaigns(organizationId, 'openRate', 5);

      expect(result).toHaveLength(1);
    });
  });
});
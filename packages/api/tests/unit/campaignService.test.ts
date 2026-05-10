import { CampaignService } from '../../src/services/campaignService';
import { Campaign, CampaignStatus, CampaignType } from '../../src/models/Campaign';

// Mock dependencies
jest.mock('../../src/config/database');
jest.mock('../../src/config/redis');
jest.mock('../../src/workers/campaignWorker');
jest.mock('../../src/utils/logger');

const mockCampaignRepo = {
  createQueryBuilder: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
};

const mockQueryBuilder = {
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  getManyAndCount: jest.fn(),
};

mockCampaignRepo.createQueryBuilder.mockReturnValue(mockQueryBuilder);

jest.mock('../../src/config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn(() => mockCampaignRepo),
  },
}));

var mockCacheGet: jest.Mock;
var mockCacheSet: jest.Mock;
var mockCacheDel: jest.Mock;

jest.mock('../../src/config/redis', () => {
  mockCacheGet = jest.fn();
  mockCacheSet = jest.fn();
  mockCacheDel = jest.fn();
  return {
    cacheGet: mockCacheGet,
    cacheSet: mockCacheSet,
    cacheDel: mockCacheDel,
  };
});

var mockCampaignQueue: { add: jest.Mock };

jest.mock('../../src/workers/campaignWorker', () => {
  mockCampaignQueue = {
    add: jest.fn(),
  };
  return {
    campaignQueue: mockCampaignQueue,
  };
});

var mockLogger: { info: jest.Mock };

jest.mock('../../src/utils/logger', () => {
  mockLogger = {
    info: jest.fn(),
  };
  return {
    logger: mockLogger,
  };
});

describe('CampaignService', () => {
  let campaignService: CampaignService;

  beforeEach(() => {
    jest.clearAllMocks();
    campaignService = new CampaignService();
  });

  describe('findAll', () => {
    const options = {
      organizationId: 'org-id',
      page: 1,
      limit: 10,
      status: CampaignStatus.DRAFT,
      type: CampaignType.EMAIL,
      search: 'test campaign',
    };

    it('should return paginated campaigns with filters', async () => {
      const mockCampaigns = [
        { id: '1', name: 'Campaign 1' },
        { id: '2', name: 'Campaign 2' },
      ];
      const total = 2;

      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockCampaigns, total]);

      const result = await campaignService.findAll(options);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('c.organizationId = :organizationId', { organizationId: 'org-id' });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('c.status = :status', { status: CampaignStatus.DRAFT });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('c.type = :type', { type: CampaignType.EMAIL });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('c.name ILIKE :search', { search: '%test campaign%' });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('c.createdAt', 'DESC');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        data: mockCampaigns,
        total,
        page: 1,
        limit: 10,
      });
    });
  });

  describe('findById', () => {
    it('should return cached campaign if available', async () => {
      const mockCampaign = { id: 'campaign-id', name: 'Test Campaign' };
      mockCacheGet.mockResolvedValue(mockCampaign);

      const result = await campaignService.findById('campaign-id', 'org-id');

      expect(mockCacheGet).toHaveBeenCalledWith('campaign:campaign-id');
      expect(mockCampaignRepo.findOne).not.toHaveBeenCalled();
      expect(result).toEqual(mockCampaign);
    });

    it('should fetch from database and cache if not cached', async () => {
      const mockCampaign = { id: 'campaign-id', name: 'Test Campaign', createdBy: {} };
      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      const result = await campaignService.findById('campaign-id', 'org-id');

      expect(mockCacheGet).toHaveBeenCalledWith('campaign:campaign-id');
      expect(mockCampaignRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'campaign-id', organizationId: 'org-id' },
        relations: ['createdBy'],
      });
      expect(mockCacheSet).toHaveBeenCalledWith('campaign:campaign-id', mockCampaign, 300);
      expect(result).toEqual(mockCampaign);
    });

    it('should throw error if campaign not found', async () => {
      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(null);

      await expect(campaignService.findById('campaign-id', 'org-id')).rejects.toThrow('Campaign not found');
    });
  });

  describe('create', () => {
    const createDto = {
      name: 'New Campaign',
      type: CampaignType.EMAIL,
      description: 'Test campaign',
      organizationId: 'org-id',
      createdById: 'user-id',
    };

    it('should create and save campaign', async () => {
      const mockCampaign = { id: 'campaign-id', ...createDto };
      mockCampaignRepo.create.mockReturnValue(mockCampaign);
      mockCampaignRepo.save.mockResolvedValue(mockCampaign);

      const result = await campaignService.create(createDto);

      expect(mockCampaignRepo.create).toHaveBeenCalledWith(createDto);
      expect(mockCampaignRepo.save).toHaveBeenCalledWith(mockCampaign);
      expect(mockLogger.info).toHaveBeenCalledWith(`Campaign created: campaign-id`);
      expect(result).toEqual(mockCampaign);
    });
  });

  describe('update', () => {
    it('should update campaign successfully', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        name: 'Old Name',
        status: CampaignStatus.DRAFT,
        organizationId: 'org-id',
      };
      const updates = { name: 'New Name' };

      // Mock findById
      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);
      mockCampaignRepo.save.mockResolvedValue({ ...mockCampaign, ...updates });

      const result = await campaignService.update('campaign-id', 'org-id', updates);

      expect(mockCampaignRepo.save).toHaveBeenCalledWith({ ...mockCampaign, ...updates });
      expect(mockCacheDel).toHaveBeenCalledWith('campaign:campaign-id');
      expect(result.name).toBe('New Name');
    });

    it('should throw error if campaign is running', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.RUNNING,
        organizationId: 'org-id',
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      await expect(campaignService.update('campaign-id', 'org-id', { name: 'New Name' }))
        .rejects.toThrow('Cannot update a running campaign');
    });
  });

  describe('delete', () => {
    it('should delete campaign successfully', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.DRAFT,
        organizationId: 'org-id',
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      await campaignService.delete('campaign-id', 'org-id');

      expect(mockCampaignRepo.remove).toHaveBeenCalledWith(mockCampaign);
      expect(mockCacheDel).toHaveBeenCalledWith('campaign:campaign-id');
    });

    it('should throw error if campaign is running', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.RUNNING,
        organizationId: 'org-id',
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      await expect(campaignService.delete('campaign-id', 'org-id'))
        .rejects.toThrow('Cannot delete a running campaign');
    });
  });

  describe('launch', () => {
    it('should launch draft campaign successfully', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.DRAFT,
        organizationId: 'org-id',
        startedAt: null,
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);
      mockCampaignRepo.save.mockResolvedValue({ ...mockCampaign, status: CampaignStatus.RUNNING, startedAt: new Date() });

      const result = await campaignService.launch('campaign-id', 'org-id');

      expect(mockCampaignRepo.save).toHaveBeenCalledWith({
        ...mockCampaign,
        status: CampaignStatus.RUNNING,
        startedAt: expect.any(Date),
      });
      expect(mockCampaignQueue.add).toHaveBeenCalledWith('execute-campaign', { campaignId: 'campaign-id' }, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      });
      expect(mockCacheDel).toHaveBeenCalledWith('campaign:campaign-id');
      expect(result.status).toBe(CampaignStatus.RUNNING);
    });

    it('should throw error for invalid status', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.COMPLETED,
        organizationId: 'org-id',
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      await expect(campaignService.launch('campaign-id', 'org-id'))
        .rejects.toThrow('Cannot launch campaign with status: completed');
    });
  });

  describe('pause', () => {
    it('should pause running campaign', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.RUNNING,
        organizationId: 'org-id',
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);
      mockCampaignRepo.save.mockResolvedValue({ ...mockCampaign, status: CampaignStatus.PAUSED });

      const result = await campaignService.pause('campaign-id', 'org-id');

      expect(mockCampaignRepo.save).toHaveBeenCalledWith({
        ...mockCampaign,
        status: CampaignStatus.PAUSED,
      });
      expect(mockCacheDel).toHaveBeenCalledWith('campaign:campaign-id');
      expect(result.status).toBe(CampaignStatus.PAUSED);
    });

    it('should throw error if campaign is not running', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        status: CampaignStatus.DRAFT,
        organizationId: 'org-id',
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      await expect(campaignService.pause('campaign-id', 'org-id'))
        .rejects.toThrow('Only running campaigns can be paused');
    });
  });

  describe('getStats', () => {
    it('should return campaign statistics', async () => {
      const mockCampaign = {
        id: 'campaign-id',
        organizationId: 'org-id',
        totalRecipients: 100,
        totalSent: 95,
        totalDelivered: 90,
        totalOpened: 45,
        totalClicked: 10,
        totalBounced: 5,
        totalUnsubscribed: 2,
        openRate: 47.4,
        clickRate: 10.5,
      };

      mockCacheGet.mockResolvedValue(null);
      mockCampaignRepo.findOne.mockResolvedValue(mockCampaign);

      const result = await campaignService.getStats('campaign-id', 'org-id');

      expect(result).toEqual({
        totalRecipients: 100,
        totalSent: 95,
        totalDelivered: 90,
        totalOpened: 45,
        totalClicked: 10,
        totalBounced: 5,
        totalUnsubscribed: 2,
        openRate: 47.4,
        clickRate: 10.5,
      });
    });
  });
});
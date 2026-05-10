import { Router, Response } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import { CampaignService } from '../services/campaignService';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import { CampaignStatus, CampaignType } from '../models/Campaign';
import { UserRole } from '../models/User';
import { logger } from '../utils/logger';

export const campaignRouter = Router();
const campaignService = new CampaignService();

campaignRouter.use(authenticate);

// Special routes (must come before :id routes)

// GET /api/v1/campaigns/stats (general org stats)
// This would need a new endpoint - for now keeping structure

// Dynamic routes

// GET /api/v1/campaigns
campaignRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().isIn(Object.values(CampaignStatus)),
    query('type').optional().isIn(Object.values(CampaignType)),
    query('search').optional().isString(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
      }
      const { page = 1, limit = 20, status, type, search } = req.query as Record<string, string>;
      const result = await campaignService.findAll({
        organizationId: req.user!.organizationId,
        page: Number(page),
        limit: Number(limit),
        status: status as CampaignStatus,
        type: type as CampaignType,
        search,
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      logger.error('Error listing campaigns:', error);
      res.status(500).json({ success: false, error: { message: 'Failed to list campaigns' } });
    }
  },
);

// POST /api/v1/campaigns
campaignRouter.post(
  '/',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('type').isIn(Object.values(CampaignType)).withMessage('Invalid campaign type'),
    body('templateId').optional().isUUID(),
    body('description').optional().isString(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
      }
      const campaign = await campaignService.create({
        ...req.body,
        organizationId: req.user!.organizationId,
        createdById: req.user!.id,
      });
      res.status(201).json({ success: true, data: campaign });
    } catch (error: any) {
      logger.error('Error creating campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to create campaign' } });
    }
  },
);

// GET /api/v1/campaigns/:id
campaignRouter.get(
  '/:id',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const campaign = await campaignService.findById(req.params.id, req.user!.organizationId);
      res.json({ success: true, data: campaign });
    } catch (error: any) {
      logger.error('Error getting campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to get campaign' } });
    }
  },
);

// PATCH /api/v1/campaigns/:id
campaignRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const campaign = await campaignService.update(
        req.params.id,
        req.user!.organizationId,
        req.body,
      );
      res.json({ success: true, data: campaign });
    } catch (error: any) {
      logger.error('Error updating campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to update campaign' } });
    }
  },
);

// DELETE /api/v1/campaigns/:id
campaignRouter.delete(
  '/:id',
  authorize(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      await campaignService.delete(req.params.id, req.user!.organizationId);
      res.json({ success: true, message: 'Campaign deleted successfully' });
    } catch (error: any) {
      logger.error('Error deleting campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to delete campaign' } });
    }
  },
);

// POST /api/v1/campaigns/:id/launch
campaignRouter.post(
  '/:id/launch',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const campaign = await campaignService.launch(req.params.id, req.user!.organizationId);
      res.json({ success: true, data: campaign, message: 'Campaign launched' });
    } catch (error: any) {
      logger.error('Error launching campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to launch campaign' } });
    }
  },
);

// POST /api/v1/campaigns/:id/pause
campaignRouter.post(
  '/:id/pause',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const campaign = await campaignService.pause(req.params.id, req.user!.organizationId);
      res.json({ success: true, data: campaign, message: 'Campaign paused' });
    } catch (error: any) {
      logger.error('Error pausing campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to pause campaign' } });
    }
  },
);

// POST /api/v1/campaigns/:id/resume
campaignRouter.post(
  '/:id/resume',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const campaign = await campaignService.resume(req.params.id, req.user!.organizationId);
      res.json({ success: true, data: campaign, message: 'Campaign resumed' });
    } catch (error: any) {
      logger.error('Error resuming campaign:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to resume campaign' } });
    }
  },
);

// GET /api/v1/campaigns/:id/stats
campaignRouter.get(
  '/:id/stats',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const stats = await campaignService.getStats(req.params.id, req.user!.organizationId);
      res.json({ success: true, data: stats });
    } catch (error: any) {
      logger.error('Error getting campaign stats:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to get campaign stats' } });
    }
  },
);

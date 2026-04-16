import { Router, Response } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import { CampaignService } from '../services/campaignService';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import { CampaignStatus, CampaignType } from '../models/Campaign';
import { UserRole } from '../models/User';

export const campaignRouter = Router();
const campaignService = new CampaignService();

campaignRouter.use(authenticate);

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
  },
);

// GET /api/v1/campaigns/:id
campaignRouter.get(
  '/:id',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const campaign = await campaignService.findById(req.params.id, req.user!.organizationId);
    res.json({ success: true, data: campaign });
  },
);

// POST /api/v1/campaigns
campaignRouter.post(
  '/',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [
    body('name').trim().notEmpty(),
    body('type').isIn(Object.values(CampaignType)),
    body('templateId').optional().isUUID(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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
  },
);

// PATCH /api/v1/campaigns/:id
campaignRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const campaign = await campaignService.update(
      req.params.id,
      req.user!.organizationId,
      req.body,
    );
    res.json({ success: true, data: campaign });
  },
);

// DELETE /api/v1/campaigns/:id
campaignRouter.delete(
  '/:id',
  authorize(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await campaignService.delete(req.params.id, req.user!.organizationId);
    res.json({ success: true, message: 'Campaign deleted successfully' });
  },
);

// POST /api/v1/campaigns/:id/launch
campaignRouter.post(
  '/:id/launch',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const campaign = await campaignService.launch(req.params.id, req.user!.organizationId);
    res.json({ success: true, data: campaign });
  },
);

// POST /api/v1/campaigns/:id/pause
campaignRouter.post(
  '/:id/pause',
  authorize(UserRole.ADMIN, UserRole.MANAGER, UserRole.SUPER_ADMIN),
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const campaign = await campaignService.pause(req.params.id, req.user!.organizationId);
    res.json({ success: true, data: campaign });
  },
);

// GET /api/v1/campaigns/:id/stats
campaignRouter.get(
  '/:id/stats',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const stats = await campaignService.getStats(req.params.id, req.user!.organizationId);
    res.json({ success: true, data: stats });
  },
);

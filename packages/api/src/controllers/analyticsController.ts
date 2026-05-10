import { Router, Response } from 'express';
import { query, param, validationResult } from 'express-validator';
import { AnalyticsService } from '../services/analyticsService';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { logger } from '../utils/logger';

export const analyticsRouter = Router();
const analyticsService = new AnalyticsService();

analyticsRouter.use(authenticate);

// GET /api/v1/analytics/overview
analyticsRouter.get('/overview', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query as Record<string, string>;
    const data = await analyticsService.getOverview(req.user!.organizationId, { startDate, endDate });
    res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Error getting analytics overview:', error);
    res.status(500).json({ success: false, error: { message: 'Failed to get analytics' } });
  }
});

// GET /api/v1/analytics/campaigns/:id
analyticsRouter.get(
  '/campaigns/:id',
  [param('id').isUUID(), query('granularity').optional().isIn(['hour', 'day', 'week'])],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
      }
      const { granularity = 'day' } = req.query as Record<string, string>;
      const data = await analyticsService.getCampaignAnalytics(
        req.params.id,
        req.user!.organizationId,
        granularity as 'hour' | 'day' | 'week',
      );
      res.json({ success: true, data });
    } catch (error: any) {
      logger.error('Error getting campaign analytics:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to get campaign analytics' } });
    }
  },
);

// GET /api/v1/analytics/contacts/growth
analyticsRouter.get(
  '/contacts/growth',
  [query('period').optional().isIn(['7d', '30d', '90d', '1y'])],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { period = '30d' } = req.query as Record<string, string>;
      const data = await analyticsService.getContactGrowth(req.user!.organizationId, period);
      res.json({ success: true, data });
    } catch (error: any) {
      logger.error('Error getting contact growth:', error);
      res.status(500).json({ success: false, error: { message: 'Failed to get contact growth' } });
    }
  },
);

// GET /api/v1/analytics/top-campaigns
analyticsRouter.get(
  '/top-campaigns',
  [
    query('metric').optional().isIn(['openRate', 'clickRate', 'sent', 'conversions']),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { metric = 'openRate', limit = '10' } = req.query as Record<string, string>;
      const data = await analyticsService.getTopCampaigns(
        req.user!.organizationId,
        metric,
        Number(limit),
      );
      res.json({ success: true, data });
    } catch (error: any) {
      logger.error('Error getting top campaigns:', error);
      res.status(500).json({ success: false, error: { message: 'Failed to get top campaigns' } });
    }
  },
);

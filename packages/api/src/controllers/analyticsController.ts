import { Router, Response } from 'express';
import { AnalyticsService } from '../services/analyticsService';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';

export const analyticsRouter = Router();
const analyticsService = new AnalyticsService();

analyticsRouter.use(authenticate);

// GET /api/v1/analytics/overview
analyticsRouter.get('/overview', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query as Record<string, string>;
  const data = await analyticsService.getOverview(req.user!.organizationId, { startDate, endDate });
  res.json({ success: true, data });
});

// GET /api/v1/analytics/campaigns/:id
analyticsRouter.get('/campaigns/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { granularity = 'day' } = req.query as Record<string, string>;
  const data = await analyticsService.getCampaignAnalytics(
    req.params.id,
    req.user!.organizationId,
    granularity as 'hour' | 'day' | 'week',
  );
  res.json({ success: true, data });
});

// GET /api/v1/analytics/contacts/growth
analyticsRouter.get('/contacts/growth', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { period = '30d' } = req.query as Record<string, string>;
  const data = await analyticsService.getContactGrowth(req.user!.organizationId, period);
  res.json({ success: true, data });
});

// GET /api/v1/analytics/top-campaigns
analyticsRouter.get('/top-campaigns', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { metric = 'openRate', limit = '10' } = req.query as Record<string, string>;
  const data = await analyticsService.getTopCampaigns(
    req.user!.organizationId,
    metric,
    Number(limit),
  );
  res.json({ success: true, data });
});

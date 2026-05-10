import { Router, Response } from 'express';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { TemplateService } from '../services/templateService';
import { body, param, query, validationResult } from 'express-validator';
import { TemplateType } from '../models/Template';
import { logger } from '../utils/logger';

export const templateRouter = Router();
const templateService = new TemplateService();

templateRouter.use(authenticate);

// GET /api/v1/templates
templateRouter.get(
  '/',
  [
    query('type').optional().isIn(Object.values(TemplateType)),
    query('search').optional().isString(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { type, search } = req.query as Record<string, string>;
      let templates = await templateService.findAll(
        req.user!.organizationId,
        type ? (type as TemplateType) : undefined,
      );

      if (search) {
        templates = templates.filter(
          (t) => t.name.toLowerCase().includes(search.toLowerCase()) || 
                  (t.description && t.description.toLowerCase().includes(search.toLowerCase())),
        );
      }

      res.json({
        success: true,
        data: templates,
        total: templates.length,
      });
    } catch (error: any) {
      logger.error('Error listing templates:', error);
      res.status(500).json({ success: false, error: { message: 'Failed to list templates' } });
    }
  },
);

// GET /api/v1/templates/:id
templateRouter.get('/:id', [param('id').isUUID()], async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const template = await templateService.findById(req.params.id, req.user!.organizationId);
    res.json({ success: true, data: template });
  } catch (error: any) {
    logger.error('Error getting template:', error);
    const status = error?.statusCode || 500;
    res.status(status).json({ success: false, error: { message: error?.message || 'Failed to get template' } });
  }
});

// POST /api/v1/templates
templateRouter.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('type').isIn(Object.values(TemplateType)).withMessage('Invalid template type'),
    body('content').notEmpty().withMessage('Content is required'),
    body('subject').optional().isString(),
    body('htmlContent').optional().isString(),
    body('variables').optional().isArray(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
      }
      const template = await templateService.create({
        ...req.body,
        organizationId: req.user!.organizationId,
        createdById: req.user!.id,
      });
      res.status(201).json({ success: true, data: template });
    } catch (error: any) {
      logger.error('Error creating template:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to create template' } });
    }
  },
);

// PATCH /api/v1/templates/:id
templateRouter.patch(
  '/:id',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const template = await templateService.update(req.params.id, req.user!.organizationId, req.body);
      res.json({ success: true, data: template });
    } catch (error: any) {
      logger.error('Error updating template:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to update template' } });
    }
  },
);

// DELETE /api/v1/templates/:id
templateRouter.delete(
  '/:id',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      await templateService.delete(req.params.id, req.user!.organizationId);
      res.json({ success: true, message: 'Template deleted' });
    } catch (error: any) {
      logger.error('Error deleting template:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to delete template' } });
    }
  },
);

// POST /api/v1/templates/:id/preview
templateRouter.post(
  '/:id/preview',
  [param('id').isUUID(), body('variables').optional().isObject()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const preview = await templateService.renderPreview(
        req.params.id,
        req.user!.organizationId,
        req.body.variables || {},
      );
      res.json({ success: true, data: preview });
    } catch (error: any) {
      logger.error('Error rendering preview:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to render preview' } });
    }
  },
);

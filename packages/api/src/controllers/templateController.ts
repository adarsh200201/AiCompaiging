import { Router, Response } from 'express';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { TemplateService } from '../services/templateService';
import { body, param, validationResult } from 'express-validator';
import { TemplateType } from '../models/Template';

export const templateRouter = Router();
const templateService = new TemplateService();

templateRouter.use(authenticate);

templateRouter.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { type } = req.query as Record<string, string>;
  const templates = await templateService.findAll(req.user!.organizationId, type as TemplateType);
  res.json({ success: true, data: templates });
});

templateRouter.get('/:id', [param('id').isUUID()], async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const template = await templateService.findById(req.params.id, req.user!.organizationId);
  res.json({ success: true, data: template });
});

templateRouter.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('type').isIn(Object.values(TemplateType)),
    body('content').notEmpty(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const template = await templateService.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    res.status(201).json({ success: true, data: template });
  },
);

templateRouter.patch('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const template = await templateService.update(req.params.id, req.user!.organizationId, req.body);
  res.json({ success: true, data: template });
});

templateRouter.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  await templateService.delete(req.params.id, req.user!.organizationId);
  res.json({ success: true, message: 'Template deleted' });
});

templateRouter.post('/:id/preview', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const preview = await templateService.renderPreview(req.params.id, req.user!.organizationId, req.body.variables || {});
  res.json({ success: true, data: preview });
});

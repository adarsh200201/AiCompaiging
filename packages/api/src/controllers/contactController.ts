import { Router, Response } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import { ContactService } from '../services/contactService';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import multer from 'multer';

export const contactRouter = Router();
const contactService = new ContactService();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

contactRouter.use(authenticate);

// GET /api/v1/contacts
contactRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isString(),
    query('tags').optional().isString(),
    query('status').optional().isIn(['active', 'unsubscribed', 'bounced', 'spam']),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { page = 1, limit = 20, search, tags, status } = req.query as Record<string, string>;
    const result = await contactService.findAll({
      organizationId: req.user!.organizationId,
      page: Number(page),
      limit: Number(limit),
      search,
      tags: tags?.split(','),
      status: status as 'active' | 'unsubscribed' | 'bounced' | 'spam',
    });
    res.json({ success: true, ...result });
  },
);

// GET /api/v1/contacts/:id
contactRouter.get('/:id', [param('id').isUUID()], async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const contact = await contactService.findById(req.params.id, req.user!.organizationId);
  res.json({ success: true, data: contact });
});

// POST /api/v1/contacts
contactRouter.post(
  '/',
  [body('email').isEmail().normalizeEmail()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const contact = await contactService.create({
      ...req.body,
      organizationId: req.user!.organizationId,
    });
    res.status(201).json({ success: true, data: contact });
  },
);

// PATCH /api/v1/contacts/:id
contactRouter.patch('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const contact = await contactService.update(req.params.id, req.user!.organizationId, req.body);
  res.json({ success: true, data: contact });
});

// DELETE /api/v1/contacts/:id
contactRouter.delete('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  await contactService.delete(req.params.id, req.user!.organizationId);
  res.json({ success: true, message: 'Contact deleted' });
});

// POST /api/v1/contacts/import (CSV upload)
contactRouter.post('/import', upload.single('file'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ success: false, error: { message: 'No file uploaded' } });
    return;
  }
  const result = await contactService.importFromCsv(req.file.buffer, req.user!.organizationId);
  res.json({ success: true, data: result });
});

// POST /api/v1/contacts/bulk-delete
contactRouter.post('/bulk-delete', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ success: false, error: { message: 'IDs array required' } });
    return;
  }
  await contactService.bulkDelete(ids, req.user!.organizationId);
  res.json({ success: true, message: `${ids.length} contacts deleted` });
});

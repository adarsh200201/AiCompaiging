import { Router, Response } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import { ContactService } from '../services/contactService';
import { ContactStatus } from '../models/Contact';
import { authenticate, AuthenticatedRequest, authorize } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';
import multer from 'multer';

export const contactRouter = Router();
const contactService = new ContactService();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// All contact endpoints require authentication
contactRouter.use(authenticate);

// Special routes (must come before :id routes)

// GET /api/v1/contacts/stats
contactRouter.get('/stats', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const stats = await contactService.getContactStats(req.user!.organizationId);
    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error('Error getting contact stats:', error);
    res.status(500).json({ success: false, error: { message: 'Failed to get contact stats' } });
  }
});

// POST /api/v1/contacts/import (CSV upload)
contactRouter.post('/import', upload.single('file'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.file) {
    res.status(400).json({ success: false, error: { message: 'No file uploaded' } });
    return;
  }
  try {
    const result = await contactService.importFromCsv(req.file.buffer, req.user!.organizationId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    logger.error('CSV import error:', error);
    res.status(400).json({ success: false, error: { message: error?.message || 'CSV import failed' } });
  }
});

// POST /api/v1/contacts/bulk-create
contactRouter.post(
  '/bulk-create',
  [body('contacts').isArray().notEmpty(), body('tags').optional().isArray()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    try {
      const result = await contactService.bulkImportContacts(req.user!.organizationId, req.body.contacts, req.body.tags);
      res.json({ success: true, data: result });
    } catch (error: any) {
      logger.error('Bulk import error:', error);
      res.status(500).json({ success: false, error: { message: 'Bulk import failed' } });
    }
  },
);

// POST /api/v1/contacts/bulk-delete
contactRouter.post('/bulk-delete', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ success: false, error: { message: 'IDs array required' } });
    return;
  }
  try {
    await contactService.bulkDelete(ids, req.user!.organizationId);
    res.json({ success: true, message: `${ids.length} contacts deleted` });
  } catch (error: any) {
    logger.error('Bulk delete error:', error);
    res.status(500).json({ success: false, error: { message: 'Bulk delete failed' } });
  }
});

// Dynamic routes (must come after special routes)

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
    try {
      const { page = 1, limit = 20, search, tags, status } = req.query as Record<string, string>;
      const result = await contactService.findAll({
        organizationId: req.user!.organizationId,
        page: Number(page),
        limit: Number(limit),
        search,
        tags: tags?.split(','),
        status: status as ContactStatus,
      });
      res.json({ success: true, ...result });
    } catch (error: any) {
      logger.error('Error listing contacts:', error);
      res.status(500).json({ success: false, error: { message: 'Failed to list contacts' } });
    }
  },
);

// POST /api/v1/contacts
contactRouter.post(
  '/',
  [body('email').isEmail().normalizeEmail()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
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
    } catch (error: any) {
      logger.error('Error creating contact:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to create contact' } });
    }
  },
);

// GET /api/v1/contacts/:id
contactRouter.get('/:id', [param('id').isUUID()], async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const contact = await contactService.findById(req.params.id, req.user!.organizationId);
    res.json({ success: true, data: contact });
  } catch (error: any) {
    logger.error('Error getting contact:', error);
    const status = error?.statusCode || 500;
    res.status(status).json({ success: false, error: { message: error?.message || 'Failed to get contact' } });
  }
});

// PATCH /api/v1/contacts/:id
contactRouter.patch(
  '/:id',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const contact = await contactService.update(req.params.id, req.user!.organizationId, req.body);
      res.json({ success: true, data: contact });
    } catch (error: any) {
      logger.error('Error updating contact:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to update contact' } });
    }
  },
);

// DELETE /api/v1/contacts/:id
contactRouter.delete(
  '/:id',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      await contactService.delete(req.params.id, req.user!.organizationId);
      res.json({ success: true, message: 'Contact deleted' });
    } catch (error: any) {
      logger.error('Error deleting contact:', error);
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to delete contact' } });
    }
  },
);

// POST /api/v1/contacts/:id/unsubscribe
contactRouter.post(
  '/:id/unsubscribe',
  [param('id').isUUID()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const contact = await contactService.unsubscribeContact(req.params.id, req.user!.organizationId);
      res.json({ success: true, data: contact, message: 'Contact unsubscribed' });
    } catch (error: any) {
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to unsubscribe' } });
    }
  },
);

// POST /api/v1/contacts/:id/tags
contactRouter.post(
  '/:id/tags',
  [param('id').isUUID(), body('tags').isArray().notEmpty()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
      }
      const contact = await contactService.addTags(req.params.id, req.user!.organizationId, req.body.tags);
      res.json({ success: true, data: contact, message: 'Tags added' });
    } catch (error: any) {
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to add tags' } });
    }
  },
);

// DELETE /api/v1/contacts/:id/tags
contactRouter.delete(
  '/:id/tags',
  [param('id').isUUID(), body('tags').isArray().notEmpty()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({ success: false, errors: errors.array() });
        return;
      }
      const contact = await contactService.removeTags(req.params.id, req.user!.organizationId, req.body.tags);
      res.json({ success: true, data: contact, message: 'Tags removed' });
    } catch (error: any) {
      const status = error?.statusCode || 500;
      res.status(status).json({ success: false, error: { message: error?.message || 'Failed to remove tags' } });
    }
  },
);

import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { AuthService } from '../services/authService';
import { authenticate, AuthenticatedRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

export const authRouter = Router();
const authService = new AuthService();

// POST /api/v1/auth/register
authRouter.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('firstName').trim().notEmpty(),
    body('lastName').trim().notEmpty(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const result = await authService.register(req.body);
    res.status(201).json({ success: true, data: result });
  },
);

// POST /api/v1/auth/login
authRouter.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }

    const result = await authService.login(req.body.email, req.body.password);
    res.json({ success: true, data: result });
  },
);

// POST /api/v1/auth/logout
authRouter.post('/logout', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const token = req.headers.authorization?.split(' ')[1] || '';
  await authService.logout(token);
  res.json({ success: true, message: 'Logged out successfully' });
});

// POST /api/v1/auth/refresh
authRouter.post('/refresh', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    res.status(400).json({ success: false, error: { message: 'Refresh token required' } });
    return;
  }
  const result = await authService.refreshToken(refreshToken);
  res.json({ success: true, data: result });
});

// GET /api/v1/auth/me
authRouter.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const user = await authService.getProfile(req.user!.id);
  res.json({ success: true, data: user });
});

// POST /api/v1/auth/forgot-password
authRouter.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    await authService.forgotPassword(req.body.email);
    res.json({ success: true, message: 'Password reset email sent if account exists' });
  },
);

// POST /api/v1/auth/reset-password
authRouter.post(
  '/reset-password',
  [
    body('token').notEmpty(),
    body('password').isLength({ min: 8 }),
  ],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    await authService.resetPassword(req.body.token, req.body.password);
    res.json({ success: true, message: 'Password reset successfully' });
  },
);

// POST /api/v1/auth/verify-email
authRouter.post(
  '/verify-email',
  [body('token').notEmpty()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    const result = await authService.verifyEmail(req.body.token);
    res.json({ success: true, data: result, message: 'Email verified successfully' });
  },
);

// POST /api/v1/auth/resend-verification
authRouter.post(
  '/resend-verification',
  [body('email').isEmail().normalizeEmail()],
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ success: false, errors: errors.array() });
      return;
    }
    await authService.resendVerification(req.body.email);
    res.json({ success: true, message: 'Verification email sent if account exists' });
  },
);

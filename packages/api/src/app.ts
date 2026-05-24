import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { authRouter } from './controllers/authController';
import { campaignRouter } from './controllers/campaignController';
import { contactRouter } from './controllers/contactController';
import { analyticsRouter } from './controllers/analyticsController';
import { templateRouter } from './controllers/templateController';
import { webhookRouter } from './controllers/webhookController';
import { logger } from './utils/logger';
import { checkTokenBlacklist } from './middleware/auth';

const app: Application = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// Reject revoked access tokens before route handlers run
app.use(checkTokenBlacklist);

// Logging
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) },
}));

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
  });
});

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/campaigns', campaignRouter);
app.use('/api/v1/contacts', contactRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/templates', templateRouter);
app.use('/api/v1/webhooks', webhookRouter);
app.use('/api/v1/track', webhookRouter); // open-tracking pixel

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;

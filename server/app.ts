import express, { Request, Response } from 'express';
import cors from 'cors';
import { env } from './config/env';
import { sendSuccess } from './utils/response';
import { errorHandler } from './middleware/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import cardsRoutes from './modules/cards/cards.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import rewardsRoutes from './modules/rewards/rewards.routes';
import mallRoutes from './modules/mall/mall.routes';
import userRoutes from './modules/user/user.routes';

const app = express();

// Middlewares
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/api/v1/health', (req: Request, res: Response) => {
  return sendSuccess(res, 'Cikka App Backend Server is healthy and running!', {
    service: 'cikka-backend-api',
    status: 'online',
    timestamp: new Date().toISOString(),
    env: env.NODE_ENV,
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/cards', cardsRoutes);
app.use('/api/v1/payments', paymentsRoutes);
app.use('/api/v1/rewards', rewardsRoutes);
app.use('/api/v1/mall', mallRoutes);
app.use('/api/v1/user', userRoutes);

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;

import 'dotenv/config';
import express, { type ErrorRequestHandler } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';
import { productsRouter } from './routes/products.js';
import { couponsRouter } from './routes/coupons.js';
import { ordersRouter } from './routes/orders.js';
import { adminRouter } from './routes/admin.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: process.env.APP_URL || true,
    credentials: true,
  }),
);

const isAllowedOrigin = (origin: string, req: express.Request) => {
  const allowedOrigins = new Set(
    [
      process.env.APP_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      `https://${process.env.VERCEL_URL}`,
      `${req.protocol}://${req.get('host')}`,
    ].filter(Boolean),
  );

  return allowedOrigins.has(origin);
};

app.use((req, res, next) => {
  if (process.env.NODE_ENV !== 'production' || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return next();
  }
  const origin = req.get('origin');
  if (origin && !isAllowedOrigin(origin, req)) {
    return res.status(403).json({
      message: 'Nguồn yêu cầu không hợp lệ',
      errors: [{ path: 'origin', message: 'Domain web chưa khớp với cấu hình máy chủ' }],
    });
  }
  return next();
});
app.use(express.json({ limit: '3mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'furniture-api', timestamp: new Date().toISOString() });
});
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/products', productsRouter);
app.use('/api/coupons', couponsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API không tồn tại' });
});

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: 'Dữ liệu không hợp lệ',
      errors: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return res.status(409).json({ message: 'Dữ liệu đã tồn tại' });
    if (error.code === 'P2025') return res.status(404).json({ message: 'Không tìm thấy dữ liệu' });
  }
  console.error(error);
  return res.status(500).json({
    message: error instanceof Error ? error.message : 'Máy chủ gặp lỗi',
  });
};
app.use(errorHandler);

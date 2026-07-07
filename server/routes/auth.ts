import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { prisma } from '../lib/prisma.js';
import { type AuthRequest, requireAuth, setAuthCookie, signToken } from '../lib/auth.js';
import { publicUser } from '../lib/user.js';

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  phone: z.string().trim().min(8).max(20),
  password: z.string().min(8).max(72),
});

authRouter.post('/register', authLimiter, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) return res.status(409).json({ message: 'Email này đã được đăng ký' });

    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash: await bcrypt.hash(input.password, 12),
      },
      include: { addresses: true },
    });

    setAuthCookie(res, signToken({ id: user.id, email: user.email, role: user.role }));
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/login', authLimiter, async (req, res, next) => {
  try {
    const input = z
      .object({ email: z.string().email(), password: z.string().min(1).max(72) })
      .parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      include: { addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }] } },
    });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác' });
    }

    setAuthCookie(res, signToken({ id: user.id, email: user.email, role: user.role }));
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

authRouter.post('/logout', (_req, res) => {
  res.clearCookie('furniture_session', { path: '/' });
  return res.status(204).send();
});

authRouter.get('/me', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.auth!.id },
      include: { addresses: { orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }] } },
    });
    if (!user) return res.status(401).json({ message: 'Tài khoản không còn tồn tại' });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

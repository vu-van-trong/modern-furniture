import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export type AuthUser = { id: string; email: string; role: 'CUSTOMER' | 'ADMIN' };

export type AuthRequest = Request & { auth?: AuthUser };

const secret = () => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET is not configured');
  return value;
};

export const signToken = (user: AuthUser) =>
  jwt.sign(user, secret(), { expiresIn: '7d', issuer: 'furniture-store' });

export const setAuthCookie = (res: Response, token: string) => {
  res.cookie('furniture_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.cookies?.furniture_session;
  if (!token) return res.status(401).json({ message: 'Bạn chưa đăng nhập' });

  try {
    req.auth = jwt.verify(token, secret(), { issuer: 'furniture-store' }) as AuthUser;
    return next();
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn' });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.auth?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Bạn không có quyền quản trị' });
  }
  return next();
};

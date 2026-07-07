import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { type AuthRequest, requireAuth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { publicUser } from '../lib/user.js';

export const usersRouter = Router();
usersRouter.use(requireAuth);

usersRouter.put('/me', async (req: AuthRequest, res, next) => {
  try {
    const input = z
      .object({
        fullName: z.string().trim().min(2).max(100),
        phone: z.string().trim().min(8).max(20),
        avatar: z.string().max(2_000_000).optional().default(''),
        password: z.string().min(8).max(72).optional(),
      })
      .parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.auth!.id },
      data: {
        fullName: input.fullName,
        phone: input.phone,
        avatar: input.avatar,
        ...(input.password ? { passwordHash: await bcrypt.hash(input.password, 12) } : {}),
      },
      include: { addresses: true },
    });
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

const addressSchema = z.object({
  receiverName: z.string().trim().min(2).max(100),
  receiverPhone: z.string().trim().min(8).max(20),
  fullAddress: z.string().trim().min(10).max(500),
  isDefault: z.boolean().default(false),
});

usersRouter.post('/me/addresses', async (req: AuthRequest, res, next) => {
  try {
    const input = addressSchema.parse(req.body);
    const address = await prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.address.updateMany({ where: { userId: req.auth!.id }, data: { isDefault: false } });
      }
      const count = await tx.address.count({ where: { userId: req.auth!.id } });
      return tx.address.create({
        data: { ...input, isDefault: input.isDefault || count === 0, userId: req.auth!.id },
      });
    });
    return res.status(201).json({ address });
  } catch (error) {
    return next(error);
  }
});

usersRouter.put('/me/addresses/:id', async (req: AuthRequest, res, next) => {
  try {
    const input = addressSchema.parse(req.body);
    const owned = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.auth!.id } });
    if (!owned) return res.status(404).json({ message: 'Không tìm thấy địa chỉ' });
    const address = await prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.address.updateMany({ where: { userId: req.auth!.id }, data: { isDefault: false } });
      }
      return tx.address.update({ where: { id: owned.id }, data: input });
    });
    return res.json({ address });
  } catch (error) {
    return next(error);
  }
});

usersRouter.delete('/me/addresses/:id', async (req: AuthRequest, res, next) => {
  try {
    const owned = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.auth!.id } });
    if (!owned) return res.status(404).json({ message: 'Không tìm thấy địa chỉ' });
    if (owned.isDefault) return res.status(400).json({ message: 'Không thể xóa địa chỉ mặc định' });
    await prisma.address.delete({ where: { id: owned.id } });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

export const couponsRouter = Router();

couponsRouter.post('/validate', async (req, res, next) => {
  try {
    const { code, subtotal } = z
      .object({ code: z.string().trim().min(1), subtotal: z.number().int().nonnegative() })
      .parse(req.body);
    const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
    const now = new Date();
    if (
      !coupon ||
      !coupon.isActive ||
      (coupon.startsAt && coupon.startsAt > now) ||
      (coupon.expiresAt && coupon.expiresAt < now)
    ) {
      return res.status(404).json({ message: 'Mã giảm giá không hợp lệ hoặc đã hết hạn' });
    }
    if (subtotal < coupon.minSubtotal) {
      return res.status(400).json({ message: `Đơn hàng tối thiểu ${coupon.minSubtotal}đ` });
    }
    const discount =
      coupon.type === 'PERCENT'
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.min(coupon.value, subtotal);
    return res.json({ code: coupon.code, discount, total: Math.max(0, subtotal - discount) });
  } catch (error) {
    return next(error);
  }
});

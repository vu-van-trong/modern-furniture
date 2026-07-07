import { Router } from 'express';
import { z } from 'zod';
import { type AuthRequest, requireAuth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  address: z.string().trim().min(10).max(500),
  couponCode: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(99),
        variant: z.string().max(100).optional(),
        size: z.string().max(100).optional(),
      }),
    )
    .min(1)
    .max(100),
});

ordersRouter.post('/', async (req: AuthRequest, res, next) => {
  try {
    const input = orderSchema.parse(req.body);
    const productIds = [...new Set(input.items.map((item) => item.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });
    const productMap = new Map(products.map((product) => [product.id, product]));
    if (products.length !== productIds.length) {
      return res.status(400).json({ message: 'Có sản phẩm không còn tồn tại' });
    }

    const normalizedItems = input.items.map((item) => {
      const product = productMap.get(item.productId)!;
      if (product.soldOut || product.stock < item.quantity) {
        throw new Error(`Sản phẩm "${product.title}" không đủ tồn kho`);
      }
      return {
        product,
        quantity: item.quantity,
        variant: item.variant,
        size: item.size,
        lineTotal: product.price * item.quantity,
      };
    });
    const subtotal = normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0);
    let discount = 0;
    let couponCode: string | undefined;

    if (input.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: input.couponCode.toUpperCase() },
      });
      const now = new Date();
      if (
        !coupon ||
        !coupon.isActive ||
        subtotal < coupon.minSubtotal ||
        (coupon.startsAt && coupon.startsAt > now) ||
        (coupon.expiresAt && coupon.expiresAt < now)
      ) {
        return res.status(400).json({ message: 'Mã giảm giá không hợp lệ' });
      }
      discount =
        coupon.type === 'PERCENT'
          ? Math.round((subtotal * coupon.value) / 100)
          : Math.min(coupon.value, subtotal);
      couponCode = coupon.code;
    }

    const order = await prisma.$transaction(async (tx) => {
      for (const item of normalizedItems) {
        const updated = await tx.product.updateMany({
          where: { id: item.product.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (updated.count !== 1) throw new Error(`Sản phẩm "${item.product.title}" vừa hết hàng`);
      }
      const orderNumber = `MF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
      return tx.order.create({
        data: {
          orderNumber,
          userId: req.auth!.id,
          customerName: input.customerName,
          phone: input.phone,
          address: input.address,
          subtotal,
          discount,
          total: Math.max(0, subtotal - discount),
          couponCode,
          items: {
            create: normalizedItems.map((item) => ({
              productId: item.product.id,
              productName: item.product.title,
              image: item.product.image,
              variant: item.variant,
              size: item.size,
              unitPrice: item.product.price,
              quantity: item.quantity,
              lineTotal: item.lineTotal,
            })),
          },
        },
        include: { items: true },
      });
    });
    return res.status(201).json({ order });
  } catch (error) {
    return next(error);
  }
});

ordersRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.auth!.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
});

ordersRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: {
        userId: req.auth!.id,
        OR: [{ id: req.params.id }, { orderNumber: req.params.id }],
      },
      include: { items: true },
    });
    if (!order) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    return res.json({ order });
  } catch (error) {
    return next(error);
  }
});

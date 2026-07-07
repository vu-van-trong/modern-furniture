import { Router } from 'express';
import { z } from 'zod';
import { type AuthRequest, requireAdmin, requireAuth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const productWriteSchema = z.object({
  id: z.string().trim().min(2).max(120).optional(),
  title: z.string().trim().min(2).max(200),
  price: z.number().int().nonnegative(),
  comparePrice: z.number().int().positive().nullable().optional(),
  label: z.string().trim().max(50).nullable().optional(),
  stock: z.number().int().nonnegative().default(100),
  soldOut: z.boolean().default(false),
  isActive: z.boolean().default(true),
  image: z.string().trim().url(),
  hoverImage: z.string().trim().url().optional(),
  images: z.array(z.string().trim().url()).max(12).optional(),
  variants: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    value: z.string().trim().min(1).max(80),
    color: z.string().trim().min(1).max(40),
    soldout: z.boolean().optional(),
  })).max(20).optional(),
  description: z.string().trim().max(10_000).default(''),
  room: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  categoryPath: z.string().trim().min(1).max(200).default('/collections/all'),
  categoryName: z.string().trim().min(2).max(120).optional(),
  categorySlug: z.string().trim().min(2).max(120).optional(),
});

const productPatchSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    price: z.number().int().nonnegative().optional(),
    comparePrice: z.number().int().positive().nullable().optional(),
    stock: z.number().int().nonnegative().optional(),
    image: z.string().trim().url().optional(),
    description: z.string().trim().max(10_000).optional(),
    categoryName: z.string().trim().min(2).max(120).optional(),
    soldOut: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Không có dữ liệu cập nhật');

adminRouter.get('/summary', async (_req, res, next) => {
  try {
    const [products, customers, orders, revenue] = await Promise.all([
      prisma.product.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.order.count(),
      prisma.order.aggregate({
        where: { status: { not: 'CANCELLED' } },
        _sum: { total: true },
      }),
    ]);
    return res.json({ products, customers, orders, revenue: revenue._sum.total ?? 0 });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get('/orders', async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      include: { items: true, user: { select: { email: true, fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ orders });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ users });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch('/users/:id/role', async (req: AuthRequest, res, next) => {
  try {
    const { role } = z.object({ role: z.enum(['CUSTOMER', 'ADMIN']) }).parse(req.body);
    if (req.params.id === req.auth!.id && role !== 'ADMIN') {
      return res.status(400).json({ message: 'Không thể tự hạ quyền tài khoản đang đăng nhập' });
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { orders: true, addresses: true } },
      },
    });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

adminRouter.get('/products', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      include: { category: true },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json({ products });
  } catch (error) {
    return next(error);
  }
});

adminRouter.post('/products', async (req, res, next) => {
  try {
    const input = productWriteSchema.parse(req.body);
    const productId = input.id ? slugify(input.id) : slugify(input.title);
    if (!productId) return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ' });

    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (existing) return res.status(409).json({ message: 'Mã sản phẩm đã tồn tại' });

    const category =
      input.categoryName
        ? await prisma.category.upsert({
            where: { slug: input.categorySlug ? slugify(input.categorySlug) : slugify(input.categoryName) },
            update: { name: input.categoryName },
            create: {
              name: input.categoryName,
              slug: input.categorySlug ? slugify(input.categorySlug) : slugify(input.categoryName),
            },
          })
        : null;

    const product = await prisma.product.create({
      data: {
        id: productId,
        title: input.title,
        price: input.price,
        comparePrice: input.comparePrice,
        label: input.label,
        stock: input.stock,
        soldOut: input.soldOut,
        isActive: input.isActive,
        image: input.image,
        hoverImage: input.hoverImage ?? input.image,
        images: input.images?.length ? input.images : [input.image],
        variants: input.variants ?? [],
        description: input.description,
        room: input.room,
        categoryPath: input.categoryPath,
        categoryId: category?.id,
      },
      include: { category: true },
    });
    return res.status(201).json({ product });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch('/products/:id', async (req, res, next) => {
  try {
    const input = productPatchSchema.parse(req.body);
    const { categoryName, image, ...rest } = input;
    const category =
      categoryName
        ? await prisma.category.upsert({
            where: { slug: slugify(categoryName) },
            update: { name: categoryName },
            create: { name: categoryName, slug: slugify(categoryName) },
          })
        : undefined;

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: {
        ...rest,
        ...(image ? { image, hoverImage: image, images: [image] } : {}),
        ...(category ? { categoryId: category.id } : {}),
      },
      include: { category: true },
    });
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

adminRouter.delete('/products/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: { isActive: false, soldOut: true },
      include: { category: true },
    });
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

adminRouter.delete('/products/:id/permanent', async (req, res, next) => {
  try {
    const orderItemCount = await prisma.orderItem.count({ where: { productId: req.params.id } });
    if (orderItemCount > 0) {
      return res.status(409).json({
        message: 'Sản phẩm đã có trong đơn hàng nên không thể xoá vĩnh viễn. Hãy ẩn sản phẩm để giữ lịch sử đơn hàng.',
      });
    }

    await prisma.product.delete({ where: { id: req.params.id } });
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

adminRouter.patch('/orders/:id/status', async (req: AuthRequest, res, next) => {
  try {
    const { status } = z
      .object({ status: z.enum(['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED']) })
      .parse(req.body);
    const order = await prisma.order.update({ where: { id: req.params.id }, data: { status } });
    return res.json({ order });
  } catch (error) {
    return next(error);
  }
});

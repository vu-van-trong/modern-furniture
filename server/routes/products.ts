import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

export const productsRouter = Router();

productsRouter.get('/', async (req, res, next) => {
  try {
    const query = z
      .object({
        search: z.string().trim().optional(),
        category: z.string().trim().optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(50),
      })
      .parse(req.query);
    const where = {
      isActive: true,
      ...(query.search
        ? { title: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
      ...(query.category ? { category: { slug: query.category } } : {}),
    };
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { createdAt: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.product.count({ where }),
    ]);
    return res.json({ products, pagination: { page: query.page, limit: query.limit, total } });
  } catch (error) {
    return next(error);
  }
});

productsRouter.get('/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, isActive: true },
      include: { category: true },
    });
    if (!product) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });

try {
  const [products, categories, coupons, users, orders] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
    prisma.coupon.count(),
    prisma.user.count(),
    prisma.order.count(),
  ]);
  console.log(`PRODUCTS=${products}`);
  console.log(`CATEGORIES=${categories}`);
  console.log(`COUPONS=${coupons}`);
  console.log(`USERS=${users}`);
  console.log(`ORDERS=${orders}`);
} finally {
  await prisma.$disconnect();
}

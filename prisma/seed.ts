import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { allProductsDB } from '../src/data/products.js';

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });

const coupons = [
  { code: 'DEAL10', type: 'PERCENT' as const, value: 10, minSubtotal: 0 },
  { code: 'SALE20', type: 'PERCENT' as const, value: 20, minSubtotal: 0 },
  { code: 'VIP30', type: 'PERCENT' as const, value: 30, minSubtotal: 0 },
  { code: 'NEWBIE', type: 'PERCENT' as const, value: 15, minSubtotal: 0 },
  { code: '0I1S9XE9GMXY', type: 'FIXED' as const, value: 200000, minSubtotal: 500000 },
  { code: 'T91RM6QPTDFJ', type: 'FIXED' as const, value: 300000, minSubtotal: 1000000 },
  { code: 'JRRDUBIQDVT8', type: 'PERCENT' as const, value: 20, minSubtotal: 0 },
  { code: 'E8G2ZLTJUS7Q', type: 'PERCENT' as const, value: 30, minSubtotal: 0 },
];

async function main() {
  const categories = new Map<string, string>();
  for (const product of allProductsDB) {
    if (!categories.has(product.category)) {
      const slug = product.categoryPath.split('/').filter(Boolean).pop() || 'all';
      const uniqueSlug = categories.size === 0 ? slug : `${slug}-${categories.size + 1}`;
      const category = await prisma.category.upsert({
        where: { slug: uniqueSlug },
        update: { name: product.category },
        create: { name: product.category, slug: uniqueSlug },
      });
      categories.set(product.category, category.id);
    }
    await prisma.product.upsert({
      where: { id: product.id },
      update: {
        title: product.title,
        price: product.price,
        comparePrice: product.comparePrice,
        label: product.label,
        soldOut: product.soldOut ?? false,
        image: product.image,
        hoverImage: product.hoverImage,
        images: product.images,
        variants: product.variants,
        description: product.description,
        room: product.room ?? [],
        categoryPath: product.categoryPath,
        categoryId: categories.get(product.category),
      },
      create: {
        id: product.id,
        title: product.title,
        price: product.price,
        comparePrice: product.comparePrice,
        label: product.label,
        soldOut: product.soldOut ?? false,
        image: product.image,
        hoverImage: product.hoverImage,
        images: product.images,
        variants: product.variants,
        description: product.description,
        room: product.room ?? [],
        categoryPath: product.categoryPath,
        categoryId: categories.get(product.category),
      },
    });
  }
  for (const coupon of coupons) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: coupon,
      create: coupon,
    });
  }
  console.log(`Seeded ${allProductsDB.length} products and ${coupons.length} coupons`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

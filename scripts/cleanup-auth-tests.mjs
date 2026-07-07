import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });

try {
  const users = await prisma.user.findMany({
    where: { email: { startsWith: 'auth-test-', endsWith: '@example.com' } },
    include: { orders: { include: { items: true } } },
  });
  await prisma.$transaction(async (tx) => {
    for (const user of users) {
      for (const order of user.orders) {
        if (order.status !== 'CANCELLED') {
          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }
      await tx.order.deleteMany({ where: { userId: user.id } });
      await tx.user.delete({ where: { id: user.id } });
    }
  });
  console.log(`DELETED_TEST_USERS=${users.length}`);
} finally {
  await prisma.$disconnect();
}

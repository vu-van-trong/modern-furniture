import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run admin:promote -- email@example.com');
  process.exit(1);
}

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });
try {
  const user = await prisma.user.update({
    where: { email },
    data: { role: 'ADMIN' },
    select: { id: true, email: true, role: true },
  });
  console.log(`PROMOTED=${user.email}`);
} catch {
  console.error('Không tìm thấy tài khoản. Hãy đăng ký tài khoản trên website trước.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

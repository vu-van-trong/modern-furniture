import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_NAME?.trim() || 'Store Administrator';
const phone = process.env.ADMIN_PHONE?.trim() || '0000000000';

if (!email || !password) {
  console.error('Missing ADMIN_EMAIL or ADMIN_PASSWORD.');
  console.error('Set them in .env, then run: npm run admin:create');
  process.exit(1);
}

if (password.length < 12 || password.length > 72) {
  console.error('ADMIN_PASSWORD must be between 12 and 72 characters.');
  process.exit(1);
}

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL ?? process.env.DATABASE_URL });

try {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      fullName,
      phone,
      passwordHash,
      role: 'ADMIN',
    },
    update: {
      fullName,
      phone,
      passwordHash,
      role: 'ADMIN',
    },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  console.log(`ADMIN_READY=${user.email}`);
  console.log(`ROLE=${user.role}`);
} finally {
  await prisma.$disconnect();
}

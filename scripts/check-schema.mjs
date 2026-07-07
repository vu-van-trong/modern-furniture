import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });

try {
  const tables = await prisma.$queryRaw`
    SELECT tablename
    FROM pg_catalog.pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `;
  console.log(`TABLE_COUNT=${tables.length}`);
  for (const table of tables) console.log(table.tablename);
} finally {
  await prisma.$disconnect();
}

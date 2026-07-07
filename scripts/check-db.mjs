import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

async function testConnection(name, url) {
  const prisma = new PrismaClient({ datasourceUrl: url });
  try {
    await prisma.$queryRawUnsafe('SELECT 1');
    console.log(`${name}=CONNECTED`);
  } catch (error) {
    const message = String(error?.message ?? '');
    const reason =
      /authentication failed|password authentication failed|credentials/i.test(message)
        ? 'AUTHENTICATION'
        : /can't reach database server|connection refused|timed out|timeout/i.test(message)
          ? 'NETWORK'
          : /invalid.*connection|invalid.*url|invalid port/i.test(message)
            ? 'INVALID_URL'
            : /tenant or user not found/i.test(message)
              ? 'POOLER_TENANT'
              : 'OTHER';
    console.log(`${name}=FAILED`);
    console.log(`${name}_CODE=${error?.code ?? 'UNKNOWN'}`);
    console.log(`${name}_KIND=${error?.constructor?.name ?? 'Error'}`);
    console.log(`${name}_REASON=${reason}`);
  } finally {
    await prisma.$disconnect();
  }
}

await testConnection('DATABASE_URL', process.env.DATABASE_URL);
await testConnection('DIRECT_URL', process.env.DIRECT_URL);

const directUrl = new URL(process.env.DATABASE_URL);
directUrl.hostname = 'db.qjtyvtbmojrlnltmyaty.supabase.co';
directUrl.port = '5432';
directUrl.username = 'postgres';
directUrl.search = '';
await testConnection('NATIVE_DIRECT_URL', directUrl.toString());

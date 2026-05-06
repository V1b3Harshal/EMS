const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({
    where: { username: '99999' }
  });
  console.log('User 99999:', user);
}

main().catch(console.error).finally(() => prisma.$disconnect());

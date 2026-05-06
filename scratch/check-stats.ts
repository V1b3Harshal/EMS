import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const stats = await prisma.$runCommandRaw({
      dbStats: 1,
    });
    console.log("Database Stats:", JSON.stringify(stats, null, 2));
  } catch (error) {
    console.error("Error fetching stats:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();

import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('Password@123', 10);

  console.log('Attempting minimal seed...');

  await prisma.user.upsert({
    where: { username: 'test_admin' },
    update: {},
    create: {
      username: 'test_admin',
      email: 'admin@test.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: UserRole.ADMIN,
      phoneNumber: '0000000000',
      isFirstTime: false,
    },
  });

  console.log('Minimal seed successful!');
}

main()
  .catch((e) => {
    console.error('Minimal seed failed:', e.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

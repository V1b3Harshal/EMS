import { PrismaClient, UserRole, Department, Position, Gender, MaritalStatus, EmploymentType, WorkLocation, BloodGroup } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createEasyAdmin() {
  const hashedPassword = await bcrypt.hash('99999', 10);
  const testId = "65f6b1574e30473388cc8888"; 

  try {
    const user = await prisma.user.upsert({
      where: { username: '99999' },
      update: {
        role: UserRole.ADMIN,
      },
      create: {
        id: testId,
        username: '99999',
        email: 'admin99999@example.com',
        password: hashedPassword,
        firstName: 'Easy',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        phoneNumber: '9999900000',
        isFirstTime: false,
        department: Department.Admin,
        position: Position.Chief_Executive_Officer,
        joiningDate: new Date(),
        dob: new Date('1990-01-01'),
        gender: Gender.M,
        maritalStatus: MaritalStatus.Married,
        employmentType: EmploymentType.FULL_TIME,
        workLocation: WorkLocation.NaviMumbai,
        bloodGroup: BloodGroup.O_POSITIVE,
        nationality: 'Indian',
      },
    });

    console.log('Easy Admin created successfully:', user);
  } catch (error) {
    console.error('Error creating easy admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createEasyAdmin();

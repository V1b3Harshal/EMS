import { PrismaClient, UserRole, Department, Position, Gender, MaritalStatus, EmploymentType, WorkLocation, BloodGroup } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createTestAdmin() {
  const hashedPassword = await bcrypt.hash('Admin@999', 10);
  
  // Valid MongoDB ObjectID ending in 99999
  const testId = "65f6b1574e30473388cc9999"; 

  try {
    const user = await prisma.user.upsert({
      where: { username: 'test_admin_999' },
      update: {
        role: UserRole.ADMIN,
      },
      create: {
        id: testId,
        username: 'test_admin_999',
        email: 'admin999@example.com',
        password: hashedPassword,
        firstName: 'Test',
        lastName: 'Admin',
        role: UserRole.ADMIN,
        phoneNumber: '9999999999',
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

    console.log('Test Admin created successfully:', user);
  } catch (error) {
    console.error('Error creating test admin:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestAdmin();

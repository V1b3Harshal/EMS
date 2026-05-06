import { PrismaClient, UserRole, Department, Position, Gender, MaritalStatus, EmploymentType, WorkLocation, BloodGroup } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('Password@123', 10);

  console.log('Seeding demo data...');

  // 1. Create Departments and Positions demo users
  const usersData = [
    {
      username: 'harshal_admin',
      email: 'harshal@example.com',
      firstName: 'Harshal',
      lastName: 'V',
      role: UserRole.ADMIN,
      department: Department.Admin,
      position: Position.Chief_Executive_Officer,
      phoneNumber: '9876543210',
    },
    {
      username: 'john_doe',
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      role: UserRole.EMPLOYEE,
      department: Department.Software,
      position: Position.Software_Development_Engineer,
      phoneNumber: '9876543211',
    },
    {
      username: 'jane_smith',
      email: 'jane@example.com',
      firstName: 'Jane',
      lastName: 'Smith',
      role: UserRole.HR,
      department: Department.HR,
      position: Position.Project_Manager,
      phoneNumber: '9876543212',
    },
    {
      username: 'mike_ross',
      email: 'mike@example.com',
      firstName: 'Mike',
      lastName: 'Ross',
      role: UserRole.EMPLOYEE,
      department: Department.Hardware,
      position: Position.Hardware_Engineer,
      phoneNumber: '9876543213',
    },
    {
      username: 'rachel_zane',
      email: 'rachel@example.com',
      firstName: 'Rachel',
      lastName: 'Zane',
      role: UserRole.EMPLOYEE,
      department: Department.Software,
      position: Position.Software_Development_Engineer,
      phoneNumber: '9876543214',
    },
  ];

  for (const userData of usersData) {
    await prisma.user.upsert({
      where: { username: userData.username },
      update: {},
      create: {
        ...userData,
        password: hashedPassword,
        isFirstTime: false,
        joiningDate: new Date('2024-01-01'),
        dob: new Date('1995-05-15'),
        gender: Gender.M,
        maritalStatus: MaritalStatus.Unmarried,
        employmentType: EmploymentType.FULL_TIME,
        workLocation: WorkLocation.NaviMumbai,
        bloodGroup: BloodGroup.O_POSITIVE,
        nationality: 'Indian',
      },
    });
  }

  const allUsers = await prisma.user.findMany();

  // 2. Create Attendance Records for the last 30 days
  console.log('Creating attendance records...');
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date();
    date.setDate(today.getDate() - i);
    date.setHours(0, 0, 0, 0);

    for (const user of allUsers) {
      // Randomly skip some days (weekends or random absences)
      if (date.getDay() === 0 || date.getDay() === 6 || Math.random() > 0.9) continue;

      const checkIn = new Date(date);
      checkIn.setHours(9, Math.floor(Math.random() * 30), 0);

      const checkOut = new Date(date);
      checkOut.setHours(18, Math.floor(Math.random() * 30), 0);

      await prisma.attendance.upsert({
        where: {
          userUsername_date: {
            userUsername: user.username,
            date: date,
          },
        },
        update: {},
        create: {
          userUsername: user.username,
          date: date,
          checkInTime: checkIn,
          checkOutTime: checkOut,
          checkInAddress: 'Office, Navi Mumbai',
          checkOutAddress: 'Office, Navi Mumbai',
          checkInLatitude: 19.076,
          checkInLongitude: 72.877,
        },
      });
    }
  }

  // 3. Create Announcements
  console.log('Creating announcements...');
  const announcements = [
    { title: 'Welcome to the New EMS!', text: 'We are excited to launch our new Employee Management System.' },
    { title: 'Holiday Notice', text: 'The office will be closed on the coming Friday for a local holiday.' },
    { title: 'Hardware Maintenance', text: 'The server room will undergo maintenance this Sunday.' },
  ];

  for (const ann of announcements) {
    await prisma.announcement.create({
      data: {
        ...ann,
        pinned: Math.random() > 0.5,
      },
    });
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

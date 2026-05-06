const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const username = '99999';
  console.log(`Populating Shift History and Audit Logs for user ${username}...`);

  // 1. Populate Attendance (Last 30 days)
  const attendanceRecords = [];
  for (let i = 0; i < 30; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    // Skip weekends roughly (not strictly necessary but looks better)
    const day = date.getDay();
    if (day === 0 || day === 6) continue;

    // Randomize check-in (8:45 AM - 9:15 AM)
    const checkIn = new Date(date);
    checkIn.setHours(8, 45 + Math.floor(Math.random() * 30), Math.floor(Math.random() * 60));

    // Randomize check-out (5:00 PM - 6:30 PM)
    const checkOut = new Date(date);
    checkOut.setHours(17, Math.floor(Math.random() * 90), Math.floor(Math.random() * 60));

    attendanceRecords.push({
      userUsername: username,
      date: date,
      checkInTime: checkIn,
      checkOutTime: checkOut,
      checkInAddress: 'Hprime EMS Navi Mumbai Headquarters',
      checkOutAddress: 'Hprime EMS Navi Mumbai Headquarters',
      checkInLatitude: 19.033,
      checkInLongitude: 73.0297,
      checkOutLatitude: 19.033,
      checkOutLongitude: 73.0297,
    });
  }

  // Clear existing to avoid unique constraint issues for these specific dates if they exist
  const datesToClear = attendanceRecords.map(r => r.date);
  await prisma.attendance.deleteMany({
    where: {
      userUsername: username,
      date: { in: datesToClear }
    }
  });

  await prisma.attendance.createMany({
    data: attendanceRecords
  });
  console.log(`Created ${attendanceRecords.length} attendance records.`);

  // 2. Populate Audit Logs
  const auditLogs = [
    {
      userUsername: username,
      action: 'CREDENTIAL_RESET',
      performedBy: 'SYSTEM_PROTOCOL',
      targetUsername: '99999',
      details: 'Automated rotation of administrative access keys.',
      datePerformed: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2) // 2 days ago
    },
    {
      userUsername: username,
      action: 'EMAIL_SYNCHRONIZATION',
      performedBy: '99999',
      targetUsername: 'synthetic8734',
      details: 'Synchronized primary artifact identifier for personnel registry.',
      datePerformed: new Date(Date.now() - 1000 * 60 * 60 * 5) // 5 hours ago
    },
    {
      userUsername: username,
      action: 'SECURITY_BYPASS_INITIATED',
      performedBy: '99999',
      targetUsername: 'synthetic8734',
      details: 'Emergency override of multi-factor authentication artifacts.',
      datePerformed: new Date(Date.now() - 1000 * 60 * 60 * 12) // 12 hours ago
    },
    {
      userUsername: username,
      action: 'REGISTRY_MODIFICATION',
      performedBy: '99999',
      targetUsername: '99999',
      details: 'Updated sovereign alignment and nationality artifacts.',
      datePerformed: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1) // 1 day ago
    },
    {
      userUsername: username,
      action: 'LEAVE_APPROVAL',
      performedBy: '99999',
      targetUsername: 'synthetic8734',
      details: 'Validated and archived medical leave request.',
      datePerformed: new Date(Date.now() - 1000 * 60 * 60 * 48) // 2 days ago
    }
  ];

  // Add more random logs
  const actions = ['SYSTEM_LOGIN', 'DOCUMENT_DOWNLOAD', 'PROFILE_UPDATE', 'SETTINGS_MODIFIED'];
  for (let i = 0; i < 15; i++) {
    auditLogs.push({
      userUsername: username,
      action: actions[Math.floor(Math.random() * actions.length)],
      performedBy: username,
      targetUsername: username,
      details: 'Standard administrative interaction with the EMS core.',
      datePerformed: new Date(Date.now() - Math.floor(Math.random() * 1000 * 60 * 60 * 24 * 10))
    });
  }

  await prisma.auditLog.createMany({
    data: auditLogs
  });
  console.log(`Created ${auditLogs.length} audit logs.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

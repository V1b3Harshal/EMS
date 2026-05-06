import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    const counts = {
      User: await prisma.user.count(),
      Attendance: await prisma.attendance.count(),
      AuditLog: await prisma.auditLog.count(),
      Notification: await prisma.notification.count(),
      UserNotification: await prisma.userNotification.count(),
      Announcement: await prisma.announcement.count(),
      LeaveRequest: await prisma.leaveRequest.count(),
      Ticket: await prisma.ticket.count(),
      Message: await prisma.message.count(),
      Document: await prisma.document.count(),
      EmployeeDocument: await prisma.employeeDocument.count(),
      HrDocument: await prisma.hrDocument.count(),
      Digilocker: await prisma.digilocker.count(),
    };
    console.log("Collection counts:", JSON.stringify(counts, null, 2));
  } catch (error) {
    console.error("Error fetching counts:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Starting high-fidelity Leave Request synthesis...");
  
  const users = await prisma.user.findMany({
    select: { username: true }
  });

  if (users.length === 0) {
    console.log("No personnel discovered in the registry.");
    return;
  }

  // EMS Standardized Reasons
  const reasons = ["Holiday", "Sick", "Parental", "Study", "Family", "Other"];
  const customReasons = [
    "Medical synchronization and recovery phase.",
    "Personal artifact maintenance and family commitment.",
    "Burnout mitigation: system recharge.",
    "Regional travel for family protocols.",
    "Advanced technical seminar attendance."
  ];

  // EMS Standardized Statuses
  const statuses = ["Accepted", "Pending", "Declined"];

  const leaveRequests = [];

  for (const user of users) {
    // Generate 3-6 random leave requests per user for high data density
    const count = Math.floor(Math.random() * 4) + 3;
    
    for (let i = 0; i < count; i++) {
      const start = new Date();
      // Distributed across the last 6 months and next 1 month
      const offsetDays = Math.floor(Math.random() * 210) - 180;
      start.setDate(start.getDate() + offsetDays);
      
      const duration = Math.floor(Math.random() * 6) + 1; // 1-6 days
      const end = new Date(start);
      end.setDate(end.getDate() + duration);

      const baseReason = reasons[Math.floor(Math.random() * reasons.length)];

      leaveRequests.push({
        userUsername: user.username,
        reason: baseReason === "Other" ? customReasons[Math.floor(Math.random() * customReasons.length)] : baseReason,
        startDate: start,
        endDate: end,
        requestStatus: statuses[Math.floor(Math.random() * statuses.length)],
        dateCreated: new Date(start.getTime() - (86400000 * (Math.floor(Math.random() * 10) + 5))), // 5-15 days before
        dateResponded: Math.random() > 0.3 ? new Date(start.getTime() - (86400000 * 2)) : null, // 2 days before
      });
    }
  }

  console.log(`Injecting ${leaveRequests.length} high-fidelity leave artifacts into the matrix...`);

  try {
    // Clear existing to avoid clutter if re-running
    // await prisma.leaveRequest.deleteMany({}); 
    
    await prisma.leaveRequest.createMany({
      data: leaveRequests
    });
    console.log("Registry population successful. Data synchronization complete.");
  } catch (error) {
    console.error("Critical Synthesis Failure:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();

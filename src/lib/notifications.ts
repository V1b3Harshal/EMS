import { prisma } from "./prisma";

/**
 * Sends a notification to a specific user or a list of roles.
 */
export async function sendNotification({
  message,
  targetUrl,
  recipientUsername,
  roleTargets = [],
}: {
  message: string;
  targetUrl?: string;
  recipientUsername?: string;
  roleTargets?: string[];
}) {
  try {
    // Create the base notification
    const notification = await prisma.notification.create({
      data: {
        message,
        targetUrl,
        recipientUsername,
        roleTargets,
      },
    });

    // If it's for a specific user, create the pivot
    if (recipientUsername) {
      const user = await prisma.user.findUnique({ where: { username: recipientUsername } });
      if (user) {
        await prisma.userNotification.create({
          data: {
            userId: user.id,
            notificationId: notification.id,
          },
        });
      }
    }

    // If it's for roles, find all users in those roles and create pivots
    if (roleTargets.length > 0) {
      const users = await prisma.user.findMany({
        where: {
          role: { in: roleTargets as any },
        },
      });

      if (users.length > 0) {
        await prisma.userNotification.createMany({
          data: users.map((user) => ({
            userId: user.id,
            notificationId: notification.id,
          })),
        });
      }
    }

    return notification;
  } catch (error) {
    console.error("Failed to send notification:", error);
    throw error;
  }
}

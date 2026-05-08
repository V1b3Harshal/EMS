import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { sendNotification } from "@/lib/notifications";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session || session.user.role !== "HR" && session.user.role !== "ADMIN") {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const { ticketId, newStatus } = req.body;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const updatedTicket = await prisma.ticket.update({
      where: { id: ticketId },
      data: { status: newStatus },
    });

    // Notify the user about the status change
    await sendNotification({
      message: `Your profile update request "${ticket.subject}" has been marked as: ${newStatus}`,
      recipientUsername: ticket.userUsername,
      targetUrl: "/settings", // Link them back to their profile to see the changes
    });

    res.json(updatedTicket);
  } catch (error) {
    console.error("Error updating ticket status:", error);
    res.status(500).json({ message: "Failed to update ticket status" });
  }
}

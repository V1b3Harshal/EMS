// pages/api/attendance/reset.ts
import { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";

export default async function handleResetAttendance(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ message: "Username is required" });
  }

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    await prisma.attendance.deleteMany({
      where: {
        userUsername: username,
        date: {
          gte: today,
          lt: tomorrow,
        },
      },
    });

    return res.status(200).json({ message: "Session artifacts cleared. Ready for re-testing." });
  } catch (error) {
    console.error("Error resetting attendance:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

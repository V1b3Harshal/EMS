// src/pages/api/users/deleteUser.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";
import sendDeleteEmail from "@/lib/sendDeleteEmail";

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // 1) Auth check
  const user = await getProxyUser(req, res);
  if (!user || (user.role !== "ADMIN" && user.role !== "HR")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // 2) Method guard
  if (req.method !== "DELETE") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  // 3) Validate input & No self harm check
  const { username } = req.body;
  if (typeof username !== "string" || !username.trim()) {
    return res.status(400).json({ message: "username is required" });
  }

  if (user.username === username) {
    return res.status(403).json({ 
      message: "Self-deletion is prohibited by protocol. An administrator cannot purge their own identity." 
    });
  }

  try {
    // 4) Fetch the user’s email first
    const userRecord = await prisma.user.findUnique({
      where: { username },
      select: { email: true },
    });
    if (!userRecord) {
      return res.status(404).json({ message: "User not found" });
    }

    // 5) Remove all UserNotification rows for this user via relation filter
    await prisma.userNotification.deleteMany({
      where: {
        user: {
          username: username,
        },
      },
    });

    // (If you have other required‐relation tables—e.g. Attendance—do the same here.)

    // 6) Now delete the user
    const deletedUser = await prisma.user.delete({
      where: { username },
    });

    // 7) Optionally email them about the deletion
    try {
      await sendDeleteEmail(userRecord.email, username);
    } catch (emailErr) {
      console.error("Failed to send deletion email:", emailErr);
    }

    // 8) Success
    return res.status(200).json(deletedUser);
  } catch (err) {
    console.error("Failed to delete user:", err);
    return res.status(500).json({ message: "Failed to delete user" });
  }
}

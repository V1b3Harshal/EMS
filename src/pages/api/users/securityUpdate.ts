import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";
import { sendEmail } from "@/lib/sendEmail";

const generateSecurePassword = () => {
  return Math.random().toString(36).slice(-10);
};

export default async function handle(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);
  
  // Security protocol: Admin or HR only
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "HR")) {
    return res.status(401).json({ message: "Unauthorized security protocol access." });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method logic not permitted." });
  }

  const { type, username, newEmail } = req.body;

  if (!username) {
    return res.status(400).json({ message: "Personnel identifier required." });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(404).json({ message: "Personnel artifact not found." });
    }

    if (type === "RESET_PASSWORD") {
      const newPassword = generateSecurePassword();
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { username },
        data: { password: hashedPassword },
      });

      // Send to current email
      await sendEmail(user.email, username, newPassword);

      return res.status(200).json({ message: "Password reset artifact dispatched to registry email." });
    }

    if (type === "UPDATE_EMAIL") {
      if (!newEmail) {
        return res.status(400).json({ message: "New email artifact required." });
      }

      const newPassword = generateSecurePassword();
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { username },
        data: { 
          email: newEmail,
          password: hashedPassword 
        },
      });

      // Send to NEW email as per instructions
      await sendEmail(newEmail, username, newPassword);

      return res.status(200).json({ message: "Registry email updated. Identity credentials dispatched to new artifact." });
    }

    return res.status(400).json({ message: "Invalid security operation type." });

  } catch (error: any) {
    console.error("Security Sync Error:", error);
    return res.status(500).json({ message: "Security protocol failure.", error: error.message });
  }
}

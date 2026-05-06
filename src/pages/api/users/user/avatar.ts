import { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma"; // Ensure this points to your Prisma instance
import { getProxyUser } from "@/lib/auth";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const sessionUser = await getProxyUser(req, res);
    if (!sessionUser) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await prisma.user.findUnique({
      where: {
        username: sessionUser.username as string,
      },
      select: {
        avatarImageUrl: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.status(200).json({ avatarImageUrl: user.avatarImageUrl || null });
  } catch (error) {
    console.error("Error fetching user avatar:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

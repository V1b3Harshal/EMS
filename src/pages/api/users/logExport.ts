// src/pages/api/users/logExport.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { getProxyUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import logger from "@/lib/logger";

const ALLOWED_ROLES = ["HR", "ADMIN"];

export default async function handle(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const user = await getProxyUser(req, res);
    if (!user || !ALLOWED_ROLES.includes(user.role as string)) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { targetUsername, details } = req.body;

    if (!targetUsername) {
      return res.status(400).json({ message: "Missing target username." });
    }

    // Create Audit Log for Export
    await prisma.auditLog.create({
      data: {
        action: "EXPORT_PROFILE",
        performedBy: user.username,
        targetUsername: targetUsername,
        userUsername: targetUsername,
        details: JSON.stringify(details || { action: "Generated full personnel report" }, null, 2),
      },
    });

    return res.status(200).json({ message: "Export logged successfully" });
  } catch (error: any) {
    logger.error("Error logging export:", error);
    return res.status(500).json({ message: "Failed to log export" });
  }
}

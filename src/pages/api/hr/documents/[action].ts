// src/pages/api/hr/documents/[action].ts
import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await getProxyUser(req, res);
  if (!user || (user.role !== "ADMIN" && user.role !== "HR")) {
    return res.status(401).json({ message: "Unauthorized access." });
  }

  const { action, id } = req.query;

  if (typeof id !== "string") {
    return res.status(400).json({ message: "Invalid artifact identifier." });
  }

  try {
    const artifact = await prisma.mediaArtifact.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!artifact) {
      return res.status(404).json({ message: "Artifact not found." });
    }

    const targetUsername = artifact.userUsername;

    switch (action) {
      case "approve": {
        if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

        await prisma.mediaArtifact.update({
          where: { id },
          data: { status: "Approved" },
        });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: "APPROVE_ARTIFACT",
            performedBy: user.username,
            targetUsername,
            userUsername: targetUsername,
            details: JSON.stringify({
              id,
              filename: artifact.filename,
              category: artifact.category,
            }),
          },
        });

        // Notification
        await prisma.notification.create({
          data: {
            message: `Your artifact '${artifact.filename}' has been approved by ${user.role}.`,
            recipientUsername: targetUsername,
            targetUrl: `/profile?tab=documents`,
          },
        });

        return res.status(200).json({ message: "Artifact approved." });
      }

      case "reject": {
        if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });
        const { reason } = req.body;

        await prisma.mediaArtifact.update({
          where: { id },
          data: { 
            status: "Rejected",
            // Assuming your schema might have a rejectionReason field, 
            // if not we store in details of audit log
          },
        });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: "REJECT_ARTIFACT",
            performedBy: user.username,
            targetUsername,
            userUsername: targetUsername,
            details: JSON.stringify({
              id,
              filename: artifact.filename,
              category: artifact.category,
              reason,
            }),
          },
        });

        // Notification
        await prisma.notification.create({
          data: {
            message: `Your artifact '${artifact.filename}' was rejected. Reason: ${reason || "Policy non-compliance"}.`,
            recipientUsername: targetUsername,
            targetUrl: `/profile?tab=documents`,
          },
        });

        return res.status(200).json({ message: "Artifact rejected." });
      }

      case "delete": {
        if (req.method !== "DELETE") return res.status(405).json({ message: "Method not allowed" });

        await prisma.mediaArtifact.delete({
          where: { id },
        });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: "DELETE_ARTIFACT",
            performedBy: user.username,
            targetUsername,
            userUsername: targetUsername,
            details: JSON.stringify({
              id,
              filename: artifact.filename,
              category: artifact.category,
            }),
          },
        });

        return res.status(200).json({ message: "Artifact purged." });
      }

      default:
        return res.status(400).json({ message: "Unknown action protocol." });
    }
  } catch (error: any) {
    console.error("HR Document Action Failure:", error);
    return res.status(500).json({ message: "Internal registry failure." });
  }
}

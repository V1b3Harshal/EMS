// src/pages/api/registry/delete.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userFromProxy = await getProxyUser(req, res);
  if (!userFromProxy) return res.status(401).json({ message: "Unauthorized." });

  if (req.method !== "DELETE") return res.status(405).json({ message: "Method not allowed." });

  const id = (req.query.id as string) || (req.body?.id as string);
  
  if (!id) {
    return res.status(400).json({ message: "Artifact identifier required." });
  }

  try {
    const artifact = await prisma.mediaArtifact.findUnique({
      where: { id },
    });

    if (!artifact) return res.status(404).json({ message: "Artifact not found." });

    // Security Matrix
    const isOwner = artifact.userUsername === userFromProxy.username;
    const isPrivileged = userFromProxy.role === "ADMIN" || userFromProxy.role === "HR";

    // Only HR/ADMIN can delete company records; users can delete their personal vault items
    if (!isPrivileged && !isOwner) {
      return res.status(403).json({ message: "Artifact purge denied." });
    }

    await prisma.mediaArtifact.delete({
      where: { id },
    });

    // Audit Log
    await prisma.auditLog.create({
      data: {
        action: "DELETE_ARTIFACT",
        performedBy: userFromProxy.username,
        targetUsername: artifact.userUsername,
        userUsername: artifact.userUsername,
        details: JSON.stringify({ id, category: artifact.category, filename: artifact.filename }),
      },
    });

    return res.status(200).json({ message: "Artifact purged from registry." });
  } catch (error) {
    console.error("Registry Purge Failure:", error);
    return res.status(500).json({ message: "Internal registry failure." });
  }
}

// src/pages/api/registry/download.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userFromProxy = await getProxyUser(req, res);
  if (!userFromProxy) return res.status(401).json({ message: "Unauthorized access denied." });

  const { id } = req.query;
  if (!id || typeof id !== "string") {
    return res.status(400).json({ message: "Artifact identifier required." });
  }

  try {
    const artifact = await prisma.mediaArtifact.findUnique({
      where: { id },
    });

    if (!artifact) return res.status(404).json({ message: "Artifact not found in registry." });

    // Security Matrix
    const isOwner = artifact.userUsername === userFromProxy.username;
    const isPrivileged = userFromProxy.role === "ADMIN" || userFromProxy.role === "HR";

    if (!isPrivileged && !isOwner) {
      return res.status(403).json({ message: "Access to private artifact denied." });
    }

    if (!artifact.data) {
       return res.status(404).json({ message: "Artifact binary content missing." });
    }

    // High-Performance Binary Serialization
    const buffer = Buffer.from(artifact.data);
    const { view } = req.query;
    const disposition = view === "true" ? "inline" : "attachment";

    // Optimized Header Matrix
    res.setHeader("Content-Type", artifact.fileType || "application/octet-stream");
    res.setHeader("Content-Disposition", `${disposition}; filename="${artifact.filename}"`);
    res.setHeader("Content-Length", buffer.length);
    res.setHeader("Cache-Control", "private, max-age=3600"); // Cache for 1 hour
    res.setHeader("X-Content-Type-Options", "nosniff");

    return res.status(200).send(buffer);
  } catch (error) {
    console.error("Registry Retrieval Failure:", error);
    return res.status(500).json({ message: "Internal registry failure." });
  }
}

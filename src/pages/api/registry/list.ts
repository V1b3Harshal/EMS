// src/pages/api/registry/list.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const userFromProxy = await getProxyUser(req, res);
  if (!userFromProxy) return res.status(401).json({ message: "Unauthorized" });

  const { username, type } = req.query;
  if (!username || typeof username !== "string" || !type) {
    return res.status(400).json({ message: "Username and artifact classification required." });
  }

  // Security Matrix
  if (userFromProxy.role !== "ADMIN" && userFromProxy.role !== "HR" && userFromProxy.username !== username) {
    return res.status(403).json({ message: "Access to private registry denied." });
  }

  try {
    const where: any = { userUsername: username };

    if (type === "PAYSLIP") {
      where.category = "salary_slip";
    } else if (type === "PERSONNEL_DOC") {
      // Fetch everything except payslips for the general personnel doc view
      where.category = { not: "salary_slip" };
    } else if (type === "DIGILOCKER") {
      // In this system, Digilocker is just the user's view of their docs
      // We can filter by specific categories if needed, or just return all
    }

    const artifacts = await prisma.mediaArtifact.findMany({
      where,
      select: { 
        id: true, 
        filename: true, 
        fileType: true, 
        size: true, 
        dateCreated: true, 
        category: true,
        month: true,
        year: true,
        status: true
      },
      orderBy: { dateCreated: "desc" },
    });

    const formattedArtifacts = artifacts.map(doc => ({
      ...doc,
      downloadUrl: `/api/registry/download?id=${doc.id}`,
      dateUploaded: doc.dateCreated.toISOString().split('T')[0],
    }));

    return res.status(200).json(formattedArtifacts);
  } catch (error) {
    console.error("Registry Query Failure:", error);
    return res.status(500).json({ message: "Internal registry failure." });
  }
}

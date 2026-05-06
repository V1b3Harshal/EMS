// src/pages/api/registry/sync.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";
import busboy from "busboy";
import fs from "fs";
import path from "path";
import { DocumentCategory } from "@prisma/client";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Use the high-performance Proxy User pattern
  const user = await getProxyUser(req, res);
  if (!user) return res.status(401).json({ message: "Unauthorized access denied." });

  if (req.method !== "POST") return res.status(405).json({ message: "Method logic not permitted." });

  const bb = busboy({ headers: req.headers });
  const fields: any = {};
  let fileBuffer: Buffer | null = null;
  let filename = "";
  let mimeType = "";

  const parseForm = () =>
    new Promise<void>((resolve, reject) => {
      const filePromises: Promise<void>[] = [];

      bb.on("field", (fieldname, value) => {
        fields[fieldname] = value;
      });

      bb.on("file", (fieldname, file, info) => {
        filename = info.filename;
        mimeType = info.mimeType;
        const chunks: Buffer[] = [];
        
        const filePromise = new Promise<void>((fResolve) => {
          file.on("data", (d) => chunks.push(d));
          file.on("end", () => {
            fileBuffer = Buffer.concat(chunks);
            fResolve();
          });
        });
        
        filePromises.push(filePromise);
      });

      bb.on("finish", async () => {
        try {
          await Promise.all(filePromises);
          resolve();
        } catch (err) {
          reject(err);
        }
      });
      
      bb.on("error", reject);
      req.pipe(bb);
    });

  try {
    await parseForm();
    const { type, username, category, month, year } = fields;

    if (!type || !username || !fileBuffer) {
      return res.status(400).json({ message: "Mandatory registry metadata missing." });
    }

    const buffer = fileBuffer as Buffer;

    // Role-based security matrix
    const isSelf = user.username === username;
    const isPrivileged = user.role === "ADMIN" || user.role === "HR";

    if (!isPrivileged && !isSelf) {
      return res.status(403).json({ message: "Cross-personnel artifact modification denied." });
    }

    switch (type) {
      case "PROFILE_PHOTO": {
        const uploadDir = path.join(process.cwd(), "public", "uploads", "profiles");
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        const filePath = `/uploads/profiles/${username}_${filename}`;
        const fullPath = path.join(process.cwd(), "public", filePath);
        fs.writeFileSync(fullPath, buffer);

        await prisma.user.update({
          where: { username },
          data: { avatarImageUrl: filePath, profileImageUrl: filePath },
        });

        // Also archive as a media artifact for history
        await prisma.mediaArtifact.create({
          data: {
            userUsername: username,
            filename,
            fileType: mimeType,
            data: buffer,
            size: buffer.length,
            category: "photo",
          },
        });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: "UPLOAD_ARTIFACT",
            performedBy: user.username,
            targetUsername: username,
            userUsername: username,
            details: JSON.stringify({ category: "photo", filename }),
          },
        });

        return res.status(200).json({ message: "Identity artifact synchronized.", url: filePath });
      }

      case "PERSONNEL_DOC":
      case "DIGILOCKER":
      case "PAYSLIP": {
        // Universal Artifact Storage
        const payload: any = {
          userUsername: username,
          filename,
          fileType: mimeType,
          data: buffer,
          size: buffer.length,
          category: (category as DocumentCategory) || (type === "PAYSLIP" ? "salary_slip" : "others"),
        };

        if (type === "PAYSLIP") {
          if (!isPrivileged) return res.status(403).json({ message: "Financial synchronization restricted to HR/ADMIN." });
          if (!month || !year) return res.status(400).json({ message: "Fiscal cycle metadata (month/year) required." });
          payload.month = parseInt(month, 10);
          payload.year = parseInt(year, 10);
        }

        const artifact = await prisma.mediaArtifact.create({ data: payload });

        // Audit Log
        await prisma.auditLog.create({
          data: {
            action: "UPLOAD_ARTIFACT",
            performedBy: user.username,
            targetUsername: username,
            userUsername: username,
            details: JSON.stringify({
              category: payload.category,
              filename,
              type,
              month: payload.month,
              year: payload.year,
            }),
          },
        });

        if (type === "PAYSLIP") {
          await prisma.notification.create({
            data: {
              message: `Financial artifact for ${month}/${year} has been deposited.`,
              recipientUsername: username,
              targetUrl: `/profile?tab=payslips`,
            },
          });
        }

        return res.status(200).json({ message: "Artifact archived in registry.", artifact });
      }

      default:
        return res.status(400).json({ message: "Unknown artifact classification." });
    }
  } catch (error: any) {
    console.error("Critical Registry Sync Failure:", error);
    return res.status(500).json({ message: "System-level synchronization failure." });
  }
}

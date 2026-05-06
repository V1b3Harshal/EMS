import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getProxyUser } from "@/lib/auth";
import formidable from "formidable";
import fs from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await getProxyUser(req, res);
  if (!user) return res.status(401).json({ message: "Unauthorized" });

  if (req.method === "GET") {
    const { submittedBy, page = "1" } = req.query;
    const p = parseInt(page as string) || 1;
    const limit = 10;
    const skip = (p - 1) * limit;

    try {
      const total = await prisma.mediaArtifact.count({
        where: { userUsername: submittedBy as string, category: "other_documents" },
      });

      const documents = await prisma.mediaArtifact.findMany({
        where: { userUsername: submittedBy as string, category: "other_documents" },
        orderBy: { dateCreated: "desc" },
        take: limit,
        skip: skip,
      });

      const formatted = documents.map(doc => ({
        id: doc.id,
        filename: doc.filename,
        dateSubmitted: doc.dateCreated,
        status: (doc.status || "Pending").toLowerCase(),
      }));

      return res.status(200).json({
        documents: formatted,
        totalPages: Math.ceil(total / limit),
      });
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch documents" });
    }
  }

  if (req.method === "POST") {
    const form = formidable({});
    
    return new Promise((resolve, reject) => {
      form.parse(req, async (err, fields, files) => {
        if (err) {
          res.status(500).json({ message: "Upload failed" });
          return resolve(true);
        }

        const file = files.file?.[0] || files.file;
        const submittedBy = fields.submittedBy?.[0] || fields.submittedBy;

        if (!file || !submittedBy) {
          res.status(400).json({ message: "File and owner required" });
          return resolve(true);
        }

        try {
          const uploadResult = await cloudinary.uploader.upload((file as any).filepath, {
            folder: `ems/hr/${submittedBy}`,
            resource_type: "auto",
          });

          await prisma.mediaArtifact.create({
            data: {
              filename: (file as any).originalFilename,
              fileType: (file as any).mimetype,
              size: (file as any).size,
              category: "other_documents",
              status: "Pending",
              userUsername: submittedBy as string,
              // We don't store the URL in the DB if we use a download proxy, 
              // but if we want to use Cloudinary directly, we'd store public_id
            },
          });

          res.status(200).json({ message: "Submission successful" });
          resolve(true);
        } catch (uploadError) {
          res.status(500).json({ message: "Transmission error" });
          resolve(true);
        }
      });
    });
  }

  return res.status(405).json({ message: "Method not allowed" });
}

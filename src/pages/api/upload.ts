import type { NextApiRequest, NextApiResponse } from "next";
import { getProxyUser } from "@/lib/auth";
import formidable from "formidable";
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

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const form = formidable({});
  
  return new Promise((resolve, reject) => {
    form.parse(req, async (err, fields, files) => {
      if (err) {
        res.status(500).json({ message: "Upload failed" });
        return resolve(true);
      }

      const file = files.file?.[0] || files.file;
      if (!file) {
        res.status(400).json({ message: "No file provided" });
        return resolve(true);
      }

      try {
        const uploadResult = await cloudinary.uploader.upload((file as any).filepath, {
          folder: `ems/tickets/${user.username}`,
          resource_type: "auto",
        });

        res.status(200).json({ 
          url: uploadResult.secure_url,
          filename: (file as any).originalFilename 
        });
        resolve(true);
      } catch (uploadError) {
        console.error("Cloudinary Error:", uploadError);
        res.status(500).json({ message: "Cloudinary transmission error" });
        resolve(true);
      }
    });
  });
}

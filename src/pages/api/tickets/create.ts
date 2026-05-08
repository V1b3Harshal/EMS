import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";
import { sendNotification } from "@/lib/notifications";

export default async function handle(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { subject, description, fileUrl, fileName } = req.body;

  if (!subject || !description) {
    return res.status(400).json({ message: "Subject and description are required." });
  }

  try {
    const result = await prisma.ticket.create({
      data: {
        subject: subject,
        user: { connect: { username: session.user.username } },
        messages: {
          create: [{ 
            userUsername: session.user.username, 
            text: description,
            // @ts-ignore
            fileUrl: fileUrl,
            // @ts-ignore
            fileName: fileName
          }],
        },
      },
    });

    // Notify HR about the new request
    await sendNotification({
      message: `New Profile Update Request from ${session.user.username}: ${subject}`,
      targetUrl: `/manage/tickets`,
      roleTargets: ["HR", "ADMIN"],
    });

    res.status(201).json(result);
  } catch (error) {
    console.error("Failed to create ticket:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

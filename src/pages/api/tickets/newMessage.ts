// src/pages/api/tickets/newMessage.ts

import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const messageSchema = z.object({
  message: z.string().min(1, "Message cannot be empty."),
  ticketId: z.string().min(1, "Ticket ID is required."),
  username: z.string().min(1, "Username is required."),
  fileUrl: z.string().optional(),
  fileName: z.string().optional(),
});

type SuccessResponse = {
  id: string;
  text: string;
  ticketId: string;
  userUsername: string;
  user: {
    username: string;
    firstName: string;
    lastName: string;
  };
  fileUrl?: string | null;
  fileName?: string | null;
  dateCreated: string;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const { message, username, ticketId, fileUrl, fileName } = messageSchema.parse(req.body);

    const newMessage = await prisma.message.create({
      data: {
        text: message,
        ticketId: ticketId,
        userUsername: username,
        // @ts-ignore - Temporary until prisma generate succeeds
        fileUrl: fileUrl,
        // @ts-ignore - Temporary until prisma generate succeeds
        fileName: fileName,
      },
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const formattedMessage: SuccessResponse = {
      id: newMessage.id,
      text: newMessage.text,
      ticketId: newMessage.ticketId,
      userUsername: newMessage.userUsername,
      user: newMessage.user,
      // @ts-ignore
      fileUrl: newMessage.fileUrl,
      // @ts-ignore
      fileName: newMessage.fileName,
      dateCreated: newMessage.dateCreated.toISOString(),
    };

    return res.status(201).json(formattedMessage);
  } catch (error: any) {
    console.error("Error creating comment:", error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: error.errors[0].message });
    }
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

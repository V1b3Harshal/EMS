// src/pages/api/documents/uploadByUsername.ts
import { NextApiRequest, NextApiResponse } from 'next';
import busboy from 'busboy';
import { prisma } from '@/lib/prisma';

export const config = { api: { bodyParser: false } };

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const ALLOWED_EXTS = [
  '.pdf', '.doc', '.docx',
  '.jpg', '.jpeg', '.png',
  '.xls', '.xlsx',
  '.txt', '.csv',
];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end('Method Not Allowed');
  }

  try {
    await new Promise<void>((resolve, reject) => {
      let username: string | undefined;
      let filename: string | undefined;
      let fileSize = 0;
      const buffers: Buffer[] = [];

      const bb = busboy({
        headers: req.headers,
        limits: { fileSize: MAX_FILE_SIZE },
      });

      bb.on('field', (name, val) => {
        if (name === 'username') username = val;
      });

      bb.on('file', (_field, stream, info) => {
        const ext = '.' + info.filename.split('.').pop()?.toLowerCase();
        if (!ALLOWED_EXTS.includes(ext)) {
          res.status(400).json({ error: 'Invalid file type' });
          stream.resume();
          return resolve();
        }
        filename = info.filename;

        stream.on('data', (chunk: Buffer) => {
          fileSize += chunk.length;
          buffers.push(chunk);
        });

        stream.on('limit', () => {
          res.status(413).json({ error: 'File too large. Maximum 50 MB.' });
          resolve();
        });

        stream.on('error', (err) => {
          console.error('Stream error:', err);
          res.status(500).json({ error: 'File upload failed' });
          reject(err);
        });
      });

      bb.on('error', (err) => {
        console.error('Busboy error:', err);
        if (!res.writableEnded) res.status(500).json({ error: 'Upload parsing failed' });
        reject(err);
      });

      bb.on('finish', async () => {
        // If we’ve already responded (e.g. invalid type / too large), just return:
        if (res.writableEnded) return resolve();

        if (!username) {
          res.status(400).json({ error: 'Username is required' });
          return resolve();
        }
        if (!filename || buffers.length === 0) {
          res.status(400).json({ error: 'No file uploaded' });
          return resolve();
        }

        const fileBuffer = Buffer.concat(buffers);
        try {
           const doc = await prisma.document.create({
               data: {
                filename,
                 data: fileBuffer,
                 userUsername: username,
               },
               select: {
                id: true,
                 filename: true,
                 userUsername: true,
                 dateCreated: true,
               },
             });
          res.status(200).json(doc);
        } catch (dbErr) {
          console.error('DB error saving document:', dbErr);
          res.status(500).json({ error: 'Database error occurred' });
        }
        resolve();
      });

      req.pipe(bb);
    });

  } catch (err) {
    // If something unexpected leaks out:
    console.error('Unexpected upload error:', err);
    if (!res.writableEnded) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

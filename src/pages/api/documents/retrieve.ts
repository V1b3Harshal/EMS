import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import mime from 'mime-types';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const id = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
  if (!id) {
    return res.status(400).json({ error: 'ID must be provided' });
  }

  try {
    const file = await prisma.document.findUnique({
      where: { id },
      select: { filename: true, data: true },
    });

    if (!file) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const { filename, data } = file;
    const mimeType = mime.lookup(filename) || 'application/octet-stream';

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', data.length);

    return res.status(200).send(data);
  } catch (err) {
    console.error('Error retrieving document:', err);
    return res.status(500).json({ error: 'Failed to retrieve document' });
  }
}

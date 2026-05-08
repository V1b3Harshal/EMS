import type { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-config";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";
import { sendEmail } from "@/lib/sendEmail";
import busboy from "busboy";
import fs from "fs";
import path from "path";
import {
  QualificationLevel,
  UserRole,
  Gender,
  BloodGroup,
  EmploymentType,
  DocumentCategory,
  WorkLocation,
  Department,
  Position,
} from "@prisma/client";

export const config = {
  api: {
    bodyParser: false,
  },
};

interface FormFields {
  [key: string]: any;
}

interface FileEntry {
  filename: string;
  buffer: Buffer;
}

interface DocumentUpload {
  file?: FileEntry;
  displayName?: string;
  category: DocumentCategory;
}

const generateUsername = (firstName: string) => {
  return `${firstName.toLowerCase()}${Math.floor(1000 + Math.random() * 9000)}`;
};

const generateSecurePassword = () => {
  return Math.random().toString(36).slice(-10);
};

const validateEmail = (email: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const safeJsonParse = <T>(str: any): T[] => {
  try {
    return typeof str === "string" ? JSON.parse(str) : [];
  } catch {
    return [];
  }
};

export default async function handle(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return res.status(401).json({ message: "Unauthorized access protocols denied." });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method logic not permitted." });
  }

  const bb = busboy({ headers: req.headers, limits: { files: 100, fileSize: 200 * 1024 * 1024 } });
  const fields: FormFields = {};
  const documentsMap: Record<string, Record<number, DocumentUpload>> = {};

  const parseForm = () =>
    new Promise<void>((resolve, reject) => {
      const filePromises: Promise<void>[] = [];

      bb.on("field", (fieldname, value) => {
        const docMatch = fieldname.match(/^documents\[(.+?)\]\[(\d+)\]\[(.+?)\]$/);
        if (docMatch) {
          const [_, cat, idxStr, field] = docMatch;
          const idx = parseInt(idxStr, 10);
          if (!documentsMap[cat]) documentsMap[cat] = {};
          if (!documentsMap[cat][idx]) documentsMap[cat][idx] = { category: cat as any };
          if (field === "displayName") documentsMap[cat][idx].displayName = value;
        } else {
          const nestedMatch = fieldname.match(/^(.+?)\[(.+?)\]$/);
          if (nestedMatch) {
            const [_, parent, child] = nestedMatch;
            if (!fields[parent]) fields[parent] = {};
            fields[parent][child] = value;
          } else {
            fields[fieldname] = value;
          }
        }
      });

      bb.on("file", (fieldname, file, info) => {
        const { filename } = info;
        const chunks: Buffer[] = [];

        const filePromise = new Promise<void>((fResolve) => {
          file.on("data", (d) => chunks.push(d));
          file.on("end", () => {
            const buffer = Buffer.concat(chunks);
            
            if (fieldname === "profileImage") {
              fields.profileImage = { filename, buffer };
            } else {
              const docMatch = fieldname.match(/^documents\[(.+?)\]\[(\d+)\]\[file\]$/);
              if (docMatch) {
                const [_, cat, idxStr] = docMatch;
                const idx = parseInt(idxStr, 10);
                if (!documentsMap[cat]) documentsMap[cat] = {};
                if (!documentsMap[cat][idx]) documentsMap[cat][idx] = { category: cat as any };
                documentsMap[cat][idx].file = { filename, buffer };
              }
            }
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

    const {
      firstName, lastName, email, phoneNumber, role, dob,
      department, position, nationality, gender, bloodGroup,
      workLocation, employmentType, joiningDate,
      emergencyContacts, qualifications, experiences, certifications
    } = fields;

    if (!firstName || !lastName || !email || !phoneNumber || !role || !department || !position) {
      return res.status(400).json({ message: "Mandatory synchronization fields missing." });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid identity email format." });
    }

    const username = generateUsername(firstName);
    const generatedPassword = generateSecurePassword();
    const hashedPassword = await bcrypt.hash(generatedPassword, 10);

    const parsedEmergencyContacts = safeJsonParse(emergencyContacts);
    const parsedQualifications = safeJsonParse(qualifications);
    const parsedExperiences = safeJsonParse(experiences);
    const parsedCertifications = safeJsonParse(certifications);

    // Atomic Transaction for Data Integrity
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Core User Matrix
      const newUser = await tx.user.create({
        data: {
          username,
          firstName,
          lastName,
          email,
          phoneNumber,
          password: hashedPassword,
          role: role as UserRole,
          department: department as Department,
          position: position as Position,
          gender: gender as Gender,
          bloodGroup: bloodGroup as BloodGroup,
          workLocation: workLocation as WorkLocation,
          employmentType: employmentType as EmploymentType,
          nationality,
          dob: dob ? new Date(dob) : undefined,
          joiningDate: joiningDate ? new Date(joiningDate) : undefined,
          leaveBalance: 28,
          profileImageUrl: fields.profileImage ? `/uploads/profiles/${username}_${fields.profileImage.filename}` : null,
          avatarImageUrl: fields.profileImage ? `/uploads/profiles/${username}_${fields.profileImage.filename}` : null,
          residentialAddress: {
            create: {
              flat: fields.residentialAddress?.flat || "",
              street: fields.residentialAddress?.street || "",
              city: fields.residentialAddress?.city || "",
              state: fields.residentialAddress?.state || "",
              pin: fields.residentialAddress?.pin || "",
              landmark: fields.residentialAddress?.landmark || "",
              district: fields.residentialAddress?.district || "",
            }
          },
          permanentAddress: {
            create: {
              flat: fields.permanentAddress?.flat || fields.residentialAddress?.flat || "",
              street: fields.permanentAddress?.street || fields.residentialAddress?.street || "",
              city: fields.permanentAddress?.city || fields.residentialAddress?.city || "",
              state: fields.permanentAddress?.state || fields.residentialAddress?.state || "",
              pin: fields.permanentAddress?.pin || fields.residentialAddress?.pin || "",
              landmark: fields.permanentAddress?.landmark || fields.residentialAddress?.landmark || "",
              district: fields.permanentAddress?.district || fields.residentialAddress?.district || "",
            }
          }
        }
      });

      // 2. Link Extended Protocols
      if (parsedEmergencyContacts.length > 0) {
        await tx.emergencyContact.createMany({
          data: parsedEmergencyContacts.map((ec: any) => ({
            ...ec,
            userUsername: newUser.username
          }))
        });
      }

      if (parsedQualifications.length > 0) {
        await tx.qualification.createMany({
          data: parsedQualifications.map((q: any) => ({
            ...q,
            username: newUser.username,
            startDate: q.startDate ? new Date(q.startDate) : null,
            endDate: q.endDate ? new Date(q.endDate) : null,
          }))
        });
      }

      if (parsedExperiences.length > 0) {
        await tx.experience.createMany({
          data: parsedExperiences.map((exp: any) => ({
            ...exp,
            username: newUser.username,
            startDate: new Date(exp.startDate),
            endDate: exp.endDate ? new Date(exp.endDate) : null,
          }))
        });
      }

      if (parsedCertifications.length > 0) {
        await tx.certification.createMany({
          data: parsedCertifications.map((cert: any) => ({
            ...cert,
            username: newUser.username,
            issueDate: cert.issueDate ? new Date(cert.issueDate) : null,
            expiryDate: cert.expiryDate ? new Date(cert.expiryDate) : null,
          }))
        });
      }

      // 3. Archive Documents
      const docsToCreate = [];
      for (const cat of Object.keys(documentsMap)) {
        for (const idx of Object.keys(documentsMap[cat])) {
          const doc = documentsMap[cat][idx as any];
          if (doc.file) {
            docsToCreate.push({
              filename: doc.displayName || doc.file.filename,
              data: doc.file.buffer,
              size: doc.file.buffer.length,
              userUsername: newUser.username,
              category: doc.category as DocumentCategory,
            });
          }
        }
      }

      if (docsToCreate.length > 0) {
        await tx.mediaArtifact.createMany({ data: docsToCreate });
      }

      return newUser;
    });

    if (fields.profileImage) {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "profiles");
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, `${username}_${fields.profileImage.filename}`);
      fs.writeFileSync(filePath, fields.profileImage.buffer);
    }

    // 4. Log Enrollment Protocol
    await prisma.auditLog.create({
      data: {
        action: "CREATE_USER",
        performedBy: session.user.username,
        targetUsername: username,
        userUsername: username,
        details: JSON.stringify({
          message: "Personnel enrollment protocol initiated",
          initialRole: role,
          initialDepartment: department,
          timestamp: new Date().toISOString()
        })
      }
    });

    await sendEmail(email, username, generatedPassword);
    return res.status(200).json({ username: result.username });

  } catch (error: any) {
    console.error("Critical Backend Protocol Failure:", error);
    if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ message: "Identity conflict: Email or Identifier already exists in the matrix." });
    }
    return res.status(500).json({ message: "System-level synchronization failure." });
  }
}

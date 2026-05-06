import * as z from "zod";

// --- Address Schema ---
export const addressSchema = z.object({
  flat: z.string().min(1, "Unit/Flat identifier required"),
  street: z.string().min(1, "Street/Zone identifier required"),
  landmark: z.string().optional(),
  city: z.string().min(1, "City localization required"),
  district: z.string().optional(),
  state: z.string().min(1, "State/Province required"),
  pin: z.string().regex(/^\d{6}$/, "Pin code must be precisely 6 numeric digits"),
});

// --- Document Schema ---
const documentItemSchema = z.object({
  id: z.string(),
  file: z.any(), // File object artifact
  displayName: z.string(),
});

export const documentsSchema = z.object({
  documents: z.record(z.string(), z.array(documentItemSchema)).default({}),
});

// --- Personal Info Schema ---
export const personalInfoSchema = z.object({
  firstName: z.string().min(2, "Legal First Name must be at least 2 characters"),
  middleName: z.string().optional().nullable(),
  lastName: z.string().min(2, "Legal Last Name must be at least 2 characters"),
  email: z.string().email("Invalid synchronization email protocol"),
  phoneNumber: z.string().regex(/^\d{10}$/, "Mobile matrix must be precisely 10 numeric digits"),
  dob: z.string().refine((val) => !isNaN(Date.parse(val)), "Invalid Birth Cycle timestamp"),
  gender: z.enum(["M", "F", "Other"], { required_error: "Identity Aspect (Gender) must be specified" }),
  bloodGroup: z.string().optional().nullable(),
  nationality: z.string().optional().nullable(),
  residentialAddress: addressSchema.partial().optional().nullable(),
  permanentAddress: addressSchema.partial().optional().nullable(),
  sameAsResidential: z.boolean().default(false),
  profileImageUrl: z.string().optional().nullable(),
  avatarImageUrl: z.string().optional().nullable(),
  emergencyContacts: z.array(z.object({
    name: z.string().min(1, "Contact legal name required"),
    relationship: z.string().min(1, "Registry relationship required"),
    phoneNumber: z.string().regex(/^\d{10}$/, "Secure link must be 10 numeric digits"),
    email: z.string().email("Invalid contact email artifact").optional().or(z.literal("")).nullable(),
  })).optional().default([]),
});

// --- Job Details Schema ---
export const jobDetailsSchema = z.object({
  department: z.string().min(1, "Division assignment required"),
  position: z.string().min(1, "Strategic position required"),
  role: z.enum(["ADMIN", "HR", "EMPLOYEE"], { required_error: "System Privilege Role must be assigned" }),
  workLocation: z.string().min(1, "Physical Operational Node required"),
  employmentType: z.string().optional().nullable(),
  joiningDate: z.string().refine((val) => !isNaN(Date.parse(val)), "Invalid Induction timestamp"),
});

// --- Qualifications Schema ---
export const qualificationsSchema = z.object({
  qualifications: z.array(z.object({
    name: z.string().min(1, "Credential name artifact required"),
    level: z.string().min(1, "Classification required"),
    institution: z.string().min(1, "Issuing institution required"),
    startDate: z.string().min(1, "Commencement period required"),
    endDate: z.string().min(1, "Conclusion period required"),
  })),
  experiences: z.array(z.object({
    jobTitle: z.string().min(1, "Professional title required"),
    company: z.string().min(1, "Organization identity required"),
    startDate: z.string().min(1, "Start period required"),
    endDate: z.string().optional(),
    description: z.string().optional(),
  })),
});

// --- Full Schema for the Wizard ---
export const onboardingSchema = personalInfoSchema
  .merge(jobDetailsSchema)
  .merge(qualificationsSchema)
  .merge(documentsSchema);

export type OnboardingData = z.infer<typeof onboardingSchema>;

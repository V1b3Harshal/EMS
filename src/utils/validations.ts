import { CreateUserFormData, Address } from "@/pages/add-New-Employee";

/** Utility to check if a string is a valid date (e.g. "2023-01-01"). */
function isValidDate(dateString: any): boolean {
  if (typeof dateString !== 'string' || !dateString.trim()) return false;
  const timestamp = Date.parse(dateString);
  return !Number.isNaN(timestamp);
}

/** Check if start <= end (treat empty end date as optional). */
function isStartBeforeEnd(start: any, end: any): boolean {
  if (typeof start !== 'string' || !start.trim()) return true;
  if (typeof end !== 'string' || !end.trim()) return true;
  return new Date(start) <= new Date(end);
}

/** Check if an Address object is effectively empty. */
export function isAddressEmpty(addressObj: Partial<Address> | null | undefined): boolean {
  if (!addressObj) return true;
  return (
    !addressObj.flat?.trim() &&
    !addressObj.street?.trim() &&
    !addressObj.city?.trim() &&
    !addressObj.state?.trim() &&
    !addressObj.pin?.trim()
  );
}

/** 1. Personal Info Validation */
export function validatePersonalInfo(data: CreateUserFormData): string[] {
  const errors: string[] = [];

  if (!data.firstName?.trim()) errors.push("Identity verification requires a Legal First Name.");
  if (!data.lastName?.trim()) errors.push("Identity verification requires a Legal Last Name.");

  if (!data.email?.trim()) {
    errors.push("An Identity Sync Email is mandatory.");
  } else {
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(data.email)) errors.push("The provided email format is invalid for synchronization.");
  }

  if (!data.phoneNumber?.trim()) {
    errors.push("A Secure Mobile Number is required for communication.");
  } else if (!/^\d{10,}$/.test(data.phoneNumber.replace(/\D/g, ''))) {
    errors.push("Phone number must contain at least 10 digits.");
  }

  if (!data.dob?.trim()) {
    errors.push("Birth Date Protocol must be initialized.");
  } else if (!isValidDate(data.dob)) {
    errors.push("The provided Birth Date is invalid.");
  }

  if (isAddressEmpty(data.residentialAddress)) {
    errors.push("Primary Residence localization data is missing.");
  } else {
    if (!data.residentialAddress?.city?.trim()) errors.push("Residence City is required.");
    if (!data.residentialAddress?.state?.trim()) errors.push("Residence State is required.");
    if (!data.residentialAddress?.pin?.trim()) errors.push("Residence Postal Pin is required.");
  }

  if (!data.sameAsResidential && isAddressEmpty(data.permanentAddress)) {
    errors.push("Permanent Domicile data is required for distinct residency.");
  }

  return errors;
}

/** 2. Job Details Validation */
export function validateJobDetails(data: CreateUserFormData): string[] {
  const errors: string[] = [];

  if (!data.role?.trim()) errors.push("System Privilege Role must be assigned.");
  if (!data.department?.trim()) errors.push("Functional Department assignment is missing.");
  if (!data.position?.trim()) errors.push("Strategic Position must be defined.");
  if (!data.employmentType?.trim()) errors.push("Contractual Engagement is required.");
  
  if (!data.joiningDate?.trim()) {
    errors.push("Activation Date (Joining) is mandatory.");
  } else if (!isValidDate(data.joiningDate)) {
    errors.push("The Activation Date provided is invalid.");
  }

  if (!data.workLocation?.trim()) errors.push("Physical Work Location site must be selected.");

  return errors;
}

/** 3. Qualifications / Experiences / Certifications */
export function validateQualifications(data: CreateUserFormData): string[] {
  const errors: string[] = [];

  // Academic Credentials
  (data.qualifications || []).forEach((q: any, idx: number) => {
    const id = `Credential #${idx + 1}`;
    if (!q.level?.trim()) errors.push(`${id}: Academic level is not classified.`);
    if (!q.name?.trim()) errors.push(`${id}: Degree/Diploma name is missing.`);
    if (!q.institution?.trim()) errors.push(`${id}: Issuing institution is required.`);
    if (q.startDate && !isValidDate(q.startDate)) errors.push(`${id}: Commencement date is invalid.`);
    if (q.endDate && !isValidDate(q.endDate)) errors.push(`${id}: Conclusion date is invalid.`);
    if (q.startDate && q.endDate && !isStartBeforeEnd(q.startDate, q.endDate)) {
      errors.push(`${id}: Conclusion must occur after commencement.`);
    }
  });

  // Professional Timeline
  (data.experiences || []).forEach((exp: any, idx: number) => {
    const id = `Experience #${idx + 1}`;
    if (!exp.jobTitle?.trim()) errors.push(`${id}: Professional title is required.`);
    if (!exp.company?.trim()) errors.push(`${id}: Organization name is missing.`);
    if (!exp.startDate?.trim()) {
      errors.push(`${id}: Start period is mandatory.`);
    } else if (!isValidDate(exp.startDate)) {
      errors.push(`${id}: Start period date is invalid.`);
    }
    if (exp.endDate && !isValidDate(exp.endDate)) errors.push(`${id}: End period date is invalid.`);
    if (exp.startDate && exp.endDate && !isStartBeforeEnd(exp.startDate, exp.endDate)) {
      errors.push(`${id}: Timeline conclusion must follow the start period.`);
    }
  });

  return errors;
}

/** 4. Documents Validation */
export function validateDocuments(data: CreateUserFormData): string[] {
  const errors: string[] = [];
  if (!data.documents) return errors;

  // Ensure at least one identity document is present for higher integrity
  const idDocs = [
    ...(data.documents.aadhaar_card || []),
    ...(data.documents.pan_card || []),
    ...(data.documents.passport || [])
  ];
  
  if (idDocs.length === 0) {
    errors.push("At least one primary identity artifact (Aadhaar/PAN/Passport) is required for verification.");
  }

  return errors;
}

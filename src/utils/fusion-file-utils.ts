// src/utils/fusion-file-utils.ts

export const ALLOWED_DOCUMENT_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "doc", "docx"];
export const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export interface ValidatedFile {
  file: File;
  error?: string;
}

export const validateFile = (file: File, type: "document" | "image"): ValidatedFile => {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const allowed = type === "document" ? ALLOWED_DOCUMENT_EXTENSIONS : ALLOWED_IMAGE_EXTENSIONS;

  if (!extension || !allowed.includes(extension)) {
    return { file, error: `Invalid format. Allowed: ${allowed.join(", ")}` };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { file, error: "File size exceeds 10MB limit." };
  }

  return { file };
};

/**
 * Flattens a nested object into FormData, handling File objects and arrays.
 * This format is compatible with the busboy parsing logic in our APIs.
 */
export const flattenToFormData = (data: any, formData = new FormData(), parentKey = "") => {
  if (data === null || data === undefined) return formData;

  if (data instanceof File) {
    formData.append(parentKey, data);
  } else if (Array.isArray(data)) {
    data.forEach((item, index) => {
      flattenToFormData(item, formData, `${parentKey}[${index}]`);
    });
  } else if (typeof data === "object" && !(data instanceof Date)) {
    Object.keys(data).forEach((key) => {
      const fullKey = parentKey ? `${parentKey}[${key}]` : key;
      flattenToFormData(data[key], formData, fullKey);
    });
  } else {
    formData.append(parentKey, data);
  }

  return formData;
};

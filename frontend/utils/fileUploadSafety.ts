/**
 * fileUploadSafety.ts
 * File upload validation and safety utilities.
 * Provides functions for validating file types, sizes, and sanitizing
 * file metadata to prevent path traversal and other attacks.
 */

// ─── Allowed File Types ─────────────────────────────────────────────

export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
]);

export const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'text/csv',
  'text/plain',
  'application/json',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
  'application/vnd.ms-excel', // .xls
  'application/msword', // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
]);

export const ALLOWED_ALL_TYPES = new Set([
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_DOCUMENT_TYPES,
]);

// ─── Size Limits ────────────────────────────────────────────────────

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_ALL_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

// ─── Validation Results ─────────────────────────────────────────────

export interface FileValidationResult {
  valid: boolean;
  error: string | null;
  sanitizedFileName: string;
}

// ─── File Name Sanitization ─────────────────────────────────────────

/**
 * Sanitize a file name to prevent path traversal and injection attacks.
 * Removes directory separators, null bytes, and other dangerous characters.
 */
export function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/[/\\]/g, '_')           // Replace directory separators
    .replace(/\0/g, '')               // Remove null bytes
    .replace(/\.\./g, '')             // Remove parent directory references
    .replace(/[<>:"|?*]/g, '_')       // Replace Windows-invalid chars
    .replace(/\s+/g, '_')             // Replace spaces with underscores
    .replace(/^\./, '')               // Remove leading dots (hidden files)
    .replace(/[^a-zA-Z0-9._-]/g, '_') // Replace remaining special chars
    .trim();
}

// ─── File Type Validation ───────────────────────────────────────────

/**
 * Validate a file based on MIME type and extension.
 * Checks both the MIME type and the file extension for consistency.
 */
export function validateFileType(
  file: File,
  allowedTypes: Set<string> = ALLOWED_ALL_TYPES,
): FileValidationResult {
  const sanitizedName = sanitizeFileName(file.name);
  const errors: string[] = [];

  // Check MIME type
  if (!allowedTypes.has(file.type)) {
    const typeList = Array.from(allowedTypes)
      .map((t) => t.split('/')[1])
      .join(', ');
    return {
      valid: false,
      error: `File type "${file.type || 'unknown'}" is not allowed. Allowed types: ${typeList}`,
      sanitizedFileName: sanitizedName,
    };
  }

  // Check extension matches MIME type
  const extension = sanitizedName.split('.').pop()?.toLowerCase();
  const mimeToExt: Record<string, string[]> = {
    'image/jpeg': ['jpg', 'jpeg'],
    'image/png': ['png'],
    'image/gif': ['gif'],
    'image/webp': ['webp'],
    'image/svg+xml': ['svg'],
    'application/pdf': ['pdf'],
    'text/csv': ['csv'],
    'text/plain': ['txt'],
    'application/json': ['json'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'],
    'application/vnd.ms-excel': ['xls'],
    'application/msword': ['doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  };

  const allowedExtensions = mimeToExt[file.type];
  if (allowedExtensions && extension && !allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File extension ".${extension}" does not match file type "${file.type}"`,
      sanitizedFileName: sanitizedName,
    };
  }

  return { valid: true, error: null, sanitizedFileName: sanitizedName };
}

// ─── File Size Validation ───────────────────────────────────────────

export function validateFileSize(
  file: File,
  maxSize: number = MAX_ALL_SIZE_BYTES,
): FileValidationResult {
  const sanitizedName = sanitizeFileName(file.name);

  if (file.size === 0) {
    return { valid: false, error: 'File is empty', sanitizedFileName: sanitizedName };
  }

  if (file.size > maxSize) {
    const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(1);
    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${fileSizeMB} MB) exceeds the maximum allowed size (${maxSizeMB} MB)`,
      sanitizedFileName: sanitizedName,
    };
  }

  return { valid: true, error: null, sanitizedFileName: sanitizedName };
}

// ─── Full File Validation ───────────────────────────────────────────

export function validateFile(
  file: File,
  options: {
    allowedTypes?: Set<string>;
    maxSize?: number;
  } = {},
): FileValidationResult {
  const { allowedTypes = ALLOWED_ALL_TYPES, maxSize = MAX_ALL_SIZE_BYTES } = options;

  const typeCheck = validateFileType(file, allowedTypes);
  if (!typeCheck.valid) return typeCheck;

  const sizeCheck = validateFileSize(file, maxSize);
  if (!sizeCheck.valid) return sizeCheck;

  return { valid: true, error: null, sanitizedFileName: sanitizeFileName(file.name) };
}

// ─── File List Validation ───────────────────────────────────────────

export interface FileListValidationResult {
  valid: boolean;
  errors: { fileName: string; error: string }[];
  sanitizedFileNames: string[];
}

export function validateFileList(
  files: File[],
  options: {
    allowedTypes?: Set<string>;
    maxSize?: number;
    maxFiles?: number;
  } = {},
): FileListValidationResult {
  const { allowedTypes = ALLOWED_ALL_TYPES, maxSize = MAX_ALL_SIZE_BYTES, maxFiles = 10 } = options;
  const errors: { fileName: string; error: string }[] = [];
  const sanitizedFileNames: string[] = [];

  if (files.length === 0) {
    return { valid: false, errors: [{ fileName: '', error: 'No files selected' }], sanitizedFileNames: [] };
  }

  if (files.length > maxFiles) {
    return {
      valid: false,
      errors: [{ fileName: '', error: `Maximum ${maxFiles} files allowed (selected ${files.length})` }],
      sanitizedFileNames: [],
    };
  }

  for (const file of files) {
    const result = validateFile(file, { allowedTypes, maxSize });
    sanitizedFileNames.push(result.sanitizedFileName);
    if (!result.valid) {
      errors.push({ fileName: file.name, error: result.error! });
    }
  }

  return { valid: errors.length === 0, errors, sanitizedFileNames };
}

/**
 * validation.ts
 * Input validation and sanitization utilities for the frontend.
 * Provides functions for validating emails, passwords, phone numbers,
 * URLs, and sanitizing user input against XSS and injection attacks.
 */

// ─── Email Validation ───────────────────────────────────────────────

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 254) return false; // RFC 5321 limit
  return EMAIL_REGEX.test(trimmed);
}

export function sanitizeEmail(email: string): string {
  return email.trim().toLowerCase().replace(/[<>"'()]/g, '');
}

// ─── Password Validation ────────────────────────────────────────────

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4; // 0=empty, 1=weak, 2=fair, 3=strong, 4=very strong
  label: 'empty' | 'weak' | 'fair' | 'strong' | 'very strong';
  errors: string[];
}

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

export function validatePassword(password: string): PasswordStrength {
  const errors: string[] = [];

  if (!password) {
    return { score: 0, label: 'empty', errors: ['Password is required'] };
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.push(`At least ${PASSWORD_MIN_LENGTH} characters (has ${password.length})`);
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    errors.push(`Must be less than ${PASSWORD_MAX_LENGTH} characters`);
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('One uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('One lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('One number');
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password)) {
    errors.push('One special character');
  }
  if (/[\s]/.test(password)) {
    errors.push('No spaces allowed');
  }

  const score = errors.length === 0 ? 4 : password.length >= PASSWORD_MIN_LENGTH ? 3 : 1;
  const labels: PasswordStrength['label'][] = ['empty', 'weak', 'fair', 'strong', 'very strong'];

  return { score: score as 0 | 1 | 2 | 3 | 4, label: labels[score], errors };
}

export function sanitizePassword(password: string): string {
  // Only strip whitespace characters, preserve most special chars
  return password.replace(/[\s]/g, '');
}

// ─── Phone Number Validation ────────────────────────────────────────

export function isValidPhone(phone: string): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^+\d\s\-()]/g, '').trim();
}

// ─── URL Validation ─────────────────────────────────────────────────

export function isValidUrl(url: string, allowLocalhost = true): boolean {
  try {
    const parsed = new URL(url);
    if (!allowLocalhost && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return false;
    }
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// ─── XSS / Injection Sanitization ───────────────────────────────────

/**
 * Strip HTML tags and potentially dangerous characters from user input.
 * Use this for any user-provided text that will be displayed in the UI.
 */
export function sanitizeText(input: string): string {
  if (!input) return '';
  return input
    .replace(/<[^>]*>/g, '')           // Strip HTML tags
    .replace(/[<>]/g, '')              // Remove remaining angle brackets
    .replace(/javascript:/gi, '')      // Remove javascript: protocol
    .replace(/on\w+=/gi, '')           // Remove event handlers (onclick=, etc.)
    .replace(/['"]/g, '')              // Remove quotes
    .replace(/\\/g, '')                // Remove backslashes
    .replace(/`/g, '')                 // Remove backticks
    .replace(/\$/g, '')                // Remove $ (template literal injection)
    .trim();
}

/**
 * Sanitize for use in HTML attributes (safe for class, id, data attributes).
 */
export function sanitizeAttribute(value: string): string {
  return value.replace(/[<>"'&]/g, '').trim();
}

/**
 * Sanitize for use in CSS values.
 */
export function sanitizeCss(value: string): string {
  return value.replace(/[^a-zA-Z0-9\s\-_.#%]/g, '').trim();
}

// ─── Number Validation ──────────────────────────────────────────────

export function isValidNumber(value: string, min?: number, max?: number): boolean {
  const num = Number(value);
  if (isNaN(num)) return false;
  if (min !== undefined && num < min) return false;
  if (max !== undefined && num > max) return false;
  return true;
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// ─── Name Validation ────────────────────────────────────────────────

export function isValidName(name: string): boolean {
  if (!name || name.length > 100) return false;
  return /^[a-zA-Z\s\-'.\u00C0-\u024F]+$/.test(name.trim());
}

// ─── Form Helpers ───────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string[]>;
}

export function validateRequired(value: string, fieldName: string): string | null {
  if (!value || !value.trim()) {
    return `${fieldName} is required`;
  }
  return null;
}

export function validateMinLength(value: string, min: number, fieldName: string): string | null {
  if (value.length < min) {
    return `${fieldName} must be at least ${min} characters`;
  }
  return null;
}

export function validateMaxLength(value: string, max: number, fieldName: string): string | null {
  if (value.length > max) {
    return `${fieldName} must be no more than ${max} characters`;
  }
  return null;
}

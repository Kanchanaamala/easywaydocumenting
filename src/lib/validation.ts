import { getPhoneRuleForIso } from '../data/locations';

/**
 * Shared client-side validation helpers used across Submit, Contact, Feedback, and Admin forms.
 */

export const isValidEmail = (value: string): boolean => {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
};

export const extractDigits = (value: string): string => value.replace(/[^0-9]/g, '');

export const isDigitsOnly = (value: string): boolean => /^\d+$/.test(value);

export const validateMobileByCountryIso = (
  digitsInput: string,
  phoneCountryIso: string
): string | null => {
  const cleaned = digitsInput.trim();
  if (!cleaned) {
    return 'Please enter your mobile / WhatsApp number.';
  }
  if (!isDigitsOnly(cleaned)) {
    return 'Only numeric digits (0–9) are allowed. Do not enter letters, spaces, or special characters.';
  }

  const upperIso = phoneCountryIso.toUpperCase();
  const rule = getPhoneRuleForIso(upperIso);

  if (upperIso === 'IN') {
    if (cleaned.length !== 10) {
      return 'Indian mobile numbers must be exactly 10 digits.';
    }
    if (rule.pattern && !rule.pattern.test(cleaned)) {
      return 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
    }
    return null;
  }

  if (cleaned.length < rule.minDigits || cleaned.length > rule.maxDigits) {
    return `Enter ${rule.label} for the selected country code.`;
  }

  return null;
};

export const isValidPhone = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/[a-zA-Z]/.test(trimmed)) return false;
  const digits = extractDigits(trimmed);
  return digits.length >= 10 && digits.length <= 15;
};

export const isValidName = (value: string): boolean => {
  const trimmed = value.trim();
  return trimmed.length >= 2 && /[a-zA-Z]/.test(trimmed);
};

export const isValidHttpUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
};

export const getTodayIsoDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isTodayOrFutureDate = (dateStr: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr >= getTodayIsoDate();
};

export const hasAllowedFileExtension = (fileName: string, allowedExtensions: string[]): boolean => {
  if (allowedExtensions.length === 0) return true;
  const lower = fileName.toLowerCase();
  return allowedExtensions.some((ext) => lower.endsWith(ext.toLowerCase()));
};

export const validateAdminPasswordStrength = (password: string): string | null => {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character (e.g. @, #, $, !).';
  }
  return null;
};

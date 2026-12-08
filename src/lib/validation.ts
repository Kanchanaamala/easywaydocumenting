/**
 * Shared client-side validation helpers used across Submit, Contact, and Feedback forms.
 */

export const isValidEmail = (value: string): boolean => {
  const trimmed = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
};

export const extractDigits = (value: string): string => value.replace(/[^0-9]/g, '');

export const isValidPhone = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Reject alphabetic characters while permitting +, spaces, dashes, parentheses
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

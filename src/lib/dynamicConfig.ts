import { ALL_SERVICES, type ServiceItem } from '../data/servicesData';

export const DEFAULT_FORMATTING_STYLES: string[] = [
  'IEEE',
  'Springer',
  'Elsevier',
  'APA',
  'MLA',
  'Harvard',
  'University-Specific Template',
  'Other',
  'Not Applicable',
];

export const DEFAULT_OUTPUT_FORMATS: string[] = [
  'PDF & DOCX',
  'PDF Only',
  'DOCX Only',
  'PPTX',
  'PNG / JPG',
  'Figma Link',
  'Other',
];

export const DEFAULT_CUSTOMER_TYPES: string[] = [
  'Student',
  'Research Scholar',
  'Faculty',
  'Institution',
  'Business',
  'Individual',
];

export const DEFAULT_REFERRAL_SOURCES: string[] = [
  'College',
  'WhatsApp',
  'Instagram',
  'Telegram',
  'Friends / Referral',
  'Other',
];

const STORAGE_KEYS = {
  SERVICES: 'ewd_dynamic_services_v1',
  FORMATTING_STYLES: 'ewd_dynamic_formatting_styles_v1',
  OUTPUT_FORMATS: 'ewd_dynamic_output_formats_v1',
  CUSTOMER_TYPES: 'ewd_dynamic_customer_types_v1',
  REFERRAL_SOURCES: 'ewd_dynamic_referral_sources_v1',
};

// --- DYNAMIC SERVICES MANAGEMENT ---

export const getDynamicServices = (): ServiceItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SERVICES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(ALL_SERVICES));
      return ALL_SERVICES;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read dynamic services', e);
    return ALL_SERVICES;
  }
};

export const saveDynamicServices = (services: ServiceItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
  } catch (e) {
    console.error('Failed to save dynamic services', e);
  }
};

export const addDynamicService = (service: ServiceItem): boolean => {
  try {
    const current = getDynamicServices();
    const updated = [service, ...current];
    saveDynamicServices(updated);
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
};

export const deleteDynamicService = (serviceId: string): boolean => {
  try {
    const current = getDynamicServices();
    const updated = current.filter((s) => s.id !== serviceId);
    saveDynamicServices(updated);
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
};

// --- DYNAMIC FORMATTING STYLES ---

export const getDynamicFormattingStyles = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FORMATTING_STYLES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.FORMATTING_STYLES, JSON.stringify(DEFAULT_FORMATTING_STYLES));
      return DEFAULT_FORMATTING_STYLES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_FORMATTING_STYLES;
  }
};

export const addDynamicFormattingStyle = (style: string): boolean => {
  const trimmed = style.trim();
  if (!trimmed) return false;
  const list = getDynamicFormattingStyles();
  if (list.includes(trimmed)) return false;
  const updated = [...list, trimmed];
  localStorage.setItem(STORAGE_KEYS.FORMATTING_STYLES, JSON.stringify(updated));
  return true;
};

export const deleteDynamicFormattingStyle = (style: string): boolean => {
  const list = getDynamicFormattingStyles();
  const updated = list.filter((s) => s !== style);
  localStorage.setItem(STORAGE_KEYS.FORMATTING_STYLES, JSON.stringify(updated));
  return true;
};

// --- DYNAMIC OUTPUT FORMATS ---

export const getDynamicOutputFormats = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.OUTPUT_FORMATS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.OUTPUT_FORMATS, JSON.stringify(DEFAULT_OUTPUT_FORMATS));
      return DEFAULT_OUTPUT_FORMATS;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_OUTPUT_FORMATS;
  }
};

export const addDynamicOutputFormat = (format: string): boolean => {
  const trimmed = format.trim();
  if (!trimmed) return false;
  const list = getDynamicOutputFormats();
  if (list.includes(trimmed)) return false;
  const updated = [...list, trimmed];
  localStorage.setItem(STORAGE_KEYS.OUTPUT_FORMATS, JSON.stringify(updated));
  return true;
};

export const deleteDynamicOutputFormat = (format: string): boolean => {
  const list = getDynamicOutputFormats();
  const updated = list.filter((f) => f !== format);
  localStorage.setItem(STORAGE_KEYS.OUTPUT_FORMATS, JSON.stringify(updated));
  return true;
};

// --- DYNAMIC CUSTOMER TYPES ---

export const getDynamicCustomerTypes = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMER_TYPES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_TYPES, JSON.stringify(DEFAULT_CUSTOMER_TYPES));
      return DEFAULT_CUSTOMER_TYPES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_CUSTOMER_TYPES;
  }
};

export const addDynamicCustomerType = (type: string): boolean => {
  const trimmed = type.trim();
  if (!trimmed) return false;
  const list = getDynamicCustomerTypes();
  if (list.includes(trimmed)) return false;
  const updated = [...list, trimmed];
  localStorage.setItem(STORAGE_KEYS.CUSTOMER_TYPES, JSON.stringify(updated));
  return true;
};

export const deleteDynamicCustomerType = (type: string): boolean => {
  const list = getDynamicCustomerTypes();
  const updated = list.filter((t) => t !== type);
  localStorage.setItem(STORAGE_KEYS.CUSTOMER_TYPES, JSON.stringify(updated));
  return true;
};

// --- DYNAMIC REFERRAL SOURCES ---

export const getDynamicReferralSources = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REFERRAL_SOURCES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.REFERRAL_SOURCES, JSON.stringify(DEFAULT_REFERRAL_SOURCES));
      return DEFAULT_REFERRAL_SOURCES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_REFERRAL_SOURCES;
  }
};

export const addDynamicReferralSource = (source: string): boolean => {
  const trimmed = source.trim();
  if (!trimmed) return false;
  const list = getDynamicReferralSources();
  if (list.includes(trimmed)) return false;
  const updated = [...list, trimmed];
  localStorage.setItem(STORAGE_KEYS.REFERRAL_SOURCES, JSON.stringify(updated));
  return true;
};

export const deleteDynamicReferralSource = (source: string): boolean => {
  const list = getDynamicReferralSources();
  const updated = list.filter((s) => s !== source);
  localStorage.setItem(STORAGE_KEYS.REFERRAL_SOURCES, JSON.stringify(updated));
  return true;
};

// --- RESET TO DEFAULTS ---

export const resetDynamicConfigToDefaults = () => {
  localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(ALL_SERVICES));
  localStorage.setItem(STORAGE_KEYS.FORMATTING_STYLES, JSON.stringify(DEFAULT_FORMATTING_STYLES));
  localStorage.setItem(STORAGE_KEYS.OUTPUT_FORMATS, JSON.stringify(DEFAULT_OUTPUT_FORMATS));
  localStorage.setItem(STORAGE_KEYS.CUSTOMER_TYPES, JSON.stringify(DEFAULT_CUSTOMER_TYPES));
  localStorage.setItem(STORAGE_KEYS.REFERRAL_SOURCES, JSON.stringify(DEFAULT_REFERRAL_SOURCES));
};

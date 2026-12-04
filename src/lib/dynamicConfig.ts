import { ALL_SERVICES, type ServiceItem } from '../data/servicesData';
import { supabase, isSupabaseConfigured } from './supabaseClient';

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

const CONFIG_KEYS = {
  SERVICES: 'services',
  FORMATTING_STYLES: 'formatting_styles',
  OUTPUT_FORMATS: 'output_formats',
  CUSTOMER_TYPES: 'customer_types',
  REFERRAL_SOURCES: 'referral_sources',
} as const;

export interface DynamicConfigBundle {
  services: ServiceItem[];
  formattingStyles: string[];
  outputFormats: string[];
  customerTypes: string[];
  referralSources: string[];
}

export const getDefaultConfigBundle = (): DynamicConfigBundle => ({
  services: ALL_SERVICES,
  formattingStyles: DEFAULT_FORMATTING_STYLES,
  outputFormats: DEFAULT_OUTPUT_FORMATS,
  customerTypes: DEFAULT_CUSTOMER_TYPES,
  referralSources: DEFAULT_REFERRAL_SOURCES,
});

/**
 * Fetch all dynamic services & dropdown options from Supabase `dynamic_config` table
 */
export const fetchDynamicConfig = async (): Promise<DynamicConfigBundle> => {
  const defaults = getDefaultConfigBundle();
  if (!isSupabaseConfigured) return defaults;

  try {
    const { data, error } = await supabase.from('dynamic_config').select('key, value');
    if (error || !data) {
      return defaults;
    }

    const map = new Map<string, any>();
    data.forEach((row) => {
      map.set(row.key, row.value);
    });

    return {
      services: Array.isArray(map.get(CONFIG_KEYS.SERVICES))
        ? map.get(CONFIG_KEYS.SERVICES)
        : defaults.services,
      formattingStyles: Array.isArray(map.get(CONFIG_KEYS.FORMATTING_STYLES))
        ? map.get(CONFIG_KEYS.FORMATTING_STYLES)
        : defaults.formattingStyles,
      outputFormats: Array.isArray(map.get(CONFIG_KEYS.OUTPUT_FORMATS))
        ? map.get(CONFIG_KEYS.OUTPUT_FORMATS)
        : defaults.outputFormats,
      customerTypes: Array.isArray(map.get(CONFIG_KEYS.CUSTOMER_TYPES))
        ? map.get(CONFIG_KEYS.CUSTOMER_TYPES)
        : defaults.customerTypes,
      referralSources: Array.isArray(map.get(CONFIG_KEYS.REFERRAL_SOURCES))
        ? map.get(CONFIG_KEYS.REFERRAL_SOURCES)
        : defaults.referralSources,
    };
  } catch (err) {
    console.warn('Could not fetch dynamic config, using defaults:', err);
    return defaults;
  }
};

const upsertConfigKey = async (key: string, value: any): Promise<boolean> => {
  if (!isSupabaseConfigured) return false;
  const { error } = await supabase.from('dynamic_config').upsert(
    {
      key,
      value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' }
  );
  if (error) {
    console.error(`Failed to save dynamic config key "${key}":`, error);
    return false;
  }
  return true;
};

// --- SERVICES ---

export const addDynamicService = async (
  currentServices: ServiceItem[],
  service: ServiceItem
): Promise<{ success: boolean; updated: ServiceItem[] }> => {
  const updated = [service, ...currentServices];
  const ok = await upsertConfigKey(CONFIG_KEYS.SERVICES, updated);
  return { success: ok, updated: ok ? updated : currentServices };
};

export const deleteDynamicService = async (
  currentServices: ServiceItem[],
  serviceId: string
): Promise<{ success: boolean; updated: ServiceItem[] }> => {
  const updated = currentServices.filter((s) => s.id !== serviceId);
  const ok = await upsertConfigKey(CONFIG_KEYS.SERVICES, updated);
  return { success: ok, updated: ok ? updated : currentServices };
};

// --- GENERIC STRING DROPDOWN HELPERS ---

const addConfigOption = async (
  key: string,
  currentList: string[],
  rawValue: string
): Promise<{ success: boolean; updated: string[] }> => {
  const trimmed = rawValue.trim();
  if (!trimmed || currentList.includes(trimmed)) {
    return { success: false, updated: currentList };
  }
  const updated = [...currentList, trimmed];
  const ok = await upsertConfigKey(key, updated);
  return { success: ok, updated: ok ? updated : currentList };
};

const deleteConfigOption = async (
  key: string,
  currentList: string[],
  targetValue: string
): Promise<{ success: boolean; updated: string[] }> => {
  const updated = currentList.filter((item) => item !== targetValue);
  const ok = await upsertConfigKey(key, updated);
  return { success: ok, updated: ok ? updated : currentList };
};

export const addDynamicFormattingStyle = (list: string[], style: string) =>
  addConfigOption(CONFIG_KEYS.FORMATTING_STYLES, list, style);

export const deleteDynamicFormattingStyle = (list: string[], style: string) =>
  deleteConfigOption(CONFIG_KEYS.FORMATTING_STYLES, list, style);

export const addDynamicOutputFormat = (list: string[], format: string) =>
  addConfigOption(CONFIG_KEYS.OUTPUT_FORMATS, list, format);

export const deleteDynamicOutputFormat = (list: string[], format: string) =>
  deleteConfigOption(CONFIG_KEYS.OUTPUT_FORMATS, list, format);

export const addDynamicCustomerType = (list: string[], type: string) =>
  addConfigOption(CONFIG_KEYS.CUSTOMER_TYPES, list, type);

export const deleteDynamicCustomerType = (list: string[], type: string) =>
  deleteConfigOption(CONFIG_KEYS.CUSTOMER_TYPES, list, type);

export const addDynamicReferralSource = (list: string[], source: string) =>
  addConfigOption(CONFIG_KEYS.REFERRAL_SOURCES, list, source);

export const deleteDynamicReferralSource = (list: string[], source: string) =>
  deleteConfigOption(CONFIG_KEYS.REFERRAL_SOURCES, list, source);

// --- RESET TO FACTORY DEFAULTS ---

export const resetDynamicConfigToDefaults = async (): Promise<boolean> => {
  const defaults = getDefaultConfigBundle();
  const results = await Promise.all([
    upsertConfigKey(CONFIG_KEYS.SERVICES, defaults.services),
    upsertConfigKey(CONFIG_KEYS.FORMATTING_STYLES, defaults.formattingStyles),
    upsertConfigKey(CONFIG_KEYS.OUTPUT_FORMATS, defaults.outputFormats),
    upsertConfigKey(CONFIG_KEYS.CUSTOMER_TYPES, defaults.customerTypes),
    upsertConfigKey(CONFIG_KEYS.REFERRAL_SOURCES, defaults.referralSources),
  ]);
  return results.every(Boolean);
};

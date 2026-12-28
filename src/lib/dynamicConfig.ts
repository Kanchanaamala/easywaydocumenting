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
  'Faculty',
  'Research Scholar',
  'Other',
];

export const DEFAULT_REFERRAL_SOURCES: string[] = [
  'Instagram',
  'Facebook',
  'WhatsApp',
  'WhatsApp Channel',
  'Telegram',
  'Google Search',
  'Website',
  'LinkedIn',
  'Friend / Referral',
  'College / Campus',
  'Other',
];

const CONFIG_KEYS = {
  SERVICES: 'services',
  FORMATTING_STYLES: 'formatting_styles',
  OUTPUT_FORMATS: 'output_formats',
  CUSTOMER_TYPES: 'customer_types',
  REFERRAL_SOURCES: 'referral_sources',
  NOTIFICATION_SETTINGS: 'notification_settings',
  ANALYTICS_SETTINGS: 'analytics_settings',
} as const;

export interface AnalyticsSettingsConfig {
  trackingEnabled: boolean;
  requireExplicitConsent: boolean;
  retentionDays: number;
  excludeTestTrafficByDefault: boolean;
}

export const getDefaultAnalyticsSettings = (): AnalyticsSettingsConfig => ({
  trackingEnabled: true,
  requireExplicitConsent: false,
  retentionDays: 180,
  excludeTestTrafficByDefault: true,
});

export interface NotificationSettings {
  email: string;
  whatsappNumber: string;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  email: 'easywaydocumenting@gmail.com',
  whatsappNumber: '919884215538',
};

export interface DynamicConfigBundle {
  services: ServiceItem[];
  formattingStyles: string[];
  outputFormats: string[];
  customerTypes: string[];
  referralSources: string[];
  notificationSettings: NotificationSettings;
  analyticsSettings: AnalyticsSettingsConfig;
}

export interface ConfigMutationResult<T> {
  success: boolean;
  data: T;
  error?: string;
}

export const getDefaultConfigBundle = (): DynamicConfigBundle => ({
  services: ALL_SERVICES,
  formattingStyles: DEFAULT_FORMATTING_STYLES,
  outputFormats: DEFAULT_OUTPUT_FORMATS,
  customerTypes: DEFAULT_CUSTOMER_TYPES,
  referralSources: DEFAULT_REFERRAL_SOURCES,
  notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
  analyticsSettings: getDefaultAnalyticsSettings(),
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

    const allowedCategoryNames = new Set([
      'Academic Documentation Formatting',
      'Full-Stack Development',
      'Graphic Design',
      'UI/UX & Digital Product Design',
    ]);

    const rawServices = map.get(CONFIG_KEYS.SERVICES);
    let resolvedServices: ServiceItem[] = defaults.services;
    if (Array.isArray(rawServices) && rawServices.length > 0) {
      const hasLegacyOrMismatched = rawServices.some(
        (s: ServiceItem) => !s?.category || !allowedCategoryNames.has(s.category)
      );
      if (!hasLegacyOrMismatched) {
        resolvedServices = rawServices;
      }
    }

    return {
      services: resolvedServices,
      formattingStyles: Array.isArray(map.get(CONFIG_KEYS.FORMATTING_STYLES))
        ? map.get(CONFIG_KEYS.FORMATTING_STYLES)
        : defaults.formattingStyles,
      outputFormats: Array.isArray(map.get(CONFIG_KEYS.OUTPUT_FORMATS))
        ? map.get(CONFIG_KEYS.OUTPUT_FORMATS)
        : defaults.outputFormats,
      customerTypes: DEFAULT_CUSTOMER_TYPES,
      referralSources: Array.isArray(map.get(CONFIG_KEYS.REFERRAL_SOURCES))
        ? Array.from(
            new Set([...DEFAULT_REFERRAL_SOURCES, ...map.get(CONFIG_KEYS.REFERRAL_SOURCES)])
          )
        : defaults.referralSources,
      notificationSettings: map.get(CONFIG_KEYS.NOTIFICATION_SETTINGS)
        ? {
            email:
              map.get(CONFIG_KEYS.NOTIFICATION_SETTINGS)?.email ||
              defaults.notificationSettings.email,
            whatsappNumber:
              map.get(CONFIG_KEYS.NOTIFICATION_SETTINGS)?.whatsappNumber ||
              defaults.notificationSettings.whatsappNumber,
          }
        : defaults.notificationSettings,
      analyticsSettings: map.get(CONFIG_KEYS.ANALYTICS_SETTINGS)
        ? {
            trackingEnabled:
              map.get(CONFIG_KEYS.ANALYTICS_SETTINGS)?.trackingEnabled !== false,
            requireExplicitConsent: Boolean(
              map.get(CONFIG_KEYS.ANALYTICS_SETTINGS)?.requireExplicitConsent
            ),
            retentionDays:
              Number(map.get(CONFIG_KEYS.ANALYTICS_SETTINGS)?.retentionDays) || 180,
            excludeTestTrafficByDefault:
              map.get(CONFIG_KEYS.ANALYTICS_SETTINGS)?.excludeTestTrafficByDefault !== false,
          }
        : defaults.analyticsSettings,
    };
  } catch (err) {
    console.warn('Could not fetch dynamic config, using defaults:', err);
    return defaults;
  }
};

export const saveAnalyticsSettings = async (
  settings: AnalyticsSettingsConfig
): Promise<ConfigMutationResult<AnalyticsSettingsConfig>> => {
  const { ok, error } = await upsertConfigKey(CONFIG_KEYS.ANALYTICS_SETTINGS, settings);
  return { success: ok, data: settings, error };
};

/**
 * Subscribe to live dynamic_config updates via Supabase Realtime and window focus
 */
export const subscribeDynamicConfig = (onUpdate: (cfg: DynamicConfigBundle) => void): (() => void) => {
  let active = true;
  const refresh = () => {
    fetchDynamicConfig().then((cfg) => {
      if (active) onUpdate(cfg);
    });
  };

  refresh();

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refresh);
  }

  let channel: ReturnType<typeof supabase.channel> | null = null;
  if (isSupabaseConfigured) {
    channel = supabase
      .channel(`dynamic-config-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'dynamic_config' },
        () => {
          refresh();
        }
      )
      .subscribe();
  }

  return () => {
    active = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('focus', refresh);
    }
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
};

const upsertConfigKey = async (key: string, value: any): Promise<{ ok: boolean; error?: string }> => {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Supabase environment variables are not configured.' };
  }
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
    return {
      ok: false,
      error: `${error.message} (Make sure supabase_setup.sql was run in Supabase SQL Editor and you are signed in as Admin.)`,
    };
  }
  return { ok: true };
};

// --- SERVICES ---

export const addDynamicService = async (
  currentServices: ServiceItem[],
  service: ServiceItem
): Promise<ConfigMutationResult<ServiceItem[]>> => {
  const updated = [service, ...currentServices];
  const { ok, error } = await upsertConfigKey(CONFIG_KEYS.SERVICES, updated);
  return { success: ok, data: ok ? updated : currentServices, error };
};

export const updateDynamicService = async (
  currentServices: ServiceItem[],
  updatedService: ServiceItem
): Promise<ConfigMutationResult<ServiceItem[]>> => {
  const updated = currentServices.map((s) => (s.id === updatedService.id ? updatedService : s));
  const { ok, error } = await upsertConfigKey(CONFIG_KEYS.SERVICES, updated);
  return { success: ok, data: ok ? updated : currentServices, error };
};

export const deleteDynamicService = async (
  currentServices: ServiceItem[],
  serviceId: string
): Promise<ConfigMutationResult<ServiceItem[]>> => {
  const updated = currentServices.filter((s) => s.id !== serviceId);
  const { ok, error } = await upsertConfigKey(CONFIG_KEYS.SERVICES, updated);
  return { success: ok, data: ok ? updated : currentServices, error };
};

// --- GENERIC STRING DROPDOWN HELPERS ---

const addConfigOption = async (
  key: string,
  currentList: string[],
  rawValue: string
): Promise<ConfigMutationResult<string[]>> => {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { success: false, data: currentList, error: 'Please enter a non-empty value.' };
  }
  if (currentList.includes(trimmed)) {
    return { success: false, data: currentList, error: `"${trimmed}" already exists.` };
  }
  const updated = [...currentList, trimmed];
  const { ok, error } = await upsertConfigKey(key, updated);
  return { success: ok, data: ok ? updated : currentList, error };
};

const deleteConfigOption = async (
  key: string,
  currentList: string[],
  targetValue: string
): Promise<ConfigMutationResult<string[]>> => {
  const updated = currentList.filter((item) => item !== targetValue);
  const { ok, error } = await upsertConfigKey(key, updated);
  return { success: ok, data: ok ? updated : currentList, error };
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

export const saveNotificationSettings = async (
  settings: NotificationSettings
): Promise<ConfigMutationResult<NotificationSettings>> => {
  const cleaned: NotificationSettings = {
    email: settings.email.trim() || DEFAULT_NOTIFICATION_SETTINGS.email,
    whatsappNumber: settings.whatsappNumber.replace(/[^0-9]/g, '') || DEFAULT_NOTIFICATION_SETTINGS.whatsappNumber,
  };
  const { ok, error } = await upsertConfigKey(CONFIG_KEYS.NOTIFICATION_SETTINGS, cleaned);
  return { success: ok, data: cleaned, error };
};

// --- RESET TO FACTORY DEFAULTS ---

export const resetDynamicConfigToDefaults = async (): Promise<{ ok: boolean; error?: string }> => {
  const defaults = getDefaultConfigBundle();
  const results = await Promise.all([
    upsertConfigKey(CONFIG_KEYS.SERVICES, defaults.services),
    upsertConfigKey(CONFIG_KEYS.FORMATTING_STYLES, defaults.formattingStyles),
    upsertConfigKey(CONFIG_KEYS.OUTPUT_FORMATS, defaults.outputFormats),
    upsertConfigKey(CONFIG_KEYS.CUSTOMER_TYPES, defaults.customerTypes),
    upsertConfigKey(CONFIG_KEYS.REFERRAL_SOURCES, defaults.referralSources),
    upsertConfigKey(CONFIG_KEYS.NOTIFICATION_SETTINGS, defaults.notificationSettings),
  ]);
  const failed = results.find((r) => !r.ok);
  return failed ? { ok: false, error: failed.error } : { ok: true };
};

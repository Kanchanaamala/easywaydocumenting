import rawWorldData from './worldLocations.json';

export interface WorldCountry {
  iso: string;
  name: string;
  code: string;
  flag: string;
}

interface RawWorldData {
  countries: WorldCountry[];
  statesByCountry: Record<string, string[]>;
}

const worldData = rawWorldData as RawWorldData;

export const WORLD_COUNTRIES: WorldCountry[] = worldData.countries;

export const getStatesForCountry = (countryNameOrIso: string): string[] => {
  const needle = countryNameOrIso.trim().toLowerCase();
  const match = WORLD_COUNTRIES.find(
    (c) => c.name.toLowerCase() === needle || c.iso.toLowerCase() === needle
  );
  if (!match) return [];
  return worldData.statesByCountry[match.iso] || [];
};

export const findCountryByNameOrIso = (value: string): WorldCountry | undefined => {
  const needle = value.trim().toLowerCase();
  return WORLD_COUNTRIES.find(
    (c) => c.name.toLowerCase() === needle || c.iso.toLowerCase() === needle
  );
};

export const REFERRAL_SOURCE_OPTIONS: string[] = [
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

export interface PhoneRule {
  minDigits: number;
  maxDigits: number;
  example: string;
  pattern?: RegExp;
  label: string;
}

const PHONE_RULES_BY_ISO: Record<string, PhoneRule> = {
  IN: { minDigits: 10, maxDigits: 10, example: '9884215538', pattern: /^[6-9]\d{9}$/, label: '10 digits starting with 6–9' },
  US: { minDigits: 10, maxDigits: 10, example: '4155550199', label: '10 digits' },
  CA: { minDigits: 10, maxDigits: 10, example: '4165550199', label: '10 digits' },
  GB: { minDigits: 10, maxDigits: 10, example: '7700900123', label: '10 digits' },
  AE: { minDigits: 9, maxDigits: 9, example: '501234567', label: '9 digits' },
  SA: { minDigits: 9, maxDigits: 9, example: '501234567', label: '9 digits' },
  SG: { minDigits: 8, maxDigits: 8, example: '81234567', label: '8 digits' },
  MY: { minDigits: 9, maxDigits: 10, example: '123456789', label: '9–10 digits' },
  AU: { minDigits: 9, maxDigits: 9, example: '412345678', label: '9 digits' },
  DE: { minDigits: 10, maxDigits: 11, example: '15123456789', label: '10–11 digits' },
  FR: { minDigits: 9, maxDigits: 9, example: '612345678', label: '9 digits' },
  QA: { minDigits: 8, maxDigits: 8, example: '55123456', label: '8 digits' },
  KW: { minDigits: 8, maxDigits: 8, example: '50123456', label: '8 digits' },
  OM: { minDigits: 8, maxDigits: 8, example: '91234567', label: '8 digits' },
};

export const getPhoneRuleForIso = (isoCode: string): PhoneRule => {
  return (
    PHONE_RULES_BY_ISO[isoCode.toUpperCase()] || {
      minDigits: 7,
      maxDigits: 15,
      example: '123456789',
      label: '7–15 digits',
    }
  );
};

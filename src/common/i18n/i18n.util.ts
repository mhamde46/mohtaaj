import enTranslations from './locales/en.json';
import arTranslations from './locales/ar.json';

export type Locale = 'en' | 'ar';

const translations: Record<Locale, Record<string, string>> = {
  en: enTranslations,
  ar: arTranslations,
};

/**
 * Translate a key to the specified language
 * @param key - The translation key (English text)
 * @param locale - The target language ('en' or 'ar')
 * @param params - Optional parameters for interpolation (e.g., {{userName}})
 * @returns Translated string
 */
export const translate = (
  key: string,
  locale: Locale = 'en',
  params?: Record<string, string | number>
): string => {
  const translation = translations[locale]?.[key] || key;

  if (!params) {
    return translation;
  }

  // Replace {{param}} with actual values
  return Object.entries(params).reduce((text, [paramKey, paramValue]) => {
    return text.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(paramValue));
  }, translation);
};

/**
 * Shorthand for translate function
 */
export const t = translate;

/**
 * Get all available locales
 */
export const getAvailableLocales = (): Locale[] => {
  return Object.keys(translations) as Locale[];
};

/**
 * Check if a locale is supported
 */
export const isValidLocale = (locale: string): locale is Locale => {
  return locale === 'en' || locale === 'ar';
};

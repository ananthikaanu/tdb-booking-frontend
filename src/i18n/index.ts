import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import ml from './ml.json'

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ml', label: 'മലയാളം' },
] as const

export type Language = (typeof LANGUAGES)[number]['code']

export const LANGUAGE_STORAGE_KEY = 'tdb-language'

function syncHtmlLang(language: string) {
  document.documentElement.lang = language
}

i18n.on('languageChanged', () => syncHtmlLang(i18n.resolvedLanguage ?? 'en'))

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, ml: { translation: ml } },
    supportedLngs: ['en', 'ml'],
    fallbackLng: 'en',
    load: 'languageOnly',
    initAsync: false,
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
      convertDetectedLanguage: (language: string) => language.split('-')[0],
    },
  })

export default i18n

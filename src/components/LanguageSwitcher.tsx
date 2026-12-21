import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'
import { useLanguage } from '../i18n/useLanguage'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const current = useLanguage()

  return (
    <div role="group" aria-label={t('language.label')} className="flex gap-2">
      {LANGUAGES.map((language) => (
        <button
          key={language.code}
          type="button"
          lang={language.code}
          aria-pressed={current === language.code}
          onClick={() => i18n.changeLanguage(language.code)}
          className={`rounded border px-3 py-1 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 focus-visible:outline-none ${
            current === language.code ? 'border-blue-700 bg-blue-700 text-white' : 'border-gray-300'
          }`}
        >
          {language.label}
        </button>
      ))}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { LanguageContext } from './LanguageContext'
import translations from './translations'

function getSavedLanguage() {
  try {
    return localStorage.getItem('hallvoice-language') === 'bn'
      ? 'bn'
      : 'en'
  } catch {
    return 'en'
  }
}

function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getSavedLanguage)

  useEffect(() => {
    document.documentElement.lang = language

    try {
      localStorage.setItem('hallvoice-language', language)
    } catch {
      // Storage unavailable হলেও বর্তমান session-এ ভাষা বদলাবে।
    }
  }, [language])

  function changeLanguage(nextLanguage) {
    if (nextLanguage === 'en' || nextLanguage === 'bn') {
      setLanguage(nextLanguage)
    }
  }

  function t(key, values = {}) {
    const template =
      translations[language][key] ??
      translations.en[key] ??
      key

    return template.replace(/\{(\w+)\}/g, (match, name) =>
      Object.prototype.hasOwnProperty.call(values, name)
        ? String(values[name])
        : match
    )
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        locale: language === 'bn' ? 'bn-BD' : 'en-GB',
        changeLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export default LanguageProvider
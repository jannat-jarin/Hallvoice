import { useLanguage } from './LanguageContext'

function UrgencyBadge({ urgent }) {
  const { t } = useLanguage()
  if (!urgent) return null
  return <span className="urgency-badge">{t('urgent')}</span>
}

export default UrgencyBadge

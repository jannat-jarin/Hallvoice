import { useLanguage } from './LanguageContext'

const STATUSES = [
  'pending',
  'in_progress',
  'awaiting_confirmation',
  'closed',
]

function StatusBadge({ status }) {
  const { t } = useLanguage()
  const knownStatus = STATUSES.includes(status)
  return (
   <span
      className={`status-badge ${
        knownStatus ? `status-${status}` : ''
      }`}
    >
      {t(knownStatus ? status : 'unknownStatus')}
    </span>
  )
}

export default StatusBadge

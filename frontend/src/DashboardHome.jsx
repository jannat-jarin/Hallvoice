import { useEffect, useState } from 'react'
import {
  ClipboardList,
  Clock3,
  RefreshCw,
  CircleCheck,
  Plus,
  ArrowRight,
  Pause,
  Play,
  Volume2,
} from 'lucide-react'
import { useLanguage } from './LanguageContext'
import ComplaintTable from './ComplaintTable'
import StatusBadge from './StatusBadge'
import './DashboardHome.css'

const HERO_IMAGES = [
  '/assets/hall-courtyard.jpeg',
  '/assets/hall2.jpeg',
]

function DashboardHome({

  user,
  complaints,
  loading,
  loadError,
  onNewComplaint,
  onViewAll,
  onViewComplaint,
})
{
  const { t } = useLanguage()
  const [heroIndex, setHeroIndex] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  const [heroHovered, setHeroHovered] = useState(false)
  const [guidancePaused, setGuidancePaused] = useState(false)
  const [guidanceHovered, setGuidanceHovered] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateMotionPreference = () => setReducedMotion(media.matches)

    updateMotionPreference()
    media.addEventListener('change', updateMotionPreference)
    return () => media.removeEventListener('change', updateMotionPreference)
  }, [])

  const shouldPauseHero = heroPaused || heroHovered || reducedMotion
  const shouldPauseGuidance = guidancePaused || guidanceHovered || reducedMotion

  useEffect(() => {
    if (HERO_IMAGES.length < 2 || shouldPauseHero) return undefined

    const timer = window.setInterval(() => {
      setHeroIndex((previous) => (previous + 1) % HERO_IMAGES.length)
    }, 7000)

    return () => window.clearInterval(timer)
  }, [shouldPauseHero])

  const cards = [
    {
      label: "Total Complaints",
      count: complaints.length,
      caption: "All your submitted complaints",
      icon: ClipboardList,
      color: "teal",
    },
    {
      label: "Pending",
      count: complaints.filter(
        (complaint) => complaint.status === "pending"
      ).length,
      caption: "Waiting for review",
      icon: Clock3,
      color: "amber",
    },
    {
      label: "In Progress",
      count: complaints.filter(
        (complaint) => complaint.status === "in_progress"
      ).length,
      caption: "Being addressed",
      icon: RefreshCw,
      color: "blue",
    },
    {
      label: "Awaiting Confirmation",
      count: complaints.filter(
        (complaint) => complaint.status === "awaiting_confirmation"
      ).length,
      caption: "Needs your review",
      icon: CircleCheck,
      color: "teal",
    },
  ]

  const recentComplaints = complaints.slice(0, 5)
  const awaitingComplaints = complaints.filter(
    (complaint) => complaint.status === 'awaiting_confirmation'
  )
  const statusBreakdown = [
    'pending',
    'in_progress',
    'awaiting_confirmation',
    'closed',
  ].map((status) => ({
    status,
    count: complaints.filter((complaint) => complaint.status === status).length,
  }))
  const categoryBreakdown = Object.entries(
    complaints.reduce((counts, complaint) => {
      counts[complaint.category] = (counts[complaint.category] || 0) + 1
      return counts
    }, {})
  ).sort(([, first], [, second]) => second - first)
  const welcome = t('welcomeBack', {
    name: user.full_name || user.username,
  })

  return (
    <section className="dashboard-home">
      <div
        className="dashboard-photo-banner"
        onMouseEnter={() => setHeroHovered(true)}
        onMouseLeave={() => setHeroHovered(false)}
        onFocusCapture={() => setHeroHovered(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setHeroHovered(false)
          }
        }}
      >
        <img
          key={HERO_IMAGES[heroIndex]}
          className={reducedMotion ? '' : 'dashboard-hero-image'}
          src={HERO_IMAGES[heroIndex]}
          alt="GANATANTRA Hall courtyard"
        />
        <div className="dashboard-hero-overlay" />

        <div className="dashboard-hero-content">
          <p className="dashboard-eyebrow">{t('hallName')}</p>
          <h1>{welcome}</h1>
          <p>{t('dashboardDescription')}</p>
          <p className="dashboard-helpful-message">
            {awaitingComplaints.length > 0
              ? t('reviewMessage', { count: awaitingComplaints.length })
              : t('trackingMessage')}
          </p>
          <button
            type="button"
            className="dashboard-primary-button"
            onClick={onNewComplaint}
          >
            <Plus size={18} aria-hidden="true" />
            {t('newComplaint')}
          </button>
        </div>

        {HERO_IMAGES.length > 1 && (
          <div className="dashboard-hero-controls" aria-label={t('heroControls')}>
            <button
              type="button"
              className="dashboard-hero-pause"
              aria-label={shouldPauseHero ? t('playCarousel') : t('pauseCarousel')}
              aria-pressed={shouldPauseHero}
              onClick={() => setHeroPaused((previous) => !previous)}
            >
              {shouldPauseHero ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            </button>
          </div>
        )}
      </div>

      <div
        className={`dashboard-guidance${shouldPauseGuidance ? ' is-paused' : ''}`}
        onMouseEnter={() => setGuidanceHovered(true)}
        onMouseLeave={() => setGuidanceHovered(false)}
        onFocusCapture={() => setGuidanceHovered(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setGuidanceHovered(false)
          }
        }}
      >
        <Volume2 size={18} aria-hidden="true" />
        <div className="dashboard-guidance-window">
          <p>{t('guidanceMessage')}</p>
        </div>
        <button
          type="button"
          aria-label={shouldPauseGuidance ? t('playGuidance') : t('pauseGuidance')}
          aria-pressed={shouldPauseGuidance}
          onClick={() => setGuidancePaused((previous) => !previous)}
        >
          {shouldPauseGuidance ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      </div>

      <div className="dashboard-content">
      <section
        className="dashboard-stats"
        aria-label="Complaint summary"
      >
        {cards.map((card) => {
          const Icon = card.icon

          return (
            <article className="dashboard-stat-card" key={card.label}>
              <div className="dashboard-stat-heading">
                <h2>{card.label}</h2>

                <span className={`dashboard-stat-icon icon-${card.color}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
              </div>

              <p className="dashboard-stat-number">
                {loading || loadError ? "—" : card.count}
              </p>

              <p className="dashboard-stat-caption">{card.caption}</p>
            </article>
          )
        })}
      </section>

      <div className="dashboard-overview-grid">
      {!loading && !loadError && (
        <section className="dashboard-status-chart" aria-label={t('complaintOverview')}>
          <div className="dashboard-status-chart-heading">
            <h2>{t('complaintOverview')}</h2>
            <p>{t('statusDistribution')}</p>
          </div>

          <div className="dashboard-status-bars">
            {statusBreakdown.map((item) => (
              <div className="dashboard-status-row" key={item.status}>
                <span className="dashboard-status-label">{t(item.status)}</span>
                <div className="dashboard-status-track" aria-hidden="true">
                  <span
                    className={`dashboard-status-fill status-${item.status}`}
                    style={{ width: `${(item.count / complaints.length) * 100}%` }}
                  />
                </div>
                <strong className="dashboard-status-count">{item.count}</strong>
              </div>
            ))}
          </div>
          <section className="dashboard-category-chart" aria-label="Complaints by category">
            <div className="dashboard-status-chart-heading">
              <h2>Complaints by category</h2>
              <p>All your submitted complaints.</p>
            </div>
            {categoryBreakdown.length === 0 ? (
              <p className="dashboard-table-message">No complaint categories yet.</p>
            ) : (
              <div className="dashboard-status-bars">
                {categoryBreakdown.map(([category, count]) => (
                  <div className="dashboard-status-row" key={category}>
                    <span className="dashboard-status-label">{category}</span>
                    <div className="dashboard-status-track" aria-hidden="true">
                      <span className="dashboard-status-fill category-fill" style={{ width: `${(count / complaints.length) * 100}%` }} />
                    </div>
                    <strong className="dashboard-status-count">{count}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>
        </section>
      )}

      {!loading && !loadError && awaitingComplaints.length > 0 && (
        <section className="awaiting-confirmation">
          <div className="recent-complaints-heading">
            <div>
              <h2>{t('awaitingYourConfirmation')}</h2>
              <p>{t('reviewDescription')}</p>
            </div>
          </div>

          <div className="awaiting-review-list">
            {awaitingComplaints.map((complaint) => (
              <article className="awaiting-review-card" key={complaint.id}>
                <div className="awaiting-review-details">
                  <p className="awaiting-review-id">{t('complaintId')} HV-{complaint.id}</p>
                  <h3>{complaint.title}</h3>
                  <p className="awaiting-review-location">
                    {t('location')}: {complaint.location}
                  </p>
                  <StatusBadge status={complaint.status} />
                </div>

                <button
                  type="button"
                  className="review-resolution-button"
                  onClick={() => onViewComplaint(complaint)}
                >
                  {t('reviewResolution')}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
      </div>

      <section className="recent-complaints">
        <div className="recent-complaints-heading">
          <div>
            <h2>{t('recentComplaints')}</h2>
            <p>{t('recentDescription')}</p>
          </div>

          <button
            type="button"
            className="dashboard-text-button"
            onClick={onViewAll}
          >
            {t('viewAll')}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>

        {loading && (
          <p className="dashboard-table-message" role="status">
            Loading your complaints...
          </p>
        )}

        {loadError && (
          <p className="dashboard-table-message" role="alert">
            {loadError}
          </p>
        )}

        {!loading && !loadError && (
          <ComplaintTable
  complaints={recentComplaints}
  onView={onViewComplaint}
/>
        )}
      </section>
      </div>
    </section>
  )
}

export default DashboardHome

import {
  ClipboardList,
  Clock3,
  RefreshCw,
  CircleCheck,
  Plus,
  ArrowRight,
} from 'lucide-react'
import { useLanguage } from './LanguageContext'
import ComplaintTable from './ComplaintTable'
import './DashboardHome.css'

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
      color: "green",
    },
  ]

  const recentComplaints = complaints.slice(0, 5)
  const awaitingComplaints = complaints.filter(
    (complaint) => complaint.status === 'awaiting_confirmation'
  )

  return (
    <section className="dashboard-home">
      <div className="dashboard-welcome">
        <div>
          <p className="dashboard-eyebrow">{t('studentDashboard')}</p>
          <h1>
  {t('welcomeBack', {
    name: user.full_name || user.username,
  })}
</h1>
          <p>{t('dashboardDescription')}</p>
        </div>

        <button
          type="button"
          className="dashboard-primary-button"
          onClick={onNewComplaint}
        >
          <Plus size={18} aria-hidden="true" />
          New Complaint
        </button>
      </div>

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

      {!loading && !loadError && awaitingComplaints.length > 0 && (
        <section className="awaiting-confirmation">
          <div className="recent-complaints-heading">
            <div>
              <h2>Awaiting your confirmation</h2>
              <p>Review the completed work before we close these complaints.</p>
            </div>
          </div>

          <ComplaintTable
            complaints={awaitingComplaints}
            onView={onViewComplaint}
            actionLabel="Review resolution"
          />
        </section>
      )}

      <section className="recent-complaints">
        <div className="recent-complaints-heading">
          <div>
            <h2>Recent Complaints</h2>
            <p>Your latest submitted hall concerns.</p>
          </div>

          <button
            type="button"
            className="dashboard-text-button"
            onClick={onViewAll}
          >
            View all complaints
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
    </section>
  )
}

export default DashboardHome

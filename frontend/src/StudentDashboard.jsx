import { useCallback, useEffect, useRef, useState } from 'react'
import DashboardHome from './DashboardHome'
import MyComplaints from './MyComplaints'
import ComplaintDetails from './ComplaintDetails'
import NewComplaint from './NewComplaint'
import './StudentDashboard.css'
import HallIssues from './HallIssues'
import { useLanguage } from './LanguageContext'
import StudentProfile from './StudentProfile'
import {
  ChartNoAxesColumnIncreasing,
  LayoutDashboard,
  ClipboardList,
  SquarePlus,
  Users,
  UserRound,
  LogOut,
} from 'lucide-react'
const API = "http://127.0.0.1:8000"

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "",
  location: "",
  is_shared: false,
  is_urgent: false,
  urgency_reason: "",
  evidence: [],
}

const NOTIFICATION_MESSAGE_KEYS = {
  complaint_submitted: 'notificationComplaintSubmitted',
  status_changed: 'notificationStatusChanged',
  awaiting_confirmation: 'notificationAwaitingConfirmation',
  student_confirmed: 'notificationStudentConfirmed',
  reopened: 'notificationReopened',
}

function StudentDashboard({ user, onLogout, message, onUserUpdated }) {
  const { language, locale, changeLanguage, t } = useLanguage()
  const [activePage, setActivePage] = useState("dashboard")
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState("")
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedComplaint, setSelectedComplaint] = useState(null)
  const [detailsSource, setDetailsSource] = useState("complaints")
  const [notifications, setNotifications] = useState([])
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const [notificationLoading, setNotificationLoading] = useState(false)
  const [notificationError, setNotificationError] = useState("")
  const notificationMenu = useRef(null)

  const refreshNotifications = useCallback(async (showLoading = false) => {
    if (showLoading) setNotificationLoading(true)
    setNotificationError("")

    try {
      const response = await fetch(`${API}/api/notifications/`, {
        credentials: "include",
      })

      if (!response.ok) {
        throw new Error("Could not load notifications.")
      }

      const data = await response.json()
      setNotifications(Array.isArray(data.notifications) ? data.notifications : [])
      setUnreadNotificationCount(data.unread_count || 0)
    } catch (error) {
      setNotificationError(error.message)
    } finally {
      if (showLoading) setNotificationLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => {
      refreshNotifications(true)
    }, 0)

    const pollNotifications = () => {
      if (!document.hidden) refreshNotifications()
    }

    const timer = window.setInterval(pollNotifications, 30000)
    document.addEventListener("visibilitychange", pollNotifications)

    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", pollNotifications)
    }
  }, [refreshNotifications])

  useEffect(() => {
    if (!notificationOpen) return undefined

    function closeNotificationMenu(event) {
      if (event.type === "keydown" && event.key === "Escape") {
        setNotificationOpen(false)
        return
      }

      if (
        event.type === "pointerdown" &&
        !notificationMenu.current?.contains(event.target)
      ) {
        setNotificationOpen(false)
      }
    }

    document.addEventListener("pointerdown", closeNotificationMenu)
    document.addEventListener("keydown", closeNotificationMenu)
    return () => {
      document.removeEventListener("pointerdown", closeNotificationMenu)
      document.removeEventListener("keydown", closeNotificationMenu)
    }
  }, [notificationOpen])

  useEffect(() => {
    const controller = new AbortController()

    async function loadComplaints() {
      try {
        const response = await fetch(`${API}/api/complaints/my/`, {
          credentials: "include",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Please log in again."
              : "Could not load complaints. Please refresh."
          )
        }

        const data = await response.json()

        if (!Array.isArray(data.complaints)) {
          throw new Error("Unexpected response from the server.")
        }

        setComplaints(data.complaints)
        setLoading(false)
      } catch (error) {
        if (controller.signal.aborted) return

        setLoadError(error.message)
        setLoading(false)
      }
    }

    loadComplaints()

    return () => controller.abort()
  }, [])

  function handleFieldChange(event) {
    const { name, value,type,checked } = event.target

    setForm((previous) => ({
      ...previous,
       [name]: type === "checkbox" ? checked : value,
    }))
     setFieldErrors((previous) => ({
    ...previous,
    [name]: [],
  }))

  setFormError("")
  }

  function handleEvidenceChange(event) {
    setForm((previous) => ({
      ...previous,
      evidence: [
        ...previous.evidence,
        ...Array.from(event.target.files),
      ].slice(0, 3),
    }))
    setFieldErrors((previous) => ({ ...previous, evidence: [] }))
    setFormError("")
  }

  function handleRemoveEvidence(index) {
    setForm((previous) => ({
      ...previous,
      evidence: previous.evidence.filter((item, itemIndex) => itemIndex !== index),
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting) return

    setSubmitting(true)
    setFormError("")
    setFieldErrors({})
    setNotice("")

    try {
      const csrfResponse = await fetch(`${API}/api/csrf/`, {
        credentials: "include",
      })

      if (!csrfResponse.ok) {
        throw new Error("Could not prepare submission. Please try again.")
      }

      const csrfData = await csrfResponse.json()

      const response = await fetch(`${API}/api/complaints/create/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRFToken": csrfData.csrfToken,
        },
        body: (() => {
          const data = new FormData()
          data.append("title", form.title)
          data.append("description", form.description)
          data.append("category", form.category)
          data.append("location", form.location)
          data.append("is_shared", form.is_shared ? "true" : "false")
          data.append("is_urgent", form.is_urgent ? "true" : "false")
          data.append("urgency_reason", form.urgency_reason)
          form.evidence.forEach((image) => data.append("evidence", image))
          return data
        })(),
      })

      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("Submission failed. Please refresh and try again.")
      }

      const data = await response.json()

      if (!response.ok) {
        setFieldErrors(data.errors || {})
        throw new Error(data.message || "Could not submit complaint.")
      }

      setComplaints((previous) => [data.complaint, ...previous])
      refreshNotifications()
      setForm({ ...EMPTY_FORM })
      setNotice(data.message)
      setActivePage("complaints")
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleViewComplaint(complaint) {
  setSelectedComplaint(complaint)
  setDetailsSource(activePage)
  setActivePage("details")
  setSidebarOpen(false)
}

function handleBackFromDetails() {
  setActivePage(detailsSource)
  setSelectedComplaint(null)
}
function handleComplaintUpdated(updatedComplaint) {
  setSelectedComplaint(updatedComplaint)

  setComplaints((previous) =>
    previous.map((item) =>
      item.id === updatedComplaint.id
        ? { ...item, ...updatedComplaint }
        : item
    )
  )
  refreshNotifications()
}

async function postNotificationAction(path) {
  const csrfResponse = await fetch(`${API}/api/csrf/`, {
    credentials: "include",
  })

  if (!csrfResponse.ok) {
    throw new Error("Could not prepare notification update.")
  }

  const csrfData = await csrfResponse.json()
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      "X-CSRFToken": csrfData.csrfToken,
    },
  })

  if (!response.ok) {
    throw new Error("Could not update notifications.")
  }
}

async function handleMarkNotificationRead(notificationId) {
  try {
    await postNotificationAction(`/api/notifications/${notificationId}/read/`)
    refreshNotifications()
  } catch (error) {
    setNotificationError(error.message)
  }
}

async function handleMarkAllNotificationsRead() {
  try {
    await postNotificationAction("/api/notifications/read-all/")
    refreshNotifications()
  } catch (error) {
    setNotificationError(error.message)
  }
}

function handleNotificationClick(notification) {
  setNotificationOpen(false)
  if (!notification.is_read) handleMarkNotificationRead(notification.id)
  handleViewComplaint({ id: notification.complaint.id })
}

function notificationMessage(notification) {
  return t(
    NOTIFICATION_MESSAGE_KEYS[notification.event_type] || 'notificationStatusChanged',
    { title: notification.complaint.title }
  )
}
  const displayName = user.full_name || user.username
  return (
    <div className={`student-dashboard${activePage === "dashboard" ? " dashboard-active" : ""}`}>
      {sidebarOpen && (
  <button
    type="button"
    className="sidebar-backdrop"
    aria-label={t('closeNavigation')}
    onClick={() => setSidebarOpen(false)}
  />
)}
      <aside
  id="student-sidebar"
  className="student-sidebar"
  hidden={!sidebarOpen}
>
       <div className="sidebar-heading">
  <h2 className="student-brand">
    <span className="hallvoice-mark" aria-hidden="true">
      <ChartNoAxesColumnIncreasing size={24} strokeWidth={2.5} />
    </span>
    <span>HallVoice</span>
  </h2>

  <button
    type="button"
    className="sidebar-close"
    aria-label="Close navigation"
    onClick={() => setSidebarOpen(false)}
  >
    <span aria-hidden="true">✕</span>
  </button>
</div>
       <nav className="student-menu" aria-label="Student navigation">
  <button
    type="button"
    aria-current={activePage === "dashboard" ? "page" : undefined}
    disabled={submitting}
    onClick={() => setActivePage("dashboard")}
  >
    <LayoutDashboard size={19} aria-hidden="true" />
    <span>Dashboard</span>
  </button>

  <button
    type="button"
    aria-current={activePage === "complaints" ? "page" : undefined}
    disabled={submitting}
    onClick={() => setActivePage("complaints")}
  >
    <ClipboardList size={19} aria-hidden="true" />
    <span>My Complaints</span>
  </button>

  <button
    type="button"
    aria-current={activePage === "new" ? "page" : undefined}
    disabled={submitting}
    onClick={() => setActivePage("new")}
  >
    <SquarePlus size={19} aria-hidden="true" />
    <span>New Complaint</span>
  </button>

  

  <button
  type="button"
  aria-current={activePage === "hall" ? "page" : undefined}
  disabled={submitting}
  onClick={() => {
    setActivePage("hall")
    setSidebarOpen(false)
  }}
>
  <Users size={19} aria-hidden="true" />
  <span>Hall Issues</span>
</button>

 <button
  type="button"
  aria-current={activePage === "profile" ? "page" : undefined}
  disabled={submitting}
  onClick={() => {
    setActivePage("profile")
    setSidebarOpen(false)
  }}
>
  <UserRound size={19} aria-hidden="true" />
  <span>Profile</span>
</button>
</nav>

       <button
  type="button"
  className="student-logout"
  disabled={submitting}
  onClick={onLogout}
>
  <LogOut size={19} aria-hidden="true" />
  <span>Log out</span>
</button>
      </aside>

      <div className="student-workspace">
      <header className="student-header">
  <div className="header-left">
    <button
  type="button"
  className="sidebar-toggle"
  aria-label={t('openNavigation')}
  aria-expanded={sidebarOpen}
  aria-controls="student-sidebar"
  onClick={() => setSidebarOpen(true)}
>
  ☰
</button>

    <div className="hall-identity">
      <p>HALL SERVICES</p>
      <strong>GANATANTRA Hall</strong>
    </div>
  </div>

  <div className="header-right">
    <div
  className="language-switch"
  aria-label={t('languageSelection')}
>
  <button
    type="button"
    lang="en"
    aria-pressed={language === 'en'}
    onClick={() => changeLanguage('en')}
  >
    EN
  </button>

  <span aria-hidden="true">/</span>

  <button
    type="button"
    lang="bn"
    aria-pressed={language === 'bn'}
    onClick={() => changeLanguage('bn')}
  >
    বাংলা
  </button>
</div>
    <div className="notification-menu" ref={notificationMenu}>
    <button
      type="button"
      className="notification-button"
      aria-label={t('notifications')}
      aria-expanded={notificationOpen}
      aria-controls="notification-dropdown"
      onClick={() => {
        setNotificationOpen((previous) => !previous)
        refreshNotifications(true)
      }}
    >
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>
      {unreadNotificationCount > 0 && (
        <span className="notification-count" aria-label={t('unreadNotifications', { count: unreadNotificationCount })}>
          {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
        </span>
      )}
    </button>
    {notificationOpen && (
      <div id="notification-dropdown" className="notification-dropdown" role="dialog" aria-label={t('notifications')}>
        <div className="notification-dropdown-heading">
          <h2>{t('notifications')}</h2>
          <button
            type="button"
            disabled={unreadNotificationCount === 0}
            onClick={handleMarkAllNotificationsRead}
          >
            {t('markAllRead')}
          </button>
        </div>

        {notificationLoading && <p className="notification-message" role="status">{t('loadingNotifications')}</p>}
        {notificationError && (
          <div className="notification-message notification-error" role="alert">
            <p>{notificationError}</p>
            <button type="button" onClick={() => refreshNotifications(true)}>{t('retry')}</button>
          </div>
        )}
        {!notificationLoading && !notificationError && notifications.length === 0 && (
          <p className="notification-message">{t('noNotifications')}</p>
        )}
        {!notificationLoading && !notificationError && notifications.length > 0 && (
          <ul className="notification-list">
            {notifications.map((notification) => (
              <li className={notification.is_read ? '' : 'is-unread'} key={notification.id}>
                <button
                  type="button"
                  className="notification-item"
                  onClick={() => handleNotificationClick(notification)}
                >
                  <strong>{notificationMessage(notification)}</strong>
                  <small>{new Date(notification.created_at).toLocaleString(locale)}</small>
                </button>
                {!notification.is_read && (
                  <button
                    type="button"
                    className="notification-read-button"
                    onClick={() => handleMarkNotificationRead(notification.id)}
                  >
                    {t('markRead')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    )}
    </div>

    <div className="header-account">
      <span className="user-avatar" aria-hidden="true">
        {displayName.charAt(0).toUpperCase()}
      </span>

      <div className="user-identity">
        <strong>{displayName}</strong>
        <span>Student portal</span>
      </div>
    </div>
  </div>
</header>

        <main className={`student-content${activePage === "dashboard" ? " student-content-dashboard" : ""}`}>
          {loading && (
           <p role="status">{t('loadingComplaints')}</p>
           )}
          {loadError && <p role="alert">{loadError}</p>}
          {notice && activePage === "complaints" && (
  <p role="status">{notice}</p>
)}
{activePage === "profile" && (
  <StudentProfile onProfileUpdated={onUserUpdated} />
)}
{activePage === "hall" && (
  <HallIssues onViewComplaint={handleViewComplaint} />
)}

         {activePage === "dashboard" && (
  <DashboardHome
    user={user}
    complaints={complaints}
    loading={loading}
    loadError={loadError}
    onNewComplaint={() => setActivePage("new")}
    onViewAll={() => setActivePage("complaints")}
     onViewComplaint={handleViewComplaint}
  />
)}

        {activePage === "new" && (
  <NewComplaint
    form={form}
    submitting={submitting}
    formError={formError}
    fieldErrors={fieldErrors}
    onFieldChange={handleFieldChange}
    onEvidenceChange={handleEvidenceChange}
    onRemoveEvidence={handleRemoveEvidence}
    onSubmit={handleSubmit}
    onCancel={() => setActivePage("complaints")}
  />
)}

         {activePage === "complaints" && (
  <MyComplaints
    complaints={complaints}
    loading={loading}
    loadError={loadError}
    onNewComplaint={() => setActivePage("new")}
    onViewComplaint={handleViewComplaint}
  />
)}
{activePage === "details" && selectedComplaint && (
  <ComplaintDetails
    key={selectedComplaint.id}
    complaint={selectedComplaint}
    onBack={handleBackFromDetails}
    onUpdated={handleComplaintUpdated}
  />
)}

          <p role="status">{message}</p>
        </main>
      </div>
    </div>
  )
}

export default StudentDashboard

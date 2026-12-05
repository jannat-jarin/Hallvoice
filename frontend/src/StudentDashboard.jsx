import { useEffect, useState } from 'react'
import './StudentDashboard.css'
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
}

const STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In Progress",
  awaiting_confirmation: "Awaiting Confirmation",
  closed: "Closed",
}

function StudentDashboard({ user, onLogout, message }) {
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
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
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
          "Content-Type": "application/json",
          "X-CSRFToken": csrfData.csrfToken,
        },
        body: JSON.stringify(form),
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
      setForm({ ...EMPTY_FORM })
      setNotice(data.message)
      setActivePage("complaints")
    } catch (error) {
      setFormError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const summaryCards = [
    {
      label: "Total Complaints",
      count: complaints.length,
    },
    {
      label: "Pending",
      count: complaints.filter((item) => item.status === "pending").length,
    },
    {
      label: "In Progress",
      count: complaints.filter((item) => item.status === "in_progress").length,
    },
    {
      label: "Awaiting Confirmation",
      count: complaints.filter(
        (item) => item.status === "awaiting_confirmation"
      ).length,
    },
  ]

  return (
    <div className="student-dashboard">
      {sidebarOpen && (
  <button
    type="button"
    className="sidebar-backdrop"
    aria-label="Close navigation"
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

  <button type="button" disabled>
    <Users size={19} aria-hidden="true" />
    <span>Hall Issues</span>
  </button>

  <button type="button" disabled>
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
  aria-label="Open navigation"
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
    <div className="language-switch" aria-label="Language selection">
      <button type="button" disabled lang="en">EN</button>
      <span aria-hidden="true">/</span>
      <button type="button" disabled lang="bn">বাংলা</button>
    </div>

    <button
      type="button"
      className="notification-button"
      aria-label="Notifications — coming soon"
      title="Notifications — coming soon"
      disabled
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
    </button>

    <div className="header-account">
      <span className="user-avatar" aria-hidden="true">
        {user.username.charAt(0).toUpperCase()}
      </span>

      <div className="user-identity">
        <strong>{user.username}</strong>
        <span>Student portal</span>
      </div>
    </div>
  </div>
</header>

        <main className="student-content">
          {loading && <p role="status">Loading complaints...</p>}
          {loadError && <p role="alert">{loadError}</p>}
          {notice && <p role="status">{notice}</p>}

          {activePage === "dashboard" && (
            <>
              <p>Student dashboard</p>
              <h1>Welcome back, {user.username}</h1>
              <p>Track your complaints and help improve your hall.</p>

              <section
                className="complaint-summary"
                aria-label="Complaint summary"
              >
                {summaryCards.map((card) => (
                  <article className="summary-card" key={card.label}>
                    <h2>{card.label}</h2>
                    <p className="summary-number">
                      {loading || loadError ? "—" : card.count}
                    </p>
                  </article>
                ))}
              </section>

              <button
                type="button"
                className="complaint-submit"
                onClick={() => setActivePage("new")}
              >
                New Complaint
              </button>
            </>
          )}

          {activePage === "new" && (
            <section>
              <h1>Submit a complaint</h1>
              <p>Describe the problem so the hall team can take action.</p>

              <form className="complaint-form" onSubmit={handleSubmit}>
                <fieldset disabled={submitting}>
                  <legend>Complaint details</legend>

                  <label htmlFor="complaint-title">Title</label>
                  <input
                    id="complaint-title"
                    name="title"
                    value={form.title}
                    onChange={handleFieldChange}
                    maxLength={200}
                    required
                  />

                  <label htmlFor="complaint-description">Description</label>
                  <textarea
                    id="complaint-description"
                    name="description"
                    value={form.description}
                    onChange={handleFieldChange}
                    rows={5}
                    required
                  />

                  <label htmlFor="complaint-category">Category</label>
                  <select
                    id="complaint-category"
                    name="category"
                    value={form.category}
                    onChange={handleFieldChange}
                    required
                  >
                    <option value="">Select a category</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Plumbing">Plumbing</option>
                    <option value="Water supply">Water supply</option>
                    <option value="Facilities">Facilities</option>
                    <option value="Safety">Safety</option>
                    <option value="Other">Other</option>
                  </select>

                  <label htmlFor="complaint-location">Location</label>
                  <input
                    id="complaint-location"
                    name="location"
                    value={form.location}
                    onChange={handleFieldChange}
                    maxLength={200}
                    required
                  />

                  <button className="complaint-submit" type="submit">
                    {submitting ? "Submitting..." : "Submit complaint"}
                  </button>
                </fieldset>

                {formError && <p role="alert">{formError}</p>}

                {Object.entries(fieldErrors).map(([field, errors]) => (
                  <p role="alert" key={field}>
                    {field}: {errors.join(" ")}
                  </p>
                ))}
              </form>
            </section>
          )}

          {activePage === "complaints" && (
            <section>
              <h1>My Complaints</h1>

              {!loading && !loadError && (
                <>
                  {complaints.length === 0 ? (
                    <p>You have not submitted any complaints yet.</p>
                  ) : (
                    <ul className="complaint-list">
                      {complaints.map((complaint) => (
                        <li className="complaint-item" key={complaint.id}>
                          <h2>{complaint.title}</h2>
                          <p>{complaint.description}</p>
                          <p>Category: {complaint.category}</p>
                          <p>Location: {complaint.location}</p>
                          <p>
                            Status: {STATUS_LABELS[complaint.status] || complaint.status}
                          </p>
                          <small>
                            HV-{complaint.id} ·{" "}
                            {new Date(complaint.created_at).toLocaleString()}
                          </small>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </section>
          )}

          <p role="status">{message}</p>
        </main>
      </div>
    </div>
  )
}

export default StudentDashboard
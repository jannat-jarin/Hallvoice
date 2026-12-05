import './StudentDashboard.css'
import { useState, useEffect } from 'react'

function StudentDashboard({ user, onLogout, message }) {
  const [activePage, setActivePage] = useState("dashboard")
const [complaints, setComplaints] = useState([])
const [loadingComplaints, setLoadingComplaints] = useState(true)
const [complaintsError, setComplaintsError] = useState("")

useEffect(() => {
  const controller = new AbortController()

  async function loadComplaints() {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/complaints/my/",
        {
          credentials: "include",
          signal: controller.signal,
        }
      )

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? "Please log in again."
            : "Could not load your complaints."
        )
      }

      const data = await response.json()

      if (!Array.isArray(data.complaints)) {
        throw new Error("Unexpected response from the server.")
      }

      setComplaints(data.complaints)
      setLoadingComplaints(false)
    } catch (error) {
      if (controller.signal.aborted) return

      setComplaintsError(error.message)
      setLoadingComplaints(false)
    }
  }

  loadComplaints()

  return () => controller.abort()
}, [])
  return (
    <div className="student-dashboard">
      <aside className="student-sidebar">
        <h2 className="student-brand">HallVoice</h2>

        <nav className="student-menu" aria-label="Student navigation">
          <button
            type="button"
            aria-current={activePage === "dashboard" ? "page" : undefined}
            onClick={() => setActivePage("dashboard")}
          >
            Dashboard
          </button>

          <button
            type="button"
            aria-current={activePage === "complaints" ? "page" : undefined}
            onClick={() => setActivePage("complaints")}
          >
            My Complaints
          </button>

          <button type="button" disabled>
            Hall Issues
          </button>

          <button type="button" disabled>
            Profile
          </button>
        </nav>

        <button
          type="button"
          className="student-logout"
          onClick={onLogout}
        >
          Log out
        </button>
      </aside>

      <div className="student-workspace">
        <header className="student-header">
          <div>
            <p>HALL SERVICES</p>
            <strong>GANATANTRA Hall</strong>
          </div>
          <span>{user.username}</span>
        </header>

        <main className="student-content">
          {activePage === "dashboard" && (
            <>
              <p>Student dashboard</p>
              <h1>Welcome back, {user.username}</h1>
              <p>
                Track your complaints and help improve your hall.
              </p>

              <section
                className="complaint-summary"
                aria-label="Complaint summary"
              >
                <article className="summary-card">
                  <h2>Total Complaints</h2>
                  <p className="summary-number">—</p>
                  <p>All your submitted complaints</p>
                </article>

                <article className="summary-card">
                  <h2>Pending</h2>
                  <p className="summary-number">—</p>
                  <p>Waiting for review</p>
                </article>

                <article className="summary-card">
                  <h2>In Progress</h2>
                  <p className="summary-number">—</p>
                  <p>Being addressed</p>
                </article>

                <article className="summary-card">
                  <h2>Awaiting Confirmation</h2>
                  <p className="summary-number">—</p>
                  <p>Needs your review</p>
                </article>
              </section>

              <p className="summary-note">
                Complaint data is not connected yet.
              </p>
            </>
          )}

          {activePage === "complaints" && (
            <section>
               {loadingComplaints && (
      <p role="status">Loading your complaints...</p>
    )}

    {complaintsError && (
      <p role="alert">{complaintsError}</p>
    )}

    {!loadingComplaints && !complaintsError && (
      <>
        {complaints.length === 0 ? (
          <p>You have not submitted any complaints yet.</p>
        ) : (
          <ul>
            {complaints.map((complaint) => (
              <li key={complaint.id}>
                <h2>{complaint.title}</h2>
                <p>{complaint.description}</p>
                <p>Category: {complaint.category}</p>
                <p>Location: {complaint.location}</p>
                <p>Status: {complaint.status}</p>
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
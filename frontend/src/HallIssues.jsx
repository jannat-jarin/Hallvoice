import { useEffect, useState } from 'react'
import { Info, MapPin, Users, ArrowRight } from 'lucide-react'
import StatusBadge from './StatusBadge'
import UrgencyBadge from './UrgencyBadge'
import './DashboardHome.css'
import './HallIssues.css'

const API = 'http://127.0.0.1:8000'

function HallIssues({ onViewComplaint }) {
  const [issues, setIssues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [joining, setJoining] = useState(null)
  const [category, setCategory] = useState('')
  const [location, setLocation] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadIssues() {
      setLoading(true)
      setError('')

      try {
        const response = await fetch(`${API}/api/complaints/hall/`, {
          credentials: 'include',
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? 'Please log in again.'
              : 'Could not load hall issues.'
          )
        }

        const data = await response.json()

        if (!Array.isArray(data.issues)) {
          throw new Error('Unexpected response from the server.')
        }

        setIssues(data.issues)
      } catch (error) {
        if (controller.signal.aborted) return
        setError(error.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadIssues()
    return () => controller.abort()
  }, [reload])

  async function handleJoin(issue) {
    if (joining !== null || issue.has_joined) return

    setJoining(issue.id)
    setActionMessage('')

    try {
      const csrfResponse = await fetch(`${API}/api/csrf/`, {
        credentials: 'include',
      })

      if (!csrfResponse.ok) {
        throw new Error('Could not prepare your request.')
      }

      const csrf = await csrfResponse.json()

      const response = await fetch(
        `${API}/api/complaints/hall/${issue.id}/join/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'X-CSRFToken': csrf.csrfToken,
          },
        }
      )

      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Could not update this issue. Please try again.')
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not join this issue.')
      }

      setIssues((previous) =>
        previous.map((item) =>
          item.id === issue.id
            ? {
                ...item,
                affected_count: data.affected_count,
                has_joined: true,
              }
            : item
        )
      )

      setActionMessage('Your response has been saved.')
    } catch (error) {
      setActionMessage(error.message)
    } finally {
      setJoining(null)
    }
  }

  const categories = [...new Set(issues.map((issue) => issue.category))]
    .sort()

  const locations = [...new Set(issues.map((issue) => issue.location))]
    .sort()

  const visibleIssues = issues.filter(
    (issue) =>
      (!category || issue.category === category) &&
      (!location || issue.location === location)
  )

  return (
    <section className="hall-issues">
      <header className="hi-heading">
        <h1>Hall Issues</h1>
        <p>
          See shared maintenance concerns and let the hall know
          if you are affected too.
        </p>
      </header>

      <div className="hi-info">
        <Info size={19} aria-hidden="true" />
        <div>
          <strong>Shared concerns, not private room complaints</strong>
          <p>
            Only common-area complaints explicitly shared by students
            appear here. Student IDs and contact information are not shown.
          </p>
        </div>
      </div>

      {loading ? (
        <p role="status">Loading shared issues…</p>
      ) : error ? (
        <div className="hi-empty">
          <p role="alert">{error}</p>
          <button type="button" onClick={() => setReload((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="hi-filters">
            <label>
              <span>Category</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>

            <label>
              <span>Location</span>
              <select
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              >
                <option value="">All shared locations</option>
                {locations.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="hi-results">
            <p>{visibleIssues.length} active shared issues</p>
            {(category || location) && (
              <button
                type="button"
                onClick={() => {
                  setCategory('')
                  setLocation('')
                }}
              >
                Clear filters
              </button>
            )}
          </div>

          {actionMessage && (
            <p className="hi-message" role="status">{actionMessage}</p>
          )}

          {visibleIssues.length === 0 ? (
            <div className="hi-empty">
              <Users size={28} aria-hidden="true" />
              <h2>
                {issues.length === 0
                  ? 'No shared issues yet'
                  : 'No matching issues'}
              </h2>
              <p>
                {issues.length === 0
                  ? 'Common-area complaints shared by students will appear here.'
                  : 'Try another category or location.'}
              </p>
            </div>
          ) : (
            <div className="hi-grid">
              {visibleIssues.map((issue) => (
                <article className="hi-card" key={issue.id}>
                  <div className="hi-card-top">
                    <span className="hi-id">HV-{issue.id}</span>
                    <StatusBadge status={issue.status} />
                  </div>

                  <h2>{issue.title} <UrgencyBadge urgent={issue.is_urgent} /></h2>

                  <p className="hi-category">
                    {issue.category} · Shared maintenance
                  </p>

                  <p className="hi-location">
                    <MapPin size={15} aria-hidden="true" />
                    {issue.location}
                  </p>

                  <p className="hi-affected">
                    <Users size={16} aria-hidden="true" />
                    {issue.affected_count}{' '}
                    {issue.affected_count === 1 ? 'student' : 'students'} affected
                  </p>

                  <div className="hi-card-actions">
                    <button
                      type="button"
                      className="hi-join"
                      disabled={issue.has_joined || joining !== null}
                      onClick={() => handleJoin(issue)}
                    >
                      {issue.is_owner
                        ? 'Reported by you'
                        : issue.has_joined
                          ? 'You also face this'
                          : joining === issue.id
                            ? 'Saving…'
                            : 'I also face this'}
                    </button>

                    <button
                      type="button"
                      className="hi-view"
                      onClick={() => onViewComplaint(issue)}
                      aria-label={`View details for ${issue.title}`}
                    >
                      View Details
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default HallIssues

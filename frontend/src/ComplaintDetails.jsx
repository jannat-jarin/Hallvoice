import { ArrowLeft, MapPin, CalendarDays } from 'lucide-react'

import StatusBadge from './StatusBadge'
import './DashboardHome.css'
import './ComplaintDetails.css'

function ComplaintDetails({ complaint, onBack }) {
  return (
    <section className="complaint-details">
      <button
        type="button"
        className="details-back-button"
        onClick={onBack}
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back
      </button>

      <div className="details-heading">
        <div>
          <div className="details-reference">
            <span>HV-{complaint.id}</span>
            <StatusBadge status={complaint.status} />
          </div>

          <h1>{complaint.title}</h1>
        </div>
      </div>

      <div className="details-grid">
        <article className="details-panel">
          <h2>Complaint information</h2>

          <h3>Description</h3>
          <p className="details-description">
            {complaint.description}
          </p>

          <dl className="details-information">
            <div>
              <dt>Category</dt>
              <dd>{complaint.category}</dd>
            </div>

            <div>
              <dt>
                <MapPin size={15} aria-hidden="true" />
                Location
              </dt>
              <dd>{complaint.location}</dd>
            </div>

            <div>
              <dt>
                <CalendarDays size={15} aria-hidden="true" />
                Submitted
              </dt>
              <dd>
                {new Date(complaint.created_at).toLocaleString("en-GB")}
              </dd>
            </div>
          </dl>
        </article>

        <aside className="details-panel">
          <h2>Current status</h2>

          <StatusBadge status={complaint.status} />

          {complaint.status === "pending" && (
            <p className="details-status-note">
              Your complaint is waiting for review by the hall authority.
            </p>
          )}

          {complaint.status === "in_progress" && (
            <p className="details-status-note">
              Your complaint is being addressed.
            </p>
          )}

          {complaint.status === "awaiting_confirmation" && (
            <p className="details-status-note">
              The complaint is awaiting your confirmation.
              Resolution review will be available when the verification
              feature is connected.
            </p>
          )}

          {complaint.status === "closed" && (
            <p className="details-status-note">
              This complaint is marked as closed.
            </p>
          )}
        </aside>
      </div>
    </section>
  )
}

export default ComplaintDetails
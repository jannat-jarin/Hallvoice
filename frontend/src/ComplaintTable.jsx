import './DashboardHome.css'
import StatusBadge from './StatusBadge'
import UrgencyBadge from './UrgencyBadge'
import './ComplaintDetails.css'


function ComplaintTable({ complaints, onView, actionLabel = 'View' }) {
  if (complaints.length === 0) {
    return (
      <div className="complaint-empty">
        <h3>No complaints yet</h3>
        <p>Your submitted complaints will appear here.</p>
      </div>
    )
  }

  return (
    <div
      className="complaint-table-scroll"
      role="region"
      aria-label="Complaints table"
      tabIndex={0}
    >
      <table className="complaint-table">
        <thead>
          <tr>
            <th scope="col">Complaint ID</th>
            <th scope="col">Title</th>
            <th scope="col">Category</th>
            <th scope="col">Location</th>
            <th scope="col">Status</th>
            <th scope="col">Submitted</th>
            <th scope="col">View</th>
          </tr>
        </thead>

        <tbody>
          {complaints.map((complaint) => (
            <tr key={complaint.id}>
              <td className="complaint-id">
                HV-{complaint.id}
              </td>

              <td className="complaint-table-title">
                {complaint.title} <UrgencyBadge urgent={complaint.is_urgent} />
              </td>

              <td>{complaint.category}</td>
              <td>{complaint.location}</td>

              <td>
               <StatusBadge status={complaint.status} />
              </td>

              <td className="complaint-date">
                {new Date(complaint.created_at).toLocaleDateString(
                  "en-GB",
                  {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }
                )}
              </td>
              <td>
  <button
    type="button"
    className="complaint-view-button"
    onClick={() => onView(complaint)}
  >
    {actionLabel}
    <span className="visually-hidden">
      {" "}complaint HV-{complaint.id}
    </span>
  </button>
</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ComplaintTable

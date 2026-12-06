import './DashboardHome.css'
const STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In Progress",
  awaiting_confirmation: "Awaiting Confirmation",
  closed: "Closed",
}

function ComplaintTable({ complaints }) {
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
          </tr>
        </thead>

        <tbody>
          {complaints.map((complaint) => (
            <tr key={complaint.id}>
              <td className="complaint-id">
                HV-{complaint.id}
              </td>

              <td className="complaint-table-title">
                {complaint.title}
              </td>

              <td>{complaint.category}</td>
              <td>{complaint.location}</td>

              <td>
                <span className={`status-badge status-${complaint.status}`}>
                  {STATUS_LABELS[complaint.status] || complaint.status}
                </span>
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default ComplaintTable
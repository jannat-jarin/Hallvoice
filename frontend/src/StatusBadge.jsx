const STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In Progress",
  awaiting_confirmation: "Awaiting Confirmation",
  closed: "Closed",
}

function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

export default StatusBadge

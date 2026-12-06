import { useState } from 'react'
import { Plus } from 'lucide-react'

import ComplaintTable from './ComplaintTable'
import './MyComplaints.css'

function MyComplaints({
  complaints,
  loading,
  loadError,
  onNewComplaint,
   onViewComplaint,
}) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [status, setStatus] = useState("")

  const categories = [
    ...new Set(complaints.map((complaint) => complaint.category)),
  ].sort()

  const searchText = search.trim().toLowerCase()

  const filteredComplaints = complaints.filter((complaint) => {
    const matchesSearch =
      complaint.title.toLowerCase().includes(searchText) ||
      `HV-${complaint.id}`.toLowerCase().includes(searchText)

    const matchesCategory =
      category === "" || complaint.category === category

    const matchesStatus =
      status === "" || complaint.status === status

    return matchesSearch && matchesCategory && matchesStatus
  })

  function clearFilters() {
    setSearch("")
    setCategory("")
    setStatus("")
  }

  return (
    <section className="my-complaints">
      <div className="my-complaints-heading">
        <div>
          <h1>My Complaints</h1>
          <p>Follow every concern from submission to resolution.</p>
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

      <div className="complaint-filters">
        <div className="complaint-filter-field">
          <label htmlFor="complaint-search">Search complaints</label>
          <input
            id="complaint-search"
            type="search"
            placeholder="Search by complaint ID or title"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="complaint-filter-field">
          <label htmlFor="category-filter">Category</label>
          <select
            id="category-filter"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">All categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="complaint-filter-field">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="awaiting_confirmation">
              Awaiting Confirmation
            </option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {loading && <p role="status">Loading your complaints...</p>}

      {loadError && <p role="alert">{loadError}</p>}

      {!loading && !loadError && (
        <>
          <div className="complaint-results">
            <p role="status">
              Showing {filteredComplaints.length} of {complaints.length}
              {" "}complaints
            </p>

            <button
              type="button"
              className="dashboard-text-button"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>

          <div className="my-complaints-table">
            {complaints.length === 0 ? (
              <ComplaintTable 
               complaints={[]} 
               onView={onViewComplaint}
               />
            ) : filteredComplaints.length === 0 ? (
              <div className="complaint-empty">
                <h3>No matching complaints</h3>
                <p>Try another search or clear the filters.</p>
              </div>
            ) : (
              <ComplaintTable
  complaints={filteredComplaints}
  onView={onViewComplaint}
/>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default MyComplaints
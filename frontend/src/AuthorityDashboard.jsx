import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChartNoAxesColumnIncreasing, ClipboardList, LayoutDashboard, LogOut, Search, Users } from 'lucide-react'
import StatusBadge from './StatusBadge'
import UrgencyBadge from './UrgencyBadge'
import { useLanguage } from './LanguageContext'
import './DashboardHome.css'
import './StudentDashboard.css'
import './AuthorityDashboard.css'

const API = 'http://127.0.0.1:8000'
const STATUSES = ['pending', 'in_progress', 'awaiting_confirmation', 'closed']

function AuthorityDashboard({ user, onLogout }) {
  const { language, changeLanguage, t } = useLanguage()
  const [activePage, setActivePage] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [data, setData] = useState({ complaints: [], counts: {}, categories: [] })
  const [staff, setStaff] = useState([])
  const [filters, setFilters] = useState({ search: '', category: '', status: '', urgency: '' })
  const [selected, setSelected] = useState(null)
  const [details, setDetails] = useState(null)
  const [detailsSource, setDetailsSource] = useState('complaints')
  const [assignment, setAssignment] = useState({ staff_id: '', priority: 'medium', deadline: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notificationOpen, setNotificationOpen] = useState(false)
  const notificationMenu = useRef(null)

  const query = useMemo(() => new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString(), [filters])
  const loadComplaints = useCallback(async () => {
    const response = await fetch(`${API}/api/authority/complaints/${query ? `?${query}` : ''}`, { credentials: 'include' })
    const result = await response.json()
    if (!response.ok) throw new Error(result.message || 'Could not load complaints.')
    setData(result)
  }, [query])
  const refreshNotifications = useCallback(async () => {
    const response = await fetch(`${API}/api/notifications/`, { credentials: 'include' })
    const result = await response.json()
    if (!response.ok) throw new Error(result.message || 'Could not load notifications.')
    setNotifications(result.notifications || [])
    setUnreadCount(result.unread_count || 0)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => loadComplaints().catch((loadError) => setError(loadError.message)), 0)
    return () => window.clearTimeout(timer)
  }, [loadComplaints])

  useEffect(() => {
    fetch(`${API}/api/authority/staff/`, { credentials: 'include' })
      .then((response) => response.json().then((result) => ({ response, result })))
      .then(({ response, result }) => {
        if (!response.ok) throw new Error(result.message || 'Could not load Staff accounts.')
        setStaff(result.staff)
      })
      .catch((loadError) => setError(loadError.message))
  }, [])
  useEffect(() => {
    const timer = window.setTimeout(() => refreshNotifications().catch((loadError) => setError(loadError.message)), 0)
    return () => window.clearTimeout(timer)
  }, [refreshNotifications])
  useEffect(() => {
    if (!notificationOpen) return undefined
    function closeMenu(event) {
      if (event.type === 'keydown' && event.key === 'Escape') setNotificationOpen(false)
      if (event.type === 'pointerdown' && !notificationMenu.current?.contains(event.target)) setNotificationOpen(false)
    }
    document.addEventListener('pointerdown', closeMenu)
    document.addEventListener('keydown', closeMenu)
    return () => { document.removeEventListener('pointerdown', closeMenu); document.removeEventListener('keydown', closeMenu) }
  }, [notificationOpen])

  function navigate(page) {
    setActivePage(page)
    setSidebarOpen(false)
    setSelected(null)
    setDetails(null)
    setMessage('')
  }

  async function openComplaint(complaint) {
    setDetailsSource(activePage)
    setSelected(complaint)
    setDetails(null)
    setMessage('')
    setError('')
    setActivePage('details')
    try {
      const response = await fetch(`${API}/api/authority/complaints/${complaint.id}/`, { credentials: 'include' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not load complaint details.')
      setDetails(result.complaint)
      setAssignment({ staff_id: result.complaint.assigned_staff?.id || '', priority: result.complaint.priority || 'medium', deadline: result.complaint.deadline ? result.complaint.deadline.slice(0, 16) : '' })
    } catch (loadError) { setError(loadError.message) }
  }

  async function saveAssignment(event) {
    event.preventDefault()
    setMessage('')
    setError('')
    try {
      const csrf = await fetch(`${API}/api/csrf/`, { credentials: 'include' }).then((response) => response.json())
      const response = await fetch(`${API}/api/authority/complaints/${selected.id}/assign/`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf.csrfToken },
        body: JSON.stringify({ ...assignment, staff_id: Number(assignment.staff_id), deadline: assignment.deadline ? new Date(assignment.deadline).toISOString() : null }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not save assignment.')
      setDetails(result.complaint)
      setSelected(result.complaint)
      setMessage(result.message)
      loadComplaints()
      refreshNotifications()
    } catch (saveError) { setError(saveError.message) }
  }

  async function runWorkflow(action, resolutionNote = '') {
    setError(''); setMessage('')
    try {
      const csrf = await fetch(`${API}/api/csrf/`, { credentials: 'include' }).then((response) => response.json())
      const response = await fetch(`${API}/api/authority/complaints/${selected.id}/workflow/`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf.csrfToken }, body: JSON.stringify({ action, resolution_note: resolutionNote }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message || 'Could not update the complaint.')
      setDetails(result.complaint); setSelected(result.complaint); setMessage(result.message); loadComplaints()
    } catch (workflowError) { setError(workflowError.message) }
  }

  async function markNotificationRead(notificationId) {
    const csrf = await fetch(`${API}/api/csrf/`, { credentials: 'include' }).then((response) => response.json())
    const response = await fetch(`${API}/api/notifications/${notificationId}/read/`, { method: 'POST', credentials: 'include', headers: { 'X-CSRFToken': csrf.csrfToken } })
    if (!response.ok) throw new Error('Could not update notification.')
    refreshNotifications()
  }

  const displayName = user.full_name || user.username
  const statusRows = STATUSES.map((status) => ({ status, count: data.counts[status] || 0 }))
  const assignableComplaints = data.complaints.filter((complaint) => ['pending', 'in_progress'].includes(complaint.status))
  const locked = details && ['closed', 'awaiting_confirmation'].includes(details.status)
  const pageComplaints = activePage === 'assignments' ? assignableComplaints : data.complaints

  function complaintList(title, description, assignmentOnly = false) {
    return <section className="recent-complaints authority-list"><div className="recent-complaints-heading"><div><h2>{title}</h2><p>{description}</p></div></div><div className="authority-filters"><label><Search size={17} aria-hidden="true" /><input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder={t('authoritySearch')} /></label><select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}><option value="">{t('allCategories')}</option>{data.categories.map((category) => <option key={category}>{category}</option>)}</select><select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">{t('allStatuses')}</option>{STATUSES.map((status) => <option key={status} value={status}>{t(status)}</option>)}</select><select value={filters.urgency} onChange={(event) => setFilters({ ...filters, urgency: event.target.value })}><option value="">{t('allUrgencies')}</option><option value="urgent">{t('urgent')}</option><option value="normal">{t('normal')}</option></select></div><div className="complaint-table-scroll"><table className="complaint-table"><thead><tr><th>ID</th><th>Title</th><th>Student</th><th>Category</th><th>Status</th><th>Assigned to</th><th>{assignmentOnly ? t('assignStaff') : t('view')}</th></tr></thead><tbody>{pageComplaints.map((complaint) => <tr key={complaint.id}><td className="complaint-id">HV-{complaint.id}</td><td className="complaint-table-title">{complaint.title} <UrgencyBadge urgent={complaint.is_urgent} /></td><td>{complaint.student.full_name || complaint.student.username}</td><td>{complaint.category}</td><td><StatusBadge status={complaint.status} /></td><td>{complaint.assigned_staff?.full_name || complaint.assigned_staff?.username || 'Unassigned'}</td><td><button type="button" className="complaint-view-button" onClick={() => openComplaint(complaint)}>{assignmentOnly ? t('assignStaff') : t('view')}</button></td></tr>)}</tbody></table></div>{pageComplaints.length === 0 && <p className="complaint-empty">{assignmentOnly ? t('noAssignableComplaints') : 'No complaints match these filters.'}</p>}</section>
  }

  return <div className={`authority-dashboard student-dashboard${activePage === 'dashboard' ? ' dashboard-active' : ''}`}>
    {sidebarOpen && <button type="button" className="sidebar-backdrop" aria-label={t('closeNavigation')} onClick={() => setSidebarOpen(false)} />}
    <aside id="authority-sidebar" className="student-sidebar" hidden={!sidebarOpen}><div className="sidebar-heading"><h2 className="student-brand"><span className="hallvoice-mark" aria-hidden="true"><ChartNoAxesColumnIncreasing size={24} strokeWidth={2.5} /></span><span>HallVoice</span></h2><button type="button" className="sidebar-close" aria-label={t('closeNavigation')} onClick={() => setSidebarOpen(false)}><span aria-hidden="true">✕</span></button></div><nav className="student-menu" aria-label="Hall Authority navigation"><button type="button" aria-current={activePage === 'dashboard' ? 'page' : undefined} onClick={() => navigate('dashboard')}><LayoutDashboard size={19} aria-hidden="true" /><span>{t('dashboard')}</span></button><button type="button" aria-current={activePage === 'complaints' ? 'page' : undefined} onClick={() => navigate('complaints')}><ClipboardList size={19} aria-hidden="true" /><span>All complaints</span></button><button type="button" aria-current={activePage === 'assignments' ? 'page' : undefined} onClick={() => navigate('assignments')}><Users size={19} aria-hidden="true" /><span>Staff assignment</span></button></nav><button type="button" className="student-logout" onClick={onLogout}><LogOut size={19} aria-hidden="true" /><span>{t('logout')}</span></button></aside>
    <div className="student-workspace"><header className="student-header"><div className="header-left"><button type="button" className="sidebar-toggle" aria-label={t('openNavigation')} aria-expanded={sidebarOpen} aria-controls="authority-sidebar" onClick={() => setSidebarOpen(true)}>☰</button><div className="hall-identity"><p>HALL SERVICES</p><strong>GANATANTRA Hall</strong></div></div><div className="header-right"><div className="language-switch" aria-label={t('languageSelection')}><button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => changeLanguage('en')}>EN</button><span aria-hidden="true">/</span><button type="button" lang="bn" aria-pressed={language === 'bn'} onClick={() => changeLanguage('bn')}>বাংলা</button></div><div className="notification-menu" ref={notificationMenu}><button type="button" className="notification-button" aria-label={t('notifications')} aria-expanded={notificationOpen} onClick={() => { setNotificationOpen((open) => !open); refreshNotifications().catch((loadError) => setError(loadError.message)) }}><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></svg>{unreadCount > 0 && <span className="notification-count">{unreadCount > 99 ? '99+' : unreadCount}</span>}</button>{notificationOpen && <div className="notification-dropdown" role="dialog" aria-label={t('notifications')}><div className="notification-dropdown-heading"><h2>{t('notifications')}</h2></div>{notifications.length === 0 ? <p className="notification-message">{t('noNotifications')}</p> : <ul className="notification-list">{notifications.map((notification) => <li className={notification.is_read ? '' : 'is-unread'} key={notification.id}><button type="button" className="notification-item" onClick={() => { if (!notification.is_read) markNotificationRead(notification.id).catch((readError) => setError(readError.message)); openComplaint({ id: notification.complaint.id }) }}><strong>{notification.event_type === 'assignment' ? `You were assigned “${notification.complaint.title}”.` : `Update for “${notification.complaint.title}”.`}</strong><small>{new Date(notification.created_at).toLocaleString()}</small></button></li>)}</ul>}</div>}</div><div className="header-account"><span className="user-avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span><div className="user-identity"><strong>{displayName}</strong><span>Hall Authority</span></div></div></div></header><main className={`authority-content student-content${activePage === 'dashboard' ? ' student-content-dashboard' : ''}`}>
      {error && <p className="authority-error" role="alert">{error}</p>}
      {activePage === 'dashboard' && <><section className="authority-hero dashboard-photo-banner"><img src="/assets/hall-courtyard.jpeg" alt="GANATANTRA Hall courtyard" /><div className="dashboard-hero-overlay" /><div className="dashboard-hero-content"><p className="dashboard-eyebrow">{t('authorityPortal')}</p><h1>{t('welcomeBack', { name: displayName })}</h1><p>{t('authorityDescription')}</p><button type="button" className="dashboard-primary-button" onClick={() => navigate('assignments')}><Users size={18} aria-hidden="true" />Assign staff</button></div></section><div className="dashboard-content"><section className="dashboard-stats">{[[t('authorityTotal'), data.counts.total, ClipboardList, 'teal', 'All hall complaints'], [t('pending'), data.counts.pending, ClipboardList, 'amber', 'Waiting for authority review'], ['Unassigned', data.complaints.filter((item) => !item.assigned_staff && item.status === 'pending').length, Users, 'blue', 'Pending complaints without staff'], [t('in_progress'), data.counts.in_progress, Users, 'green', 'Currently assigned work']].map(([label, count, Icon, color, caption]) => <article className="dashboard-stat-card" key={label}><div className="dashboard-stat-heading"><h2>{label}</h2><span className={`dashboard-stat-icon icon-${color}`}><Icon size={20} /></span></div><p className="dashboard-stat-number">{count ?? '—'}</p><p className="dashboard-stat-caption">{caption}</p></article>)}</section><section className="dashboard-status-chart"><div className="dashboard-status-chart-heading"><h2>Complaint overview</h2><p>Current status across all submitted complaints.</p></div><div className="dashboard-status-bars">{statusRows.map((item) => <div className="dashboard-status-row" key={item.status}><span className="dashboard-status-label">{t(item.status)}</span><div className="dashboard-status-track"><span className={`dashboard-status-fill status-${item.status}`} style={{ width: `${data.counts.total ? (item.count / data.counts.total) * 100 : 0}%` }} /></div><strong className="dashboard-status-count">{item.count}</strong></div>)}</div></section>{complaintList('Recent complaints', 'Review current hall complaints and open their details.')}</div></>}
      {activePage === 'dashboard' && <section className="authority-urgent-queue"><div className="recent-complaints-heading"><div><h2>Urgent complaints <UrgencyBadge urgent /></h2><p>{data.counts.urgent_active || 0} active urgent complaint(s), oldest first.</p></div></div>{data.urgent_queue?.length ? <div className="authority-urgent-list">{data.urgent_queue.map((complaint) => <article key={complaint.id}><div><strong>HV-{complaint.id} · {complaint.title}</strong><p>{complaint.student.full_name || complaint.student.username} · submitted {new Date(complaint.created_at).toLocaleString()}</p></div><button type="button" className="complaint-view-button" onClick={() => openComplaint(complaint)}>Review</button></article>)}</div> : <p className="complaint-empty">No active urgent complaints.</p>}</section>}
      {activePage === 'complaints' && complaintList('All complaints', 'Search and filter every hall complaint.')}
      {activePage === 'assignments' && complaintList('Staff assignment', 'Only Pending and In Progress complaints can be assigned or reassigned.', true)}
      {activePage === 'details' && <section className="authority-detail authority-panel"><button type="button" className="dashboard-text-button" onClick={() => navigate(detailsSource)}>← Back to list</button>{!details ? <p role="status">Loading details…</p> : <div className="authority-detail-grid"><article><p className="details-reference">HV-{details.id}</p><h1>{details.title} <UrgencyBadge urgent={details.is_urgent} /></h1><StatusBadge status={details.status} /><p className="details-description">{details.description}</p>{details.is_urgent && <p className="details-urgency-reason"><strong>{t('urgencyReasonDetails')}</strong> {details.urgency_reason}</p>}<dl className="details-information"><div><dt>Location</dt><dd>{details.location}</dd></div><div><dt>Visibility</dt><dd>{details.is_shared ? 'Shared' : 'Private'}</dd></div><div><dt>Student</dt><dd>{details.student.full_name || details.student.username} · {details.student.block} {details.student.room_number}</dd></div></dl><div className="authority-evidence"><h2>Evidence</h2>{details.evidence.length ? details.evidence.map((item) => <a key={item.id} href={`${API}${item.image_url}`} target="_blank" rel="noreferrer">View evidence {item.id}</a>) : <p>No evidence attached.</p>}</div></article><aside><h2>{t('workUpdate')}</h2>{details.status === 'pending' && <button type="button" className="dashboard-primary-button" onClick={() => runWorkflow('start')}>{t('startWork')}</button>}{details.status === 'in_progress' && <form onSubmit={(event) => { event.preventDefault(); runWorkflow('send_for_review', event.currentTarget.resolution_note.value) }}><label>{t('resolutionNote')}<textarea name="resolution_note" rows={4} required maxLength={3000} /></label><button className="dashboard-primary-button">{t('sendForStudentReview')}</button></form>}<h2>{t('assignStaff')}</h2>{locked ? <p className="authority-error">This complaint is {details.status.replace('_', ' ')} and cannot be moved back by assignment.</p> : <form onSubmit={saveAssignment}><label>{t('activeStaff')}<select required value={assignment.staff_id} onChange={(event) => setAssignment({ ...assignment, staff_id: event.target.value })}><option value="">{t('chooseStaff')}</option>{staff.map((member) => <option key={member.id} value={member.id}>{member.full_name || member.username}</option>)}</select></label><label>Priority<select value={assignment.priority} onChange={(event) => setAssignment({ ...assignment, priority: event.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label>Deadline (optional)<input type="datetime-local" value={assignment.deadline} onChange={(event) => setAssignment({ ...assignment, deadline: event.target.value })} /></label><button className="dashboard-primary-button">{t('saveAssignment')}</button></form>}<h2>{t('assignmentHistory')}</h2><ol className="authority-history">{details.assignments.map((item) => <li key={item.id}><strong>{item.assigned_staff}</strong>{item.previous_staff && <span> replaced {item.previous_staff}</span>}<small>{item.priority} priority · {new Date(item.created_at).toLocaleString()}</small></li>)}</ol>{message && <p role="status">{message}</p>}</aside></div>}</section>}
    </main></div>
  </div>
}

export default AuthorityDashboard

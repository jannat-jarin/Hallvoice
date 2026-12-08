import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  ClipboardCheck,
  CheckCircle2,
  LockKeyhole,
  RotateCcw,
  Send,
  Wrench,
  X,
} from 'lucide-react'

import StatusBadge from './StatusBadge'
import UrgencyBadge from './UrgencyBadge'
import { useLanguage } from './LanguageContext'
import './DashboardHome.css'
import './ComplaintDetails.css'

const API = 'http://127.0.0.1:8000'

const STATUS_STEPS = [
  { key: 'workflowSubmitted', icon: Send },
  { key: 'in_progress', icon: Wrench },
  { key: 'awaiting_confirmation', icon: ClipboardCheck },
  { key: 'closed', icon: LockKeyhole },
]

const STATUS_STEP_INDEX = {
  pending: 0,
  in_progress: 1,
  awaiting_confirmation: 2,
  closed: 3,
}

function formatDate(value) {
  return value
    ? new Date(value).toLocaleString('en-GB')
    : 'Not recorded'
}

function ComplaintDetails({ complaint, onBack, onUpdated }) {
  const { t } = useLanguage()
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [actionError, setActionError] = useState('')
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [loadedEvidence, setLoadedEvidence] = useState([])
  const [evidenceErrors, setEvidenceErrors] = useState([])
  const [previewEvidence, setPreviewEvidence] = useState(null)

  const actionLock = useRef(false)
  const reopenDialog = useRef(null)
  const evidenceDialog = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadDetails() {
      setLoading(true)
      setLoadError('')
      setActionError('')
      setMessage('')
      setLoadedEvidence([])
      setEvidenceErrors([])

      try {
        const response = await fetch(
          `${API}/api/complaints/${complaint.id}/`,
          {
            credentials: 'include',
            signal: controller.signal,
          }
        )

        if (!response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Could not load complaint details.')
        }

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not load complaint details.')
        }

        if (!data.complaint || data.complaint.id !== complaint.id) {
          throw new Error('Unexpected complaint response.')
        }

        setDetails(data.complaint)
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadDetails()
    return () => controller.abort()
  }, [complaint.id, reload])

  async function handleReview(action) {
    if (actionLock.current) return

    if (action === 'reopen' && !reason.trim()) {
      setActionError('Please explain why the problem is not fixed.')
      return
    }

    actionLock.current = true
    setSubmitting(true)
    setActionError('')
    setMessage('')

    try {
      const csrfResponse = await fetch(`${API}/api/csrf/`, {
        credentials: 'include',
      })

      if (!csrfResponse.ok) {
        throw new Error('Could not prepare your request.')
      }

      const csrf = await csrfResponse.json()

      const response = await fetch(
        `${API}/api/complaints/${complaint.id}/review/`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrf.csrfToken,
          },
          body: JSON.stringify({
            action,
            reason: action === 'reopen' ? reason.trim() : '',
          }),
        }
      )

      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Could not save your review. Please try again.')
      }

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not save your review.')
      }

      setDetails(data.complaint)
      setMessage(data.message)
      setReason('')
      reopenDialog.current?.close()
      onUpdated?.(data.complaint)
    } catch (error) {
      setActionError(error.message)
    } finally {
      actionLock.current = false
      setSubmitting(false)
    }
  }

  function openReopenDialog() {
    setReason('')
    setActionError('')
    reopenDialog.current?.showModal()
  }

  function openEvidencePreview(evidence) {
    setPreviewEvidence(evidence)
    window.requestAnimationFrame(() => evidenceDialog.current?.showModal())
  }

  const current = details || complaint
  const reviews = details?.reviews || []
  const currentStepIndex = STATUS_STEP_INDEX[current.status] ?? 0
  const hasReopenedReview = reviews.some((review) => review.action === 'reopened')

  return (
    <section className="complaint-details">
      <button
        type="button"
        className="details-back-button"
        onClick={onBack}
        disabled={submitting}
      >
        <ArrowLeft size={18} aria-hidden="true" />
        My Complaints / Back
      </button>

      {loading ? (
        <p role="status">Loading complaint details…</p>
      ) : loadError ? (
        <div className="details-panel">
          <p role="alert">{loadError}</p>
          <button
            type="button"
            className="review-button"
            onClick={() => setReload((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="details-heading">
            <div>
              <div className="details-reference">
                <span>HV-{current.id}</span>
                <StatusBadge status={current.status} />
              </div>
              <h1>{current.title}</h1>
              <UrgencyBadge urgent={current.is_urgent} />
              <p className="details-meta">
                {current.location} ·{' '}
                {current.is_shared
                  ? 'Shared in Hall Issues by opt-in'
                  : 'Private · only you and authorized hall staff'}
              </p>
            </div>
          </div>

          {message && (
            <div className="review-banner" role="status">{message}</div>
          )}

          <section className="details-workflow" aria-labelledby="workflow-title">
            <div>
              <h2 id="workflow-title">{t('workflowProgress')}</h2>
              <p>{t('workflowExplanation')}</p>
            </div>

            <ol>
              {STATUS_STEPS.map((step, index) => {
                const Icon = step.icon
                const isCurrent = index === currentStepIndex
                const isComplete = index < currentStepIndex

                return (
                  <li
                    className={`${isCurrent ? 'is-current' : ''}${isComplete ? ' is-complete' : ''}`}
                    key={step.key}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{t(step.key)}</span>
                  </li>
                )
              })}
            </ol>

            {current.status === 'pending' && hasReopenedReview && (
              <strong className="details-reopened-status">
                {t('reopenedAwaitingReview')}
              </strong>
            )}
          </section>

          {current.status === 'awaiting_confirmation' && (
            <div className="review-banner">
              <CheckCircle2 size={21} aria-hidden="true" />
              <div>
                <strong>The repair is ready for review</strong>
                <p>
                  {current.is_owner
                    ? 'Check the completed work. Confirm only if the problem is fixed, or reopen the same complaint with a reason.'
                    : 'The reporting student will verify the completed work.'}
                </p>
              </div>
            </div>
          )}

          {current.status === 'closed' && (
            <div className="review-banner">
              <CheckCircle2 size={21} aria-hidden="true" />
              <div>
                <strong>Resolution confirmed</strong>
                <p>
                  This complaint is closed.
                  {current.confirmed_at && (
                    <> Confirmed on {formatDate(current.confirmed_at)}.</>
                  )}
                </p>
              </div>
            </div>
          )}

          <div className="details-grid">
            <div className="details-main">
              <article className="details-panel">
                <h2>Complaint information</h2>

                <p className="details-description">
                  {current.description}
                </p>
                {current.is_urgent && current.urgency_reason && <p className="details-urgency-reason"><strong>Urgency reason:</strong> {current.urgency_reason}</p>}

                <dl className="details-information">
                  <div>
                    <dt>Category</dt>
                    <dd>{current.category}</dd>
                  </div>
                  <div>
                    <dt>
                      <MapPin size={15} aria-hidden="true" />
                      Location
                    </dt>
                    <dd>{current.location}</dd>
                  </div>
                  <div>
                    <dt>Visibility</dt>
                    <dd>
                      {current.is_shared ? 'Shared area · opted in' : 'Private'}
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <CalendarDays size={15} aria-hidden="true" />
                      Submitted
                    </dt>
                    <dd>{formatDate(current.created_at)}</dd>
                  </div>
                </dl>

                <div className="submitted-evidence">
                  <h3>Submitted evidence</h3>

                  {current.evidence?.length === 0 && (
                    <p className="evidence-empty">No image attached</p>
                  )}

                  {current.evidence?.length > 0 && (
                    <div className="evidence-images">
                      {current.evidence.map((evidence) => {
                        if (evidenceErrors.includes(evidence.id)) {
                          return (
                            <p className="evidence-error" role="alert" key={evidence.id}>
                              Evidence image could not be loaded.
                            </p>
                          )
                        }

                        return (
                          <button
                            type="button"
                            className="evidence-image"
                            key={evidence.id}
                            aria-label={t('openEvidencePreview')}
                            onClick={() => openEvidencePreview(evidence)}
                          >
                            {!loadedEvidence.includes(evidence.id) && (
                              <p className="evidence-loading" role="status">
                                Loading image…
                              </p>
                            )}
                            <img
                              src={`${API}${evidence.image_url}`}
                              alt={`Submitted evidence for ${current.title}`}
                              onLoad={() => {
                                setLoadedEvidence((previous) => [...previous, evidence.id])
                              }}
                              onError={() => {
                                setEvidenceErrors((previous) => [...previous, evidence.id])
                              }}
                            />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </article>

              {current.is_owner && (
                <article className="details-panel">
                  <h2>Maintenance completion note</h2>

                  {current.resolution_note ? (
                    <>
                      <p className="details-description">
                        {current.resolution_note}
                      </p>
                      <p className="details-meta">
                        Completion recorded: {formatDate(current.resolved_at)}
                      </p>
                    </>
                  ) : (
                    <p className="details-status-note">
                      Maintenance has not submitted a completion note yet.
                    </p>
                  )}

                  {current.can_review && (
                    <>
                      <p className="details-status-note">
                        Check the repair before confirming. Reopening returns
                        the complaint for authority review.
                      </p>

                      <div className="review-actions">
                        <button
                          type="button"
                          className="review-button review-primary"
                          disabled={submitting || !current.resolution_note?.trim()}
                          onClick={() => handleReview('confirm')}
                        >
                          <CheckCircle2 size={17} aria-hidden="true" />
                          {submitting ? 'Saving…' : 'Confirm Resolution'}
                        </button>

                        <button
                          type="button"
                          className="review-button"
                          disabled={submitting || !current.resolution_note?.trim()}
                          onClick={openReopenDialog}
                        >
                          <RotateCcw size={17} aria-hidden="true" />
                          Reopen Complaint
                        </button>
                      </div>
                    </>
                  )}

                  {actionError && (
                    <p className="review-error" role="alert">{actionError}</p>
                  )}
                </article>
              )}
            </div>

            <div className="details-main">
              <aside className="details-panel">
                <h2>Current status</h2>
                <StatusBadge status={current.status} />

                <p className="details-status-note">
                  {current.status === 'pending' &&
                    'Waiting for hall authority review. A new assignment or deadline is not confirmed until that review.'}
                  {current.status === 'in_progress' &&
                    'Maintenance work is in progress.'}
                  {current.status === 'awaiting_confirmation' &&
                    'Maintenance has reported completion. Student confirmation is required to close the complaint.'}
                  {current.status === 'closed' &&
                    'The reporting student confirmed the resolution.'}
                </p>
              </aside>

              {current.is_owner && (
                <aside className="details-panel">
                  <h2>Progress history</h2>

                  <ol className="review-history">
                    {reviews.map((review) => (
                      <li key={review.id}>
                        <strong>
                          {review.action === 'confirmed'
                            ? 'Resolution confirmed · Closed'
                            : 'Complaint reopened · Pending'}
                        </strong>
                        <small>{formatDate(review.created_at)}</small>

                        {review.reason && (
                          <p>{review.reason}</p>
                        )}

                        {review.resolution_note && (
                          <details>
                            <summary>Completion note at this review</summary>
                            <p>{review.resolution_note}</p>
                          </details>
                        )}
                      </li>
                    ))}

                    <li>
                      <strong>Complaint submitted</strong>
                      <small>{formatDate(current.created_at)}</small>
                    </li>
                  </ol>
                </aside>
              )}
            </div>
          </div>

          <dialog
            ref={reopenDialog}
            className="review-dialog"
            aria-labelledby="reopen-title"
            onCancel={(event) => {
              if (actionLock.current) event.preventDefault()
            }}
          >
            <h2 id="reopen-title">Reopen complaint</h2>
            <p className="details-meta">HV-{current.id}</p>
            <h3>{current.title}</h3>

            <p>
              If the problem is not fixed, tell us what is still wrong.
              The same complaint and its previous review records will remain.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                handleReview('reopen')
              }}
            >
              <label htmlFor="reopen-reason">Reason for reopening *</label>
              <textarea
                id="reopen-reason"
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value)
                  setActionError('')
                }}
                rows={5}
                maxLength={3000}
                required
                disabled={submitting}
                autoFocus
              />

              <p className="details-meta">
                A new assignment or deadline requires hall authority review.
              </p>

              {actionError && (
                <p className="review-error" role="alert">{actionError}</p>
              )}

              <div className="review-actions">
                <button
                  type="button"
                  className="review-button"
                  disabled={submitting}
                  onClick={() => reopenDialog.current?.close()}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="review-button review-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving…' : 'Reopen'}
                </button>
              </div>
            </form>
          </dialog>

          <dialog
            ref={evidenceDialog}
            className="evidence-preview-dialog"
            aria-labelledby="evidence-preview-title"
            onClose={() => setPreviewEvidence(null)}
          >
            <div className="evidence-preview-heading">
              <h2 id="evidence-preview-title">{t('evidencePreview')}</h2>
              <button
                type="button"
                aria-label={t('closePreview')}
                onClick={() => evidenceDialog.current?.close()}
                autoFocus
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            {previewEvidence && (
              <img
                src={`${API}${previewEvidence.image_url}`}
                alt={`Submitted evidence for ${current.title}`}
              />
            )}
          </dialog>
        </>
      )}
    </section>
  )
}

export default ComplaintDetails

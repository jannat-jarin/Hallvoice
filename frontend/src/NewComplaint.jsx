import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  ClipboardList,
  Droplets,
  Ellipsis,
  ImagePlus,
  Info,
  Send,
  ShieldAlert,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import { useLanguage } from './LanguageContext'
import './NewComplaint.css'


const CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Water supply',
  'Facilities',
  'Safety',
  'Other',
]

const CATEGORY_ICONS = {
  Electrical: Zap,
  Plumbing: Wrench,
  'Water supply': Droplets,
  Facilities: Building2,
  Safety: ShieldAlert,
  Other: Ellipsis,
}

function NewComplaint({
  form,
  submitting,
  formError,
  fieldErrors,
  onFieldChange,
  onEvidenceChange,
  onRemoveEvidence,
  onSubmit,
  onCancel,
}) {
  const { t } = useLanguage()
  const [previews, setPreviews] = useState([])
  const previewsRef = useRef([])
  const CategoryIcon = CATEGORY_ICONS[form.category]

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((preview) => URL.revokeObjectURL(preview.url))
    }
  }, [])

  function handleEvidenceInput(event) {
    const selected = Array.from(event.target.files)
      .slice(0, 3 - form.evidence.length)
      .map((image) => ({
        name: image.name,
        url: URL.createObjectURL(image),
      }))

    setPreviews((previous) => {
      const next = [...previous, ...selected]
      previewsRef.current = next
      return next
    })
    onEvidenceChange(event)
    event.target.value = ''
  }

  function handleEvidenceRemove(index) {
    setPreviews((previous) => {
      const removed = previous[index]
      if (removed) URL.revokeObjectURL(removed.url)
      const next = previous.filter((item, itemIndex) => itemIndex !== index)
      previewsRef.current = next
      return next
    })
    onRemoveEvidence(index)
  }

  function getError(field) {
    const errors = fieldErrors[field]
    return Array.isArray(errors) ? errors.join(' ') : errors || ''
  }

  function errorProps(field) {
    return {
      'aria-invalid': getError(field) ? true : undefined,
      'aria-describedby': getError(field) ? `new-${field}-error` : undefined,
    }
  }

  return (
    <section className="new-complaint">
      <div className="nc-heading">
        <span className="nc-eyebrow">STUDENT PORTAL</span>
        <h1>New Complaint</h1>
        <p>Tell us what needs attention. We’ll help you track it.</p>
      </div>

      <div className="nc-layout">
        <form className="nc-form" onSubmit={onSubmit}>
          <fieldset disabled={submitting}>
            <legend>
              <ClipboardList size={20} aria-hidden="true" />
              Complaint details
            </legend>

            <p className="nc-intro">
              All fields are required.
            </p>

            <div className="nc-field">
              <label htmlFor="new-title">Complaint title</label>
              <input
                id="new-title"
                name="title"
                value={form.title}
                onChange={onFieldChange}
                placeholder="e.g. Study room light is not working"
                maxLength={200}
                required
                {...errorProps('title')}
              />
              {getError('title') && (
                <p id="new-title-error" className="nc-error">
                  {getError('title')}
                </p>
              )}
            </div>

            <div className="nc-field">
              <div className="nc-label-row">
                <label htmlFor="new-description">Description</label>
                <span>{form.description.length} characters</span>
              </div>

              <textarea
                id="new-description"
                name="description"
                value={form.description}
                onChange={onFieldChange}
                placeholder="Describe the problem and when you noticed it."
                rows={6}
                required
                {...errorProps('description')}
              />
              {getError('description') && (
                <p id="new-description-error" className="nc-error">
                  {getError('description')}
                </p>
              )}
            </div>

            <div className="nc-field-row">
              <div className="nc-field">
                <label htmlFor="new-category">Category</label>
                <div className="nc-category-select">
                  <select
                    id="new-category"
                    name="category"
                    value={form.category}
                    onChange={onFieldChange}
                    required
                    {...errorProps('category')}
                  >
                    <option value="">Select a category</option>
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  {CategoryIcon && (
                    <span
                      className="nc-category-icon"
                      role="img"
                      aria-label={t('selectedCategory', { category: form.category })}
                    >
                      <CategoryIcon size={19} aria-hidden="true" />
                    </span>
                  )}
                </div>
                {getError('category') && (
                  <p id="new-category-error" className="nc-error">
                    {getError('category')}
                  </p>
                )}
              </div>

              <div className="nc-field">
                <label htmlFor="new-location">Location</label>
                <input
                  id="new-location"
                  name="location"
                  value={form.location}
                  onChange={onFieldChange}
                  placeholder="e.g. Block A, Room 626"
                  maxLength={200}
                  required
                  {...errorProps('location')}
                />
                {getError('location') && (
                  <p id="new-location-error" className="nc-error">
                    {getError('location')}
                  </p>
                )}
              </div>
            </div>
            <div className="nc-field nc-evidence-field">
              <div className="nc-label-row">
                <label htmlFor="new-evidence">Images (optional)</label>
                <span>{form.evidence.length} of 3 uploaded</span>
              </div>

              <div className="nc-evidence-picker">
                <ImagePlus size={20} aria-hidden="true" />
                <label htmlFor="new-evidence">Choose images</label>
                <p>JPG or PNG, up to 3 images, 5 MB each.</p>
                <input
                  id="new-evidence"
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  disabled={form.evidence.length >= 3}
                  onChange={handleEvidenceInput}
                  {...errorProps('evidence')}
                />
              </div>

              {previews.length > 0 && (
                <div className="nc-evidence-list">
                  {previews.map((preview, index) => (
                    <div className="nc-evidence-preview" key={preview.url}>
                      <img src={preview.url} alt={`Selected image: ${preview.name}`} />
                      <span>{preview.name}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${preview.name}`}
                        onClick={() => handleEvidenceRemove(index)}
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {getError('evidence') && (
                <p id="new-evidence-error" className="nc-error">
                  {getError('evidence')}
                </p>
              )}
            </div>
            <div className="nc-urgency">
              <label htmlFor="new-is-urgent">
                <input id="new-is-urgent" type="checkbox" name="is_urgent" checked={form.is_urgent} onChange={onFieldChange} />
                <span>{t('urgent')} {t('urgencyLabel').toLowerCase()}</span>
              </label>
              <p>{t('urgencyHelp')}</p>
              {form.is_urgent && <div className="nc-field"><label htmlFor="new-urgency-reason">{t('urgencyReason')} *</label><textarea id="new-urgency-reason" name="urgency_reason" value={form.urgency_reason} onChange={onFieldChange} rows={3} maxLength={1000} required {...errorProps('urgency_reason')} />{getError('urgency_reason') && <p className="nc-error">{getError('urgency_reason')}</p>}</div>}
            </div>
            <div className="nc-sharing">
  <label htmlFor="new-is-shared">
    <input
      id="new-is-shared"
      type="checkbox"
      name="is_shared"
      checked={form.is_shared}
      onChange={onFieldChange}
      aria-describedby="new-sharing-help"
    />

    <span>Share this common-area issue with other students</span>
  </label>

  <p id="new-sharing-help">
    Only share common-area problems. The title, description and
    location and attached images will be visible to other students. Do not include
    names, student IDs, phone numbers or private room information.
  </p>
</div>
            <div className="nc-actions">
              <button
                type="button"
                className="nc-cancel"
                onClick={onCancel}
              >
                Cancel
              </button>

              <button type="submit" className="nc-submit">
                <Send size={17} aria-hidden="true" />
                {submitting ? 'Submitting…' : 'Submit complaint'}
              </button>
            </div>
          </fieldset>

          {formError && (
            <div className="nc-error-box" role="alert">
              {formError}
            </div>
          )}

          {getError('__all__') && (
            <p className="nc-error" role="alert">
              {getError('__all__')}
            </p>
          )}

          {submitting && (
            <p className="nc-progress" role="status">
              Submitting your complaint. Please wait.
            </p>
          )}
        </form>

        <aside className="nc-guide" aria-label="Submission guidance">
          <div className="nc-guide-title">
            <Info size={20} aria-hidden="true" />
            <h2>Before you submit</h2>
          </div>

          <ul>
            <li>Use a short, clear title.</li>
            <li>Include the exact room, floor or common area.</li>
            <li>Describe one issue per complaint.</li>
          </ul>

          <div className="nc-guide-next">
            <h3>What happens next?</h3>
            <p>
              Your complaint starts as Pending. Follow its status
              from My Complaints after submitting.
            </p>
          </div>
        </aside>
      </div>
    </section>
  )
}

export default NewComplaint

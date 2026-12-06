import { ClipboardList, Info, Send } from 'lucide-react'
import './NewComplaint.css'


const CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Water supply',
  'Facilities',
  'Safety',
  'Other',
]

function NewComplaint({
  form,
  submitting,
  formError,
  fieldErrors,
  onFieldChange,
  onSubmit,
  onCancel,
}) {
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
    location will be visible to other students. Do not include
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
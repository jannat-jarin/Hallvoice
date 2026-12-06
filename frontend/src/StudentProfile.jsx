import { useEffect, useRef, useState } from 'react'
import { LockKeyhole, UserRound } from 'lucide-react'
import './StudentProfile.css'

const API = 'http://127.0.0.1:8000'

const EMPTY_PASSWORD = {
  current_password: '',
  new_password: '',
  confirm_password: '',
}

async function sendProfileRequest(path, payload) {
  const csrfResponse = await fetch(`${API}/api/csrf/`, {
    credentials: 'include',
  })

  if (!csrfResponse.ok) {
    throw new Error('Could not prepare your request.')
  }

  const csrf = await csrfResponse.json()

  const response = await fetch(`${API}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrf.csrfToken,
    },
    body: JSON.stringify(payload),
  })

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Request failed. Please try again.')
  }

  const data = await response.json()

  if (!response.ok) {
    const error = new Error(data.message || 'Could not save changes.')
    error.fields = data.errors || {}
    throw error
  }

  return data
}

function StudentProfile({ onProfileUpdated }) {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  const [passwordOpen, setPasswordOpen] = useState(false)
  const [passwordForm, setPasswordForm] = useState({ ...EMPTY_PASSWORD })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  const saveLock = useRef(false)
  const passwordLock = useRef(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadProfile() {
      setLoading(true)
      setLoadError('')

      try {
        const response = await fetch(`${API}/api/profile/`, {
          credentials: 'include',
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? 'Please log in again.'
              : 'Could not load your profile.'
          )
        }

        const data = await response.json()

        if (!data.profile || typeof data.profile.username !== 'string') {
          throw new Error('Unexpected profile response.')
        }

        setProfile(data.profile)
        setForm(data.profile)
      } catch (error) {
        if (controller.signal.aborted) return
        setLoadError(error.message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadProfile()
    return () => controller.abort()
  }, [reload])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({ ...previous, [name]: value }))
    setErrors((previous) => ({ ...previous, [name]: [] }))
    setMessage('')
    setSaveError('')
  }

  async function handleSave(event) {
    event.preventDefault()
    if (saveLock.current) return

    saveLock.current = true
    setSaving(true)
    setErrors({})
    setMessage('')
    setSaveError('')

    try {
      const data = await sendProfileRequest('/api/profile/', {
        full_name: form.full_name,
        email: form.email,
        block: form.block,
        room_number: form.room_number,
      })

      setProfile(data.profile)
      setForm(data.profile)
      setMessage(data.message)
      onProfileUpdated?.(data.profile)
    } catch (error) {
      setErrors(error.fields || {})
      setSaveError(error.message)
    } finally {
      saveLock.current = false
      setSaving(false)
    }
  }

  function handleCancel() {
    setForm({ ...profile })
    setErrors({})
    setSaveError('')
    setMessage('')
  }

  function handlePasswordChange(event) {
    const { name, value } = event.target

    setPasswordForm((previous) => ({ ...previous, [name]: value }))
    setPasswordErrors((previous) => ({ ...previous, [name]: [] }))
    setPasswordError('')
    setPasswordMessage('')
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    if (passwordLock.current) return

    setPasswordErrors({})
    setPasswordError('')
    setPasswordMessage('')

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordErrors({
        confirm_password: ['Passwords do not match.'],
      })
      return
    }

    passwordLock.current = true
    setChangingPassword(true)

    try {
      const data = await sendProfileRequest(
        '/api/password/change/',
        passwordForm
      )

      setPasswordForm({ ...EMPTY_PASSWORD })
      setPasswordOpen(false)
      setPasswordMessage(data.message)
    } catch (error) {
      setPasswordErrors(error.fields || {})
      setPasswordError(error.message)
    } finally {
      passwordLock.current = false
      setChangingPassword(false)
    }
  }

  function errorText(source, name) {
    const value = source[name]
    return Array.isArray(value) ? value.join(' ') : value || ''
  }

  if (loading) {
    return <p role="status">Loading your profile…</p>
  }

  if (loadError) {
    return (
      <section className="student-profile">
        <h1>Profile</h1>
        <p role="alert">{loadError}</p>
        <button
          type="button"
          className="sp-button"
          onClick={() => setReload((value) => value + 1)}
        >
          Try again
        </button>
      </section>
    )
  }

  const profileFields = [
    {
      name: 'full_name',
      label: 'Full name',
      autoComplete: 'name',
      maxLength: 150,
    },
    {
      name: 'email',
      label: 'Email',
      type: 'email',
      autoComplete: 'email',
      maxLength: 254,
    },
    { name: 'block', label: 'Block', maxLength: 50 },
    { name: 'room_number', label: 'Room number', maxLength: 30 },
  ]

  const passwordFields = [
    { name: 'current_password', label: 'Current password' },
    { name: 'new_password', label: 'New password' },
    { name: 'confirm_password', label: 'Confirm new password' },
  ]

  return (
    <section className="student-profile">
      <h1>Profile</h1>
      <p className="sp-subtitle">
        Keep your student and room information up to date.
      </p>

      <div className="sp-layout">
        <div className="sp-main">
          <section className="sp-card">
            <h2>Personal information</h2>

            <div className="sp-person">
              <span className="sp-avatar" aria-hidden="true">
                {(profile.full_name || profile.username).charAt(0).toUpperCase()}
              </span>
              <div>
                <strong>{profile.full_name || profile.username}</strong>
                <p>Student · GANATANTRA Hall</p>
              </div>
            </div>

            <form onSubmit={handleSave}>
              <fieldset disabled={saving}>
                <legend className="sp-sr-only">Personal information</legend>

                <div className="sp-fields">
                  {profileFields.map((field) => (
                    <div
                      className={`sp-field ${
                        field.name === 'full_name' || field.name === 'email'
                          ? 'sp-wide'
                          : ''
                      }`}
                      key={field.name}
                    >
                      <label htmlFor={`profile-${field.name}`}>
                        {field.label}
                      </label>
                      <input
                        id={`profile-${field.name}`}
                        name={field.name}
                        type={field.type || 'text'}
                        value={form[field.name] || ''}
                        onChange={handleChange}
                        autoComplete={field.autoComplete}
                        maxLength={field.maxLength}
                        required
                        aria-invalid={errorText(errors, field.name) ? true : undefined}
                        aria-describedby={
                          errorText(errors, field.name)
                            ? `profile-${field.name}-error`
                            : undefined
                        }
                      />
                      {errorText(errors, field.name) && (
                        <p
                          id={`profile-${field.name}-error`}
                          className="sp-error"
                        >
                          {errorText(errors, field.name)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="sp-actions">
                  <button
                    type="button"
                    className="sp-button"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="sp-button sp-primary">
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </fieldset>

              {saveError && <p className="sp-error" role="alert">{saveError}</p>}
              {message && <p className="sp-success" role="status">{message}</p>}
            </form>
          </section>

          <section className="sp-card">
            <h2>Password &amp; security</h2>

            <div className="sp-security">
              <LockKeyhole size={21} aria-hidden="true" />
              <div>
                <strong>Change your password</strong>
                <p>Use a unique password to protect your account.</p>
              </div>

              {!passwordOpen && (
                <button
                  type="button"
                  className="sp-button"
                  onClick={() => {
                    setPasswordOpen(true)
                    setPasswordMessage('')
                    setPasswordError('')
                  }}
                >
                  Change password
                </button>
              )}
            </div>

            {passwordOpen && (
              <form className="sp-password-form" onSubmit={handlePasswordSubmit}>
                <fieldset disabled={changingPassword}>
                  <legend className="sp-sr-only">Change password</legend>

                  {passwordFields.map((field) => (
                    <div className="sp-field" key={field.name}>
                      <label htmlFor={`profile-${field.name}`}>
                        {field.label}
                      </label>
                      <input
                        id={`profile-${field.name}`}
                        name={field.name}
                        type="password"
                        value={passwordForm[field.name]}
                        onChange={handlePasswordChange}
                        autoComplete={
                          field.name === 'current_password'
                            ? 'current-password'
                            : 'new-password'
                        }
                        required
                        aria-invalid={
                          errorText(passwordErrors, field.name) ? true : undefined
                        }
                        aria-describedby={
                          errorText(passwordErrors, field.name)
                            ? `profile-${field.name}-error`
                            : undefined
                        }
                      />
                      {errorText(passwordErrors, field.name) && (
                        <p
                          id={`profile-${field.name}-error`}
                          className="sp-error"
                        >
                          {errorText(passwordErrors, field.name)}
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="sp-actions">
                    <button
                      type="button"
                      className="sp-button"
                      onClick={() => {
                        setPasswordOpen(false)
                        setPasswordForm({ ...EMPTY_PASSWORD })
                        setPasswordErrors({})
                        setPasswordError('')
                      }}
                    >
                      Cancel
                    </button>

                    <button type="submit" className="sp-button sp-primary">
                      {changingPassword ? 'Updating…' : 'Update password'}
                    </button>
                  </div>
                </fieldset>

                {passwordError && (
                  <p className="sp-error" role="alert">{passwordError}</p>
                )}
              </form>
            )}

            {passwordMessage && (
              <p className="sp-success" role="status">{passwordMessage}</p>
            )}
          </section>
        </div>

        <aside className="sp-card sp-account">
          <h2>
            <UserRound size={18} aria-hidden="true" />
            Account information
          </h2>

          <dl>
            <div>
              <dt>Student ID</dt>
              <dd>{profile.username}</dd>
            </div>
            <div>
              <dt>Account type</dt>
              <dd>Student</dd>
            </div>
            <div>
              <dt>Hall</dt>
              <dd>GANATANTRA Hall</dd>
            </div>
            <div>
              <dt>Portal language</dt>
              <dd>English</dd>
            </div>
          </dl>

          <p>
            For a hall or student ID correction, contact the hall office.
            Account roles cannot be changed here.
          </p>
        </aside>
      </div>
    </section>
  )
}

export default StudentProfile

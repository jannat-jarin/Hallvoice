import { useState } from 'react'
import { ArrowLeft, ChartNoAxesColumnIncreasing } from 'lucide-react'
import './StudentRegistration.css'

import {
  ChartNoAxesColumnIncreasing,
  Info,
  Eye,
  EyeOff,
} from 'lucide-react'

const API = 'http://127.0.0.1:8000'

const EMPTY_FORM = {
  first_name: '',
  username: '',
  email: '',
  block: '',
  room_number: '',
  password: '',
  confirm_password: '',
}

function StudentRegistration({ onBack, onRegistered }) {
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))

    setErrors((previous) => ({
      ...previous,
      [name]: [],
    }))

    setMessage('')
  }

  function fieldError(name) {
    const value = errors[name]
    return Array.isArray(value) ? value.join(' ') : value || ''
  }

  async function handleRegister(event) {
    event.preventDefault()
    if (submitting) return

    setErrors({})
    setMessage('')

    if (form.password !== form.confirm_password) {
      setErrors({
        confirm_password: ['Passwords do not match.'],
      })
      return
    }

    setSubmitting(true)

    try {
      const csrfResponse = await fetch(`${API}/api/csrf/`, {
        credentials: 'include',
      })

      if (!csrfResponse.ok) {
        throw new Error('Could not prepare registration. Please try again.')
      }

      const csrf = await csrfResponse.json()

      const response = await fetch(`${API}/api/register/`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrf.csrfToken,
        },
        body: JSON.stringify(form),
      })

      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Registration failed. Please try again.')
      }

      const data = await response.json()

      if (!response.ok) {
        setErrors(data.errors || {})
        throw new Error(data.message || 'Could not create your account.')
      }

      setForm({ ...EMPTY_FORM })
      onRegistered(data.username, data.message)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const fields = [
    {
      name: 'first_name',
      label: 'Name',
      placeholder: 'Enter your name',
      autoComplete: 'given-name',
      maxLength: 150,
    },
    {
      name: 'username',
      label: 'User ID',
      placeholder: 'Choose a unique user ID',
      autoComplete: 'username',
      maxLength: 150,
    },
    {
      name: 'email',
      label: 'Email',
      placeholder: 'Enter your email address',
      autoComplete: 'email',
      type: 'email',
      maxLength: 254,
    },
    {
      name: 'password',
      label: 'Password',
      placeholder: 'Create a strong password',
      autoComplete: 'new-password',
      type: showPassword ? 'text' : 'password',
    },
    {
      name: 'confirm_password',
      label: 'Confirm password',
      placeholder: 'Enter the same password again',
      autoComplete: 'new-password',
      type: showPassword ? 'text' : 'password',
    },
  ]

  return (
    <main className="registration-page">
      <section className="registration-card">
        <button
          type="button"
          className="registration-back"
          onClick={onBack}
          disabled={submitting}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Back to login
        </button>

        <div className="registration-brand">
          <span aria-hidden="true">
            <ChartNoAxesColumnIncreasing size={25} />
          </span>
          HallVoice
        </div>

        <h1>Create your student account</h1>
        <p className="registration-subtitle">
          Report hall concerns and follow their progress.
        </p>

        <form onSubmit={handleRegister}>
          <fieldset disabled={submitting}>
            <legend className="registration-legend">
              Student registration
            </legend>

            {fields.map((field) => (
              <div className="registration-field" key={field.name}>
                <label htmlFor={`register-${field.name}`}>
                  {field.label}
                </label>

                <input
                  id={`register-${field.name}`}
                  name={field.name}
                  type={field.type || 'text'}
                  value={form[field.name]}
                  onChange={handleChange}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  maxLength={field.maxLength}
                  required
                  aria-invalid={fieldError(field.name) ? true : undefined}
                  aria-describedby={
                    fieldError(field.name)
                      ? `register-${field.name}-error`
                      : undefined
                  }
                />

                {fieldError(field.name) && (
                  <p
                    id={`register-${field.name}-error`}
                    className="registration-error"
                  >
                    {fieldError(field.name)}
                  </p>
                )}
              </div>
            ))}

            <label className="registration-show">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(event) => setShowPassword(event.target.checked)}
              />
              Show passwords
            </label>

            <p className="registration-hint">
              Use a strong password with at least 8 characters.
              Avoid common passwords and personal information.
            </p>

            <button type="submit" className="registration-submit">
              {submitting ? 'Creating account…' : 'Create student account'}
            </button>
          </fieldset>

          {message && (
            <p className="registration-error" role="alert">
              {message}
            </p>
          )}

          {fieldError('non_field_errors') && (
            <p className="registration-error" role="alert">
              {fieldError('non_field_errors')}
            </p>
          )}

          {submitting && (
            <p role="status">Creating your account. Please wait.</p>
          )}
        </form>
      </section>
    </main>
  )
}

export default StudentRegistration
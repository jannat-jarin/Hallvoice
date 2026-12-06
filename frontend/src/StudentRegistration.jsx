import { useState } from 'react'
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
  const [showPassword, setShowPassword] = useState({
  password: false,
  confirm_password: false,
})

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
    name: 'full_name',
    label: 'Full name',
    placeholder: 'e.g. Jarin',
    autoComplete: 'name',
    maxLength: 150,
  },
  {
    name: 'username',
    label: 'Student ID',
    placeholder: 'e.g. 230119',
    autoComplete: 'username',
    maxLength: 150,
  },
  {
    name: 'email',
    label: 'Email',
    placeholder: 'e.g. jarin@example.edu',
    autoComplete: 'email',
    type: 'email',
    maxLength: 254,
  },
  {
    name: 'hall',
    label: 'Hall',
    readOnly: true,
  },
  {
    name: 'block',
    label: 'Block',
    placeholder: 'Enter your block',
    maxLength: 50,
  },
  {
    name: 'room_number',
    label: 'Room number',
    placeholder: 'e.g. 626',
    maxLength: 30,
  },
  {
    name: 'password',
    label: 'Password',
    placeholder: 'Create a password',
    autoComplete: 'new-password',
  },
  {
    name: 'confirm_password',
    label: 'Confirm password',
    placeholder: 'Re-enter your password',
    autoComplete: 'new-password',
  },
]

 return (
  <main className="registration-page">
    <header className="registration-topbar">
      <div className="registration-brand">
        <span aria-hidden="true">
          <ChartNoAxesColumnIncreasing size={24} />
        </span>
        HallVoice
      </div>

      <div className="registration-language" aria-label="Language">
        <span>EN / বাংলা</span>
      </div>
    </header>

    <section className="registration-card">
      <p className="registration-eyebrow">
        GANATANTRA HALL · STUDENT REGISTRATION
      </p>

      <h1>Create your student account</h1>

      <p className="registration-subtitle">
        Report hall concerns and follow every update in one place.
      </p>

      <div className="registration-info">
        <Info size={17} aria-hidden="true" />
        <p>
          Public registration creates Student accounts only.
          Enter your own details.
        </p>
      </div>

      <form onSubmit={handleRegister}>
        <fieldset disabled={submitting}>
          <legend className="registration-sr-only">
            Student account details
          </legend>

          <div className="registration-grid">
            {fields.map((field) => {
              const isPassword =
                field.name === 'password' ||
                field.name === 'confirm_password'

              return (
                <div className="registration-field" key={field.name}>
                  <label htmlFor={`register-${field.name}`}>
                    {field.label} *
                  </label>

                  <div className="registration-input-wrap">
                    <input
                      id={`register-${field.name}`}
                      name={field.name}
                      type={
                        isPassword
                          ? showPassword[field.name] ? 'text' : 'password'
                          : field.type || 'text'
                      }
                      value={
                        field.readOnly
                          ? 'GANATANTRA Hall'
                          : form[field.name]
                      }
                      readOnly={field.readOnly}
                      onChange={field.readOnly ? undefined : handleChange}
                      placeholder={field.placeholder}
                      autoComplete={field.autoComplete}
                      maxLength={field.maxLength}
                      required={!field.readOnly}
                      className={isPassword ? 'has-eye' : undefined}
                      aria-invalid={
                        fieldError(field.name) ? true : undefined
                      }
                      aria-describedby={
                        fieldError(field.name)
                          ? `register-${field.name}-error`
                          : undefined
                      }
                    />

                    {isPassword && (
                      <button
                        type="button"
                        className="registration-eye"
                        aria-label={
                          showPassword[field.name]
                            ? `Hide ${field.label.toLowerCase()}`
                            : `Show ${field.label.toLowerCase()}`
                        }
                        aria-pressed={showPassword[field.name]}
                        onClick={() =>
                          setShowPassword((previous) => ({
                            ...previous,
                            [field.name]: !previous[field.name],
                          }))
                        }
                      >
                        {showPassword[field.name]
                          ? <EyeOff size={17} />
                          : <Eye size={17} />}
                      </button>
                    )}
                  </div>

                  {fieldError(field.name) && (
                    <p
                      id={`register-${field.name}-error`}
                      className="registration-error"
                    >
                      {fieldError(field.name)}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <p className="registration-hint">
            Use at least 8 characters. Avoid common passwords
            and personal information.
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

      <button
        type="button"
        className="registration-login"
        onClick={onBack}
        disabled={submitting}
      >
        Already have an account? Log in
      </button>
    </section>
  </main>
)
}

export default StudentRegistration
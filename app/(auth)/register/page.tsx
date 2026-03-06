'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const PROFILE_COLORS = [
  { color: '#e6d54f', label: 'Yellow' },
  { color: '#ff6b9d', label: 'Pink' },
  { color: '#4ecdc4', label: 'Cyan' },
  { color: '#95e1d3', label: 'Mint' },
  { color: '#ffa94d', label: 'Orange' },
  { color: '#a29bfe', label: 'Purple' },
  { color: '#ff6b6b', label: 'Red' },
  { color: '#6c5ce7', label: 'Blue' },
]

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Toronto', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Tokyo', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore',
  'Australia/Sydney', 'Pacific/Auckland',
]

interface FormErrors {
  email?: string
  password?: string
  confirmPassword?: string
  nickname?: string
  terms?: string
}

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    nickname: '',
    birthday: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York',
    profileColor: '#e6d54f',
    terms: false,
  })
  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const validate = () => {
    const newErrors: FormErrors = {}
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(form.email)) newErrors.email = 'Invalid email format'

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/
    if (!passwordRegex.test(form.password)) {
      newErrors.password = 'Password must be at least 8 characters with uppercase, lowercase, and number'
    }

    if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    const nicknameRegex = /^[\w\s-]{2,20}$/
    if (!nicknameRegex.test(form.nickname)) {
      newErrors.nickname = 'Nickname must be 2-20 characters (letters, numbers, spaces, hyphens)'
    }

    if (!form.terms) newErrors.terms = 'You must accept the terms'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setServerError('')

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          nickname: form.nickname,
          birthday: form.birthday || null,
          timezone: form.timezone,
          profileColor: form.profileColor,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setServerError(data.error || 'Registration failed')
      } else {
        router.push('/login?registered=true')
      }
    } catch (err) {
      setServerError('Network error, please try again')
    } finally {
      setLoading(false)
    }
  }

  const handleBlur = (field: string) => {
    validate()
  }

  const isValid = !Object.keys(errors).length && form.email && form.password && form.nickname && form.terms

  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Scripture Banner */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center h-8"
        style={{ background: 'rgba(0,0,0,0.95)', borderBottom: '1px solid #1a1a1a' }}>
        <span className="scripture-banner text-[#fff9d4] text-base sm:text-lg">
          The Lord is my shepherd.
          <span className="text-[0.6rem] italic ml-2 opacity-70 hidden sm:inline"> Psalm 23:1</span>
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center pt-8 px-4 py-8">
        <div className="w-full max-w-lg">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[#e6d54f] uppercase tracking-widest mb-2">
              Create Account
            </h1>
            <p className="text-[#888] text-sm">Start managing your life</p>
          </div>

          <div className="bg-[#1a1a1a] border-2 border-[#333] rounded-xl p-8">
            {serverError && (
              <div className="bg-red-900/30 border border-red-500 text-red-400 rounded-lg p-3 mb-4 text-sm">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-[#ccc] mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  onBlur={() => handleBlur('email')}
                  className={`input-field ${errors.email ? 'border-red-500' : ''}`}
                  placeholder="your@email.com"
                />
                {errors.email && <p className="text-red-400 text-[0.85rem] mt-1">{errors.email}</p>}
              </div>

              {/* Nickname */}
              <div>
                <label className="block text-sm font-semibold text-[#ccc] mb-2">
                  Nickname <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.nickname}
                  onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                  onBlur={() => handleBlur('nickname')}
                  className={`input-field ${errors.nickname ? 'border-red-500' : ''}`}
                  placeholder="Your display name"
                  maxLength={20}
                />
                {errors.nickname && <p className="text-red-400 text-[0.85rem] mt-1">{errors.nickname}</p>}
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-[#ccc] mb-2">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    onBlur={() => handleBlur('password')}
                    className={`input-field pr-12 ${errors.password ? 'border-red-500' : ''}`}
                    placeholder="Min 8 chars, uppercase, number"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888] hover:text-[#e6d54f]">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      {showPassword
                        ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        : <>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </>
                      }
                    </svg>
                  </button>
                </div>
                {errors.password && <p className="text-red-400 text-[0.85rem] mt-1">{errors.password}</p>}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-sm font-semibold text-[#ccc] mb-2">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    onBlur={() => handleBlur('confirmPassword')}
                    className={`input-field pr-12 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                    placeholder="Repeat your password"
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888] hover:text-[#e6d54f]">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-red-400 text-[0.85rem] mt-1">{errors.confirmPassword}</p>}
              </div>

              {/* Birthday & Timezone Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#ccc] mb-2">Birthday (Optional)</label>
                  <input
                    type="date"
                    value={form.birthday}
                    onChange={(e) => setForm({ ...form, birthday: e.target.value })}
                    className="input-field"
                    style={{ colorScheme: 'dark' }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#ccc] mb-2">Timezone</label>
                  <select
                    value={form.timezone}
                    onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                    className="input-field"
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Profile Color */}
              <div>
                <label className="block text-sm font-semibold text-[#ccc] mb-3">Profile Color</label>
                <div className="flex flex-wrap gap-3">
                  {PROFILE_COLORS.map(({ color, label }) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, profileColor: color })}
                      className="w-8 h-8 rounded-full transition-all duration-200 hover:scale-110"
                      style={{
                        backgroundColor: color,
                        border: form.profileColor === color ? '3px solid white' : '3px solid transparent',
                        boxShadow: form.profileColor === color ? `0 0 10px ${color}88` : 'none',
                      }}
                      aria-label={`Select ${label} profile color`}
                    />
                  ))}
                </div>
              </div>

              {/* Terms */}
              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.terms}
                    onChange={(e) => setForm({ ...form, terms: e.target.checked })}
                    className="w-4 h-4 mt-1 rounded"
                  />
                  <span className="text-sm text-[#ccc]">
                    I agree to the Terms of Service and Privacy Policy <span className="text-red-500">*</span>
                  </span>
                </label>
                {errors.terms && <p className="text-red-400 text-[0.85rem] mt-1">{errors.terms}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-6 bg-[#e6d54f] text-black font-bold text-sm uppercase tracking-widest rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Creating Account...
                  </span>
                ) : 'Create Account'}
              </button>
            </form>

            <p className="text-center text-sm text-[#888] mt-6">
              Already have an account?{' '}
              <Link href="/login" className="text-[#e6d54f] hover:underline font-semibold">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

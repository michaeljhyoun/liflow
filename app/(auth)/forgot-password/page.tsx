'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    // In a production app, this would send a reset email
    setSent(true)
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center h-8"
        style={{ background: 'rgba(0,0,0,0.95)', borderBottom: '1px solid #1a1a1a' }}>
        <span className="scripture-banner text-[#fff9d4] text-base sm:text-lg">
          The Lord is my shepherd.
          <span className="text-[0.6rem] italic ml-2 opacity-70 hidden sm:inline"> Psalm 23:1</span>
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center pt-8 px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-[#e6d54f] uppercase tracking-widest mb-2">
              Reset Password
            </h1>
            <p className="text-[#888] text-sm">Enter your email to receive a reset link</p>
          </div>

          <div className="bg-[#1a1a1a] border-2 border-[#333] rounded-xl p-8">
            {sent ? (
              <div className="text-center py-4">
                <div className="w-16 h-16 rounded-full bg-green-900/30 border border-green-500 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Check your email</h3>
                <p className="text-[#888] text-sm mb-6">
                  If an account exists for {email}, you&apos;ll receive a password reset link shortly.
                </p>
                <Link href="/login" className="text-[#e6d54f] hover:underline text-sm">
                  Back to Sign In
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-[#ccc] mb-2">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field"
                    placeholder="your@email.com"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-6 bg-[#e6d54f] text-black font-bold text-sm uppercase tracking-widest rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] transition-all duration-300"
                >
                  Send Reset Link
                </button>

                <p className="text-center text-sm text-[#888]">
                  <Link href="/login" className="text-[#e6d54f] hover:underline">
                    Back to Sign In
                  </Link>
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { showToast } from '@/components/ui/Toast'
import { ToastContainer } from '@/components/ui/Toast'

const PROFILE_COLORS = [
  '#e6d54f', '#ff6b9d', '#4ecdc4', '#95e1d3',
  '#ffa94d', '#a29bfe', '#ff6b6b', '#6c5ce7',
]

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Toronto', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Asia/Tokyo', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Singapore',
  'Australia/Sydney', 'Pacific/Auckland',
]

export default function SettingsPage() {
  const { data: session, update } = useSession()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('profile')
  const [loading, setLoading] = useState(false)
  const [profile, setProfile] = useState({
    nickname: '', birthday: '', timezone: 'America/New_York', profileColor: '#e6d54f',
  })
  const [passwords, setPasswords] = useState({ current: '', newPass: '', confirm: '' })
  const [deleteConfirm, setDeleteConfirm] = useState('')

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    const res = await fetch('/api/user')
    if (res.ok) {
      const data = await res.json()
      setProfile({
        nickname: data.nickname || '',
        birthday: data.birthday ? data.birthday.split('T')[0] : '',
        timezone: data.timezone || 'America/New_York',
        profileColor: data.profileColor || '#e6d54f',
      })
    }
  }

  const handleProfileSave = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      })
      if (res.ok) {
        showToast('Profile updated successfully')
        await update()
      } else {
        const data = await res.json()
        showToast(data.error || 'Failed to update', 'error')
      }
    } catch (e) {
      showToast('Network error', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordChange = async () => {
    if (passwords.newPass !== passwords.confirm) {
      showToast('Passwords do not match', 'error')
      return
    }
    if (passwords.newPass.length < 8) {
      showToast('Password must be at least 8 characters', 'error')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwords.current, newPassword: passwords.newPass }),
      })
      if (res.ok) {
        showToast('Password updated')
        setPasswords({ current: '', newPass: '', confirm: '' })
      } else {
        const data = await res.json()
        showToast(data.error || 'Failed to update password', 'error')
      }
    } catch (e) {
      showToast('Network error', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleExportData = async () => {
    try {
      const [todos, finances, courses, events] = await Promise.all([
        fetch('/api/todos').then((r) => r.json()),
        fetch('/api/finance').then((r) => r.json()),
        fetch('/api/courses').then((r) => r.json()),
        fetch('/api/events').then((r) => r.json()),
      ])
      const data = { profile, todos, finances, courses, events, exportedAt: new Date().toISOString() }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'life-dashboard-export.json'
      a.click()
      URL.revokeObjectURL(url)
      showToast('Data exported successfully')
    } catch (e) {
      showToast('Export failed', 'error')
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') {
      showToast('Please type DELETE to confirm', 'error')
      return
    }
    try {
      const res = await fetch('/api/user', { method: 'DELETE' })
      if (res.ok) {
        router.push('/login')
      }
    } catch (e) {
      showToast('Failed to delete account', 'error')
    }
  }

  const tabs = ['profile', 'account', 'privacy']

  return (
    <div className="min-h-screen bg-black">
      {/* Scripture Banner */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center h-8"
        style={{ background: 'rgba(0,0,0,0.97)', borderBottom: '1px solid #1a1a1a' }}>
        <span className="scripture-banner text-[#fff9d4] text-[0.9rem] sm:text-[1.1rem]">
          The Lord is my shepherd.
          <span className="text-[0.6rem] italic ml-2 opacity-70 hidden sm:inline">Psalm 23:1</span>
        </span>
      </div>

      <div className="pt-10 pb-10 px-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/dashboard" className="text-[#888] hover:text-[#e6d54f] transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-2xl font-bold text-[#e6d54f] uppercase tracking-widest">Settings</h1>
        </div>

        {/* Tab bar */}
        <div className="flex gap-2 mb-8 border-b border-[#333] pb-0">
          {tabs.map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-semibold text-sm uppercase transition-all ${
                activeTab === tab
                  ? 'text-[#e6d54f] border-b-2 border-[#e6d54f] -mb-px'
                  : 'text-[#888] hover:text-[#ccc]'
              }`}>
              {tab}
            </button>
          ))}
        </div>

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="space-y-6 animate-fade-in-up">
            {/* Avatar Preview */}
            <div className="flex items-center gap-4 p-4 bg-[#1a1a1a] border border-[#333] rounded-xl">
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-black font-bold text-2xl"
                style={{ backgroundColor: profile.profileColor }}>
                {profile.nickname.charAt(0).toUpperCase() || '?'}
              </div>
              <div>
                <p className="text-white font-bold">{profile.nickname || 'Your Name'}</p>
                <p className="text-[#888] text-sm">{session?.user?.email}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Nickname</label>
              <input type="text" value={profile.nickname}
                onChange={(e) => setProfile({ ...profile, nickname: e.target.value })}
                className="input-field" maxLength={20} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Birthday</label>
              <input type="date" value={profile.birthday}
                onChange={(e) => setProfile({ ...profile, birthday: e.target.value })}
                className="input-field" style={{ colorScheme: 'dark' }} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Timezone</label>
              <select value={profile.timezone}
                onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                className="input-field">
                {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-3">Profile Color</label>
              <div className="flex flex-wrap gap-3">
                {PROFILE_COLORS.map((color) => (
                  <button key={color} type="button"
                    onClick={() => setProfile({ ...profile, profileColor: color })}
                    className="w-9 h-9 rounded-full transition-all hover:scale-110"
                    style={{
                      backgroundColor: color,
                      border: profile.profileColor === color ? '3px solid white' : '3px solid transparent',
                      boxShadow: profile.profileColor === color ? `0 0 10px ${color}88` : 'none',
                    }}
                    aria-label={`Select color ${color}`} />
                ))}
              </div>
            </div>

            <button onClick={handleProfileSave} disabled={loading}
              className="w-full py-3 bg-[#e6d54f] text-black font-bold uppercase tracking-widest rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] transition-all disabled:opacity-50">
              {loading ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        )}

        {/* Account Tab */}
        {activeTab === 'account' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="bg-[#1a1a1a] border border-[#333] rounded-xl p-6">
              <h3 className="text-white font-bold mb-4">Change Password</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#ccc] mb-2">Current Password</label>
                  <input type="password" value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                    className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#ccc] mb-2">New Password</label>
                  <input type="password" value={passwords.newPass}
                    onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
                    className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#ccc] mb-2">Confirm New Password</label>
                  <input type="password" value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                    className="input-field" />
                </div>
                <button onClick={handlePasswordChange} disabled={loading}
                  className="w-full py-3 bg-[#e6d54f] text-black font-bold uppercase rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] transition-all disabled:opacity-50">
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Privacy Tab */}
        {activeTab === 'privacy' && (
          <div className="space-y-6 animate-fade-in-up">
            <div className="bg-[#1a1a1a] border border-[#333] rounded-xl p-6">
              <h3 className="text-white font-bold mb-2">Export Your Data</h3>
              <p className="text-[#888] text-sm mb-4">Download all your data as a JSON file.</p>
              <button onClick={handleExportData}
                className="px-6 py-3 border-2 border-[#e6d54f] text-[#e6d54f] font-bold uppercase rounded-lg hover:bg-[#e6d54f] hover:text-black transition-all">
                Export JSON
              </button>
            </div>

            <div className="bg-[#1a1a1a] border border-red-900 rounded-xl p-6">
              <h3 className="text-red-400 font-bold mb-2">Delete Account</h3>
              <p className="text-[#888] text-sm mb-4">
                This will permanently delete your account and all data. This cannot be undone.
              </p>
              <input type="text" value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                className="input-field mb-4" placeholder='Type "DELETE" to confirm' />
              <button onClick={handleDeleteAccount}
                className="px-6 py-3 bg-red-900/30 border border-red-500 text-red-400 font-bold uppercase rounded-lg hover:bg-red-900/60 transition-all">
                Delete Account
              </button>
            </div>
          </div>
        )}
      </div>

      <ToastContainer />
    </div>
  )
}

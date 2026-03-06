'use client'

import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { showToast } from '@/components/ui/Toast'
import { IMESafeInput } from '@/components/ui/IMEInput'

interface Course {
  id: string; name: string; code: string; credits: number
  semester: string; color: string; grade?: string | null; status: string
}

const COLORS = [
  { color: '#6c5ce7', label: 'Blue' }, { color: '#44ff88', label: 'Green' },
  { color: '#ff6b6b', label: 'Red' }, { color: '#a29bfe', label: 'Purple' },
  { color: '#ffa94d', label: 'Orange' }, { color: '#4ecdc4', label: 'Cyan' },
]

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.0, 'A': 4.0, 'A-': 3.7,
  'B+': 3.3, 'B': 3.0, 'B-': 2.7,
  'C+': 2.3, 'C': 2.0, 'C-': 1.7,
  'D': 1.0, 'F': 0,
}

function getGradeColor(grade: string): string {
  if (['A+', 'A'].includes(grade)) return '#e6d54f'
  if (['A-', 'B+', 'B'].includes(grade)) return '#44ff88'
  if (['B-', 'C+', 'C'].includes(grade)) return '#ffaa00'
  return '#888'
}

function calcGPA(courses: Course[]) {
  const graded = courses.filter(c => c.grade && GRADE_POINTS[c.grade] !== undefined && c.status === 'completed')
  if (!graded.length) return 0
  const totalPts = graded.reduce((s, c) => s + (GRADE_POINTS[c.grade!] ?? 0) * c.credits, 0)
  const totalCr = graded.reduce((s, c) => s + c.credits, 0)
  return totalCr ? totalPts / totalCr : 0
}

function getSemesterOrder(sem: string): number {
  const [season, year] = sem.split(' ')
  const base = parseInt(year || '2000') * 10
  const off = season === 'Spring' ? 1 : season === 'Summer' ? 2 : season === 'Fall' ? 3 : 4
  return base + off
}

// Generate semesters Spring/Summer/Fall for 2024-2028
function genSemesters(): string[] {
  const out: string[] = []
  for (let y = 2024; y <= 2028; y++) {
    out.push(`Spring ${y}`, `Summer ${y}`, `Fall ${y}`)
  }
  return out
}

export function EducationTab() {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalKey, setModalKey] = useState(0)
  const [editCourse, setEditCourse] = useState<Course | null>(null)
  const [gradCredits, setGradCredits] = useState(120)
  const [isSettingGrad, setIsSettingGrad] = useState(false)
  const [gradInput, setGradInput] = useState('120')
  const [form, setForm] = useState({
    name: '', code: '', credits: '3', semester: 'Spring 2026',
    color: '#6c5ce7', grade: '', status: 'completed',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { fetchCourses() }, [])

  const fetchCourses = async () => {
    setLoading(true)
    try {
      const [cr, ur] = await Promise.all([fetch('/api/courses'), fetch('/api/user')])
      if (cr.ok) setCourses(await cr.json())
      if (ur.ok) {
        const u = await ur.json()
        if (u.graduationCredits) setGradCredits(u.graduationCredits)
      }
    } catch { showToast('Load failed', 'error') }
    finally { setLoading(false) }
  }

  const openAdd = () => {
    setEditCourse(null)
    setForm({ name: '', code: '', credits: '3', semester: 'Spring 2026', color: '#6c5ce7', grade: '', status: 'completed' })
    setModalKey(k => k + 1)
    setIsModalOpen(true)
  }

  const openEdit = (c: Course) => {
    setEditCourse(c)
    setForm({ name: c.name, code: c.code, credits: c.credits.toString(), semester: c.semester, color: c.color, grade: c.grade || '', status: c.status })
    setModalKey(k => k + 1)
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const url = editCourse ? `/api/courses/${editCourse.id}` : '/api/courses'
      const method = editCourse ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, credits: parseInt(form.credits), grade: form.grade || null }),
      })
      if (res.ok) {
        const data = await res.json()
        setCourses(prev => editCourse ? prev.map(c => c.id === editCourse.id ? data : c) : [...prev, data])
        showToast(editCourse ? 'Course updated' : 'Course added')
        setIsModalOpen(false)
      } else showToast((await res.json()).error || 'Failed', 'error')
    } catch { showToast('Network error', 'error') }
    finally { setSubmitting(false) }
  }

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/courses/${id}`, { method: 'DELETE' })
    if (res.ok) { setCourses(prev => prev.filter(c => c.id !== id)); showToast('Deleted') }
  }

  const saveGradCredits = async () => {
    const val = parseInt(gradInput)
    if (!val || val < 1) return
    setGradCredits(val)
    setIsSettingGrad(false)
    await fetch('/api/user', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ graduationCredits: val }),
    })
    showToast('Graduation credits updated')
  }

  // Stats
  const completedCourses = courses.filter(c => c.status === 'completed')
  const inProgressCourses = courses.filter(c => c.status === 'inprogress')
  const earnedCredits = completedCourses.reduce((s, c) => s + c.credits, 0)
  const inProgressCredits = inProgressCourses.reduce((s, c) => s + c.credits, 0)
  const remainingCredits = Math.max(0, gradCredits - earnedCredits)
  const gpa = calcGPA(courses)
  const progress = gradCredits > 0 ? Math.min(100, (earnedCredits / gradCredits) * 100) : 0

  const seasons = ['all', 'Spring', 'Summer', 'Fall']
  const filtered = courses
    .filter(c => filter === 'all' || c.semester.startsWith(filter))
    .sort((a, b) => getSemesterOrder(b.semester) - getSemesterOrder(a.semester))

  const semesters = genSemesters()

  return (
    <div className="tab-content">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <h2 className="text-xl font-bold text-white">Education</h2>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2 bg-[#e6d54f] text-black font-bold text-sm uppercase rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Add Course
        </button>
      </div>

      {/* ====== SCOREBOARD / DASHBOARD ====== */}
      <div className="bg-[#0d0d0d] border border-[#333] rounded-2xl p-5 mb-5 relative overflow-hidden">
        {/* Decorative glow */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#e6d54f08] to-transparent pointer-events-none" />

        {/* Top row: GPA + Progress */}
        <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
          <div>
            <p className="text-[#666] text-xs uppercase tracking-widest mb-1">Cumulative GPA</p>
            <div className="flex items-end gap-2">
              <span className="text-5xl font-black" style={{ color: gpa >= 3.5 ? '#e6d54f' : gpa >= 3.0 ? '#44ff88' : gpa >= 2.0 ? '#ffaa00' : '#ff4444' }}>
                {gpa.toFixed(2)}
              </span>
              <span className="text-[#555] text-sm mb-2">/ 4.00</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[#666] text-xs uppercase tracking-widest mb-1">Degree Progress</p>
            <span className="text-3xl font-black text-white">{progress.toFixed(0)}<span className="text-[#555] text-xl">%</span></span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-3 bg-[#1a1a1a] rounded-full mb-5 overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #e6d54f, #ffa94d)' }} />
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Earned Credits', val: earnedCredits, unit: 'CR', color: '#44ff88' },
            { label: 'In Progress', val: inProgressCredits, unit: 'CR', color: '#4ecdc4' },
            { label: 'Remaining', val: remainingCredits, unit: 'CR', color: '#ff6b6b' },
            { label: 'To Graduate', val: gradCredits, unit: 'CR', color: '#e6d54f' },
          ].map(({ label, val, unit, color }) => (
            <div key={label} className="bg-[#1a1a1a] rounded-xl p-3 text-center">
              <p className="text-[#555] text-[0.65rem] uppercase mb-1">{label}</p>
              <p className="font-bold text-xl" style={{ color }}>{val}<span className="text-[#555] text-xs ml-0.5">{unit}</span></p>
            </div>
          ))}
        </div>

        {/* Grad credits edit */}
        <div className="flex items-center justify-end mt-3 gap-2">
          {isSettingGrad ? (
            <>
              <input type="number" value={gradInput} onChange={e => setGradInput(e.target.value)}
                className="w-20 text-center text-sm bg-[#1a1a1a] border border-[#e6d54f] rounded px-2 py-1 text-white"
                placeholder="120" min="1" />
              <button onClick={saveGradCredits} className="text-xs px-3 py-1 bg-[#e6d54f] text-black rounded font-bold">Save</button>
              <button onClick={() => setIsSettingGrad(false)} className="text-xs px-3 py-1 border border-[#555] text-[#888] rounded">Cancel</button>
            </>
          ) : (
            <button onClick={() => { setIsSettingGrad(true); setGradInput(gradCredits.toString()) }}
              className="text-xs text-[#555] hover:text-[#e6d54f] transition-colors flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Set graduation credits
            </button>
          )}
        </div>
      </div>

      {/* In-progress courses quick view */}
      {inProgressCourses.length > 0 && (
        <div className="mb-5">
          <p className="text-[#666] text-xs uppercase tracking-widest mb-2">Currently Taking</p>
          <div className="flex flex-wrap gap-2">
            {inProgressCourses.map(c => (
              <span key={c.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold"
                style={{ background: `${c.color}20`, border: `1px solid ${c.color}`, color: c.color }}>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                </svg>
                {c.code} · {c.credits}cr
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {seasons.map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`chip-filter ${filter === s ? 'active' : ''}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Course List */}
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-[#555]">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l9-5-9-5-9 5 9 5z" />
          </svg>
          <p className="text-lg">No courses</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(course => (
            <div key={course.id} className="card-hover flex items-start gap-3 p-4 rounded-xl"
              style={{ background: '#1a1a1a', borderLeft: `3px solid ${course.color}`, border: '1px solid #222', borderLeftWidth: '3px', borderLeftColor: course.color }}>
              <svg className="w-5 h-5 flex-shrink-0 mt-1" style={{ color: course.color }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
              </svg>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white">{course.name}</span>
                  <span className="text-[#666] text-sm font-mono">{course.code}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span className="text-[0.72rem] font-bold px-2 py-0.5 rounded border border-[#333] text-[#888]">{course.credits} CR</span>
                  <span className="text-[0.72rem] font-bold uppercase px-2 py-0.5 rounded bg-[#111] text-[#555]">{course.semester}</span>
                  <span className={`text-[0.72rem] font-bold px-2 py-0.5 rounded ${
                    course.status === 'inprogress' ? 'text-[#4ecdc4] bg-[#4ecdc415]' :
                    course.status === 'planned' ? 'text-[#a29bfe] bg-[#a29bfe15]' : 'text-[#666] bg-[#111]'
                  }`}>
                    {course.status === 'inprogress' ? '🟢 In Progress' : course.status === 'planned' ? '📋 Planned' : '✅ Done'}
                  </span>
                  {course.grade && (
                    <span className="text-[0.75rem] font-bold px-2 py-0.5 rounded"
                      style={{ color: getGradeColor(course.grade), background: `${getGradeColor(course.grade)}22`, border: `1px solid ${getGradeColor(course.grade)}44` }}>
                      {course.grade}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => openEdit(course)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#e6d54f15] text-[#555] hover:text-[#e6d54f] transition-all">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button onClick={() => handleDelete(course.id)}
                  className="w-8 h-8 flex items-center justify-center rounded hover:bg-red-900/20 text-[#555] hover:text-red-400 transition-all">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editCourse ? 'Edit Course' : 'Add Course'}>
        <form onSubmit={handleSubmit} className="space-y-5" key={modalKey}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Course Name <span className="text-red-500">*</span></label>
              <IMESafeInput key={`name-${modalKey}`} value={form.name} onValueChange={v => setForm(p => ({ ...p, name: v }))}
                className="input-field" placeholder="Calculus II" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Code <span className="text-red-500">*</span></label>
              <IMESafeInput key={`code-${modalKey}`} value={form.code} onValueChange={v => setForm(p => ({ ...p, code: v }))}
                className="input-field" placeholder="MATH201" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Credits <span className="text-red-500">*</span></label>
              <input type="number" value={form.credits} min="1" max="6"
                onChange={e => setForm(p => ({ ...p, credits: e.target.value }))} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Status</label>
              <select value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))} className="input-field">
                <option value="completed">✅ Completed</option>
                <option value="inprogress">🟢 In Progress</option>
                <option value="planned">📋 Planned</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Semester <span className="text-red-500">*</span></label>
              <select value={form.semester} onChange={e => setForm(p => ({ ...p, semester: e.target.value }))} className="input-field">
                {semesters.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Grade</label>
              <select value={form.grade} onChange={e => setForm(p => ({ ...p, grade: e.target.value }))} className="input-field">
                <option value="">Not set</option>
                {Object.keys(GRADE_POINTS).map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Color</label>
            <div className="flex gap-2">
              {COLORS.map(({ color, label }) => (
                <button key={color} type="button" onClick={() => setForm(p => ({ ...p, color }))}
                  className="w-7 h-7 rounded-full transition-all hover:scale-110"
                  style={{ backgroundColor: color, border: form.color === color ? '2px solid white' : '2px solid transparent' }}
                  aria-label={label} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => setIsModalOpen(false)}
              className="flex-1 py-3 border-2 border-[#e6d54f] text-[#e6d54f] font-bold text-sm uppercase rounded-lg hover:bg-[#e6d54f] hover:text-black transition-all">Cancel</button>
            <button type="submit" disabled={submitting}
              className="flex-1 py-3 bg-[#e6d54f] text-black font-bold text-sm uppercase rounded-lg transition-all disabled:opacity-50">
              {submitting ? 'Saving...' : editCourse ? 'Update' : 'Add Course'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

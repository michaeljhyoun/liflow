'use client'

import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { showToast } from '@/components/ui/Toast'
import { IMESafeInput, IMESafeTextarea } from '@/components/ui/IMEInput'
import { format, differenceInDays, isPast, isToday } from 'date-fns'

interface Todo {
  id: string
  task: string
  priority: string
  color: string
  deadline?: string | null
  completed: boolean
  addToCalendar: boolean
  createdAt: string
}

const COLORS = [
  { color: '#e6d54f', label: 'Yellow' },
  { color: '#ff6b9d', label: 'Pink' },
  { color: '#4ecdc4', label: 'Cyan' },
  { color: '#95e1d3', label: 'Mint' },
  { color: '#ffa94d', label: 'Orange' },
  { color: '#a29bfe', label: 'Purple' },
  { color: '#ff6b6b', label: 'Red' },
  { color: '#6c5ce7', label: 'Blue' },
]

const PRIORITY_COLORS: Record<string, string> = {
  high: '#ff4444',
  medium: '#ffaa00',
  low: '#44ff88',
}

function getDeadlineText(deadline: string): { text: string; color: string } {
  const date = new Date(deadline)
  if (isToday(date)) return { text: 'Today', color: '#ffaa00' }
  if (isPast(date)) return { text: 'Overdue', color: '#ff4444' }
  const days = differenceInDays(date, new Date())
  return { text: `${days}d left`, color: days <= 3 ? '#ffaa00' : '#888' }
}

export function TodoTab() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalKey, setModalKey] = useState(0)
  const [form, setForm] = useState({
    task: '',
    priority: 'medium',
    color: '#e6d54f',
    hasDeadline: false,
    deadline: '',
    addToCalendar: false,
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { fetchTodos() }, [])

  const fetchTodos = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/todos')
      if (res.ok) setTodos(await res.json())
    } catch {
      showToast('Failed to load todos', 'error')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setForm({ task: '', priority: 'medium', color: '#e6d54f', hasDeadline: false, deadline: '', addToCalendar: false })
    setModalKey(k => k + 1)
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.task.trim()) return
    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        task: form.task,
        priority: form.priority,
        color: form.color,
        deadline: form.hasDeadline && form.deadline ? form.deadline : null,
        addToCalendar: form.addToCalendar,
      }

      const res = await fetch('/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        const newTodo = await res.json()
        setTodos(prev => [newTodo, ...prev])

        // 캘린더 연동: 마감일 있고 캘린더 추가 체크 시 이벤트 자동 생성
        if (form.addToCalendar && form.hasDeadline && form.deadline) {
          await fetch('/api/events', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'other',
              title: `📌 ${form.task}`,
              date: form.deadline,
              color: form.color,
              notes: `Task deadline (${form.priority} priority)`,
              todoId: newTodo.id,
            }),
          })
        }

        setIsModalOpen(false)
        resetForm()
        showToast('Task added' + (form.addToCalendar && form.hasDeadline ? ' & synced to Calendar' : ''))
      } else {
        const data = await res.json()
        showToast(data.error || 'Failed to add task', 'error')
      }
    } catch {
      showToast('Network error', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggle = async (id: string, completed: boolean) => {
    try {
      const res = await fetch(`/api/todos/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !completed }),
      })
      if (res.ok) setTodos(prev => prev.map(t => t.id === id ? { ...t, completed: !completed } : t))
    } catch {
      showToast('Failed to update task', 'error')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setTodos(prev => prev.filter(t => t.id !== id))
        showToast('Task deleted')
      } else {
        showToast('Failed to delete task', 'error')
      }
    } catch {
      showToast('Network error', 'error')
    }
  }

  const filtered = todos
    .filter(t => filter === 'all' || t.priority === filter)
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      const order: Record<string, number> = { high: 0, medium: 1, low: 2 }
      return (order[a.priority] ?? 1) - (order[b.priority] ?? 1)
    })

  return (
    <div className="tab-content">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="text-xl font-bold text-white">My Tasks</h2>
        <button onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#e6d54f] text-black font-bold text-sm uppercase tracking-wide rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] hover:-translate-y-0.5 transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Add Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1 snap-x">
        {['all', 'high', 'medium', 'low'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`chip-filter snap-start ${filter === f ? 'active' : ''}`}>
            {f === 'all' ? 'All' : f.toUpperCase()}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <svg className="w-12 h-12 text-[#333] mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          <p className="text-[#888] text-lg">No tasks found</p>
          <p className="text-[#555] text-sm mt-1">Add a task to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(todo => (
            <TodoCard key={todo.id} todo={todo} onToggle={handleToggle} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); resetForm() }} title="Add New Task" key={modalKey}>
        <form onSubmit={handleAdd} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">
              Task Description <span className="text-red-500">*</span>
            </label>
            <IMESafeTextarea
              key={`task-${modalKey}`}
              value={form.task}
              onValueChange={v => setForm(p => ({ ...p, task: v }))}
              className="input-field resize-none"
              rows={3}
              placeholder="What needs to be done?"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Priority</label>
              <select value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                className="input-field">
                <option value="high">🔴 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Color</label>
              <div className="flex flex-wrap gap-2 mt-2">
                {COLORS.map(({ color, label }) => (
                  <button key={color} type="button" onClick={() => setForm(p => ({ ...p, color }))}
                    className="w-6 h-6 rounded-full transition-all hover:scale-110"
                    style={{ backgroundColor: color, border: form.color === color ? '2px solid white' : '2px solid transparent' }}
                    aria-label={`${label}`} />
                ))}
              </div>
            </div>
          </div>

          {/* Deadline */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer mb-3">
              <input type="checkbox" checked={form.hasDeadline}
                onChange={e => setForm(p => ({ ...p, hasDeadline: e.target.checked, addToCalendar: e.target.checked ? p.addToCalendar : false }))}
                className="w-4 h-4" />
              <span className="text-sm font-semibold text-[#ccc]">Has Deadline?</span>
            </label>
            {form.hasDeadline && (
              <div className="space-y-3">
                <input type="date" value={form.deadline}
                  onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))}
                  className="input-field" style={{ colorScheme: 'dark' }} />
                {/* Calendar sync option */}
                <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border border-[#333] hover:border-[#e6d54f44] transition-colors">
                  <input type="checkbox" checked={form.addToCalendar}
                    onChange={e => setForm(p => ({ ...p, addToCalendar: e.target.checked }))}
                    className="w-4 h-4" />
                  <div>
                    <span className="text-sm font-semibold text-[#ccc]">📅 Add to Calendar</span>
                    <p className="text-xs text-[#666] mt-0.5">Automatically create a calendar event for this deadline</p>
                  </div>
                </label>
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => { setIsModalOpen(false); resetForm() }}
              className="flex-1 py-3 border-2 border-[#e6d54f] text-[#e6d54f] font-bold text-sm uppercase rounded-lg hover:bg-[#e6d54f] hover:text-black transition-all">
              Cancel
            </button>
            <button type="submit" disabled={submitting || !form.task.trim()}
              className="flex-1 py-3 bg-[#e6d54f] text-black font-bold text-sm uppercase rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] transition-all disabled:opacity-50">
              {submitting ? 'Adding...' : 'Add Task'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function TodoCard({ todo, onToggle, onDelete }: {
  todo: Todo
  onToggle: (id: string, completed: boolean) => void
  onDelete: (id: string) => void
}) {
  const deadlineInfo = todo.deadline ? getDeadlineText(todo.deadline) : null
  const priorityColor = PRIORITY_COLORS[todo.priority] || '#888'

  return (
    <div className="card-hover flex items-start gap-3 p-4 rounded-xl"
      style={{ background: '#1a1a1a', borderLeft: `3px solid ${todo.color}`, border: '1px solid #222', borderLeftWidth: '3px', borderLeftColor: todo.color }}>
      <button onClick={() => onToggle(todo.id, todo.completed)}
        className="flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all mt-0.5"
        style={{ borderColor: '#e6d54f', backgroundColor: todo.completed ? '#e6d54f' : 'transparent' }}
        aria-label={todo.completed ? 'Mark incomplete' : 'Mark complete'}>
        {todo.completed && (
          <svg className="w-3 h-3 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-[1rem] leading-snug"
          style={{ color: todo.completed ? '#555' : 'white', textDecoration: todo.completed ? 'line-through' : 'none', opacity: todo.completed ? 0.5 : 1 }}>
          {todo.task}
        </p>
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {deadlineInfo && (
            <span className="flex items-center gap-1 text-[0.8rem]" style={{ color: deadlineInfo.color }}>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {format(new Date(todo.deadline!), 'MMM d')} · {deadlineInfo.text}
            </span>
          )}
          {todo.addToCalendar && (
            <span className="text-[0.7rem] text-[#4ecdc4] opacity-70">📅 Calendar</span>
          )}
          <span className="text-[0.75rem] font-bold uppercase px-2 py-0.5 rounded-full"
            style={{ color: priorityColor, backgroundColor: `${priorityColor}22`, border: `1px solid ${priorityColor}44` }}>
            {todo.priority}
          </span>
        </div>
      </div>

      <button onClick={() => onDelete(todo.id)}
        className="flex-shrink-0 w-8 h-8 rounded flex items-center justify-center border border-transparent hover:border-red-500 hover:bg-red-900/20 text-[#555] hover:text-red-400 transition-all"
        aria-label="Delete task">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  )
}

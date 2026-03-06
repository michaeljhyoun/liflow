'use client'

import { useState, useEffect, useMemo } from 'react'
import { Modal } from '@/components/ui/Modal'
import { showToast } from '@/components/ui/Toast'
import { IMESafeInput } from '@/components/ui/IMEInput'
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  addMonths, subMonths, isToday, parseISO,
  addDays, addWeeks, getDay
} from 'date-fns'

interface Finance {
  id: string; type: string; description: string; amount: number; date: string; category?: string
}
interface RecurringItem {
  id: string; type: string; description: string; amount: number
  frequency: string; lastPaidDate?: string | null; dayOfMonth?: number | null
  color: string; isActive: boolean
}

// 격주/주간/월간 반복 지급 날짜 계산 (현재 월 기준)
function getRecurringDatesForMonth(item: RecurringItem, monthStart: Date, monthEnd: Date): Date[] {
  const dates: Date[] = []
  if (!item.isActive) return dates

  if (item.frequency === 'monthly' && item.dayOfMonth) {
    const d = new Date(monthStart.getFullYear(), monthStart.getMonth(), item.dayOfMonth)
    if (d >= monthStart && d <= monthEnd) dates.push(d)
  } else if (item.frequency === 'biweekly' && item.lastPaidDate) {
    let cur = parseISO(item.lastPaidDate)
    // 과거 기준점부터 14일씩 앞으로
    while (cur < monthStart) cur = addDays(cur, 14)
    while (cur <= monthEnd) {
      if (cur >= monthStart) dates.push(new Date(cur))
      cur = addDays(cur, 14)
    }
  } else if (item.frequency === 'weekly' && item.lastPaidDate) {
    let cur = parseISO(item.lastPaidDate)
    while (cur < monthStart) cur = addWeeks(cur, 1)
    while (cur <= monthEnd) {
      if (cur >= monthStart) dates.push(new Date(cur))
      cur = addWeeks(cur, 1)
    }
  }
  return dates
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function FinanceTab() {
  const [finances, setFinances] = useState<Finance[]>([])
  const [recurringItems, setRecurringItems] = useState<RecurringItem[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [subTab, setSubTab] = useState<'calendar' | 'recurring'>('calendar')
  const [isTransModal, setIsTransModal] = useState(false)
  const [transModalKey, setTransModalKey] = useState(0)
  const [transType, setTransType] = useState<'income' | 'expense'>('income')
  const [isRecurModal, setIsRecurModal] = useState(false)
  const [recurModalKey, setRecurModalKey] = useState(0)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const [isDayModal, setIsDayModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [transForm, setTransForm] = useState({ description: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), category: '' })
  const [recurForm, setRecurForm] = useState({
    type: 'income', description: '', amount: '', frequency: 'biweekly',
    lastPaidDate: '', dayOfMonth: '', color: '#44ff88'
  })

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [f, r] = await Promise.all([fetch('/api/finance'), fetch('/api/recurring')])
      if (f.ok) setFinances(await f.json())
      if (r.ok) setRecurringItems(await r.json())
    } catch { showToast('Load failed', 'error') }
    finally { setLoading(false) }
  }

  // 월 달력 데이터
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calDays = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startPad = getDay(monthStart) // 0=Sun

  // 날짜별 트랜잭션 맵
  const transMap = useMemo(() => {
    const map = new Map<string, Finance[]>()
    finances.forEach(f => {
      const key = format(parseISO(f.date), 'yyyy-MM-dd')
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(f)
    })
    return map
  }, [finances])

  // 날짜별 반복항목 맵
  const recurMap = useMemo(() => {
    const map = new Map<string, RecurringItem[]>()
    recurringItems.forEach(item => {
      const dates = getRecurringDatesForMonth(item, monthStart, monthEnd)
      dates.forEach(d => {
        const key = format(d, 'yyyy-MM-dd')
        if (!map.has(key)) map.set(key, [])
        map.get(key)!.push(item)
      })
    })
    return map
  }, [recurringItems, currentMonth])

  // 월 통계
  const stats = useMemo(() => {
    let income = 0, expense = 0

    // 이번달 일반 트랜잭션
    finances.forEach(f => {
      const d = parseISO(f.date)
      if (d >= monthStart && d <= monthEnd) {
        if (f.type === 'income') income += f.amount
        else expense += f.amount
      }
    })

    // 이번달 반복 항목
    recurringItems.forEach(item => {
      const dates = getRecurringDatesForMonth(item, monthStart, monthEnd)
      dates.forEach(() => {
        if (item.type === 'income') income += item.amount
        else expense += item.amount
      })
    })

    const saving = income - expense

    // Balance = 전체 수입 - 전체 지출 (누적)
    let totalIncome = 0, totalExpense = 0
    finances.forEach(f => {
      if (f.type === 'income') totalIncome += f.amount
      else totalExpense += f.amount
    })
    const balance = totalIncome - totalExpense

    return { income, expense, saving, balance }
  }, [finances, recurringItems, currentMonth])

  const openTransModal = (type: 'income' | 'expense', day?: Date) => {
    setTransType(type)
    setTransForm({ description: '', amount: '', date: day ? format(day, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'), category: '' })
    setTransModalKey(k => k + 1)
    setIsDayModal(false)
    setIsTransModal(true)
  }

  const handleTransSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: transType, ...transForm, amount: parseFloat(transForm.amount) }),
      })
      if (res.ok) {
        const data = await res.json()
        setFinances(prev => [...prev, data])
        setIsTransModal(false)
        setTransModalKey(k => k + 1)
        showToast(`${transType === 'income' ? 'Income' : 'Expense'} added`)
      } else showToast((await res.json()).error || 'Failed', 'error')
    } catch { showToast('Network error', 'error') }
    finally { setSubmitting(false) }
  }

  const handleRecurSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/recurring', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...recurForm,
          lastPaidDate: recurForm.lastPaidDate || null,
          dayOfMonth: recurForm.dayOfMonth ? parseInt(recurForm.dayOfMonth) : null,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setRecurringItems(prev => [...prev, data])
        setIsRecurModal(false)
        setRecurModalKey(k => k + 1)
        showToast('Recurring item added')
      } else showToast((await res.json()).error || 'Failed', 'error')
    } catch { showToast('Network error', 'error') }
    finally { setSubmitting(false) }
  }

  const deleteFinance = async (id: string) => {
    try {
      const res = await fetch(`/api/finance/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setFinances(prev => prev.filter(f => f.id !== id))
        showToast('Deleted')
      } else {
        showToast('Failed to delete', 'error')
      }
    } catch {
      showToast('Network error', 'error')
    }
  }

  const deleteRecurring = async (id: string) => {
    try {
      const res = await fetch(`/api/recurring/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setRecurringItems(prev => prev.filter(r => r.id !== id))
        showToast('Deleted')
      } else {
        showToast('Failed to delete', 'error')
      }
    } catch {
      showToast('Network error', 'error')
    }
  }

  const getDayItems = (day: Date) => {
    const key = format(day, 'yyyy-MM-dd')
    return {
      transactions: transMap.get(key) || [],
      recurring: recurMap.get(key) || [],
    }
  }

  return (
    <div className="tab-content">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="text-xl font-bold text-white">Finance</h2>
        <div className="flex gap-2">
          <button onClick={() => openTransModal('income')}
            className="px-3 py-2 bg-green-900/30 border border-green-500 text-green-400 font-bold text-sm rounded-lg hover:bg-green-900/50 transition-all">
            + Income
          </button>
          <button onClick={() => openTransModal('expense')}
            className="px-3 py-2 bg-red-900/30 border border-red-500 text-red-400 font-bold text-sm rounded-lg hover:bg-red-900/50 transition-all">
            + Expense
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 mb-4 bg-[#111] rounded-xl p-1">
        {(['calendar', 'recurring'] as const).map(t => (
          <button key={t} onClick={() => setSubTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all capitalize ${subTab === t ? 'bg-[#e6d54f] text-black' : 'text-[#888] hover:text-white'}`}>
            {t === 'calendar' ? '📅 Calendar' : '🔁 Recurring'}
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {[
          { label: 'Income', val: stats.income, color: '#44ff88', prefix: '+' },
          { label: 'Expense', val: stats.expense, color: '#ff4444', prefix: '-' },
          { label: 'Saving', val: stats.saving, color: stats.saving >= 0 ? '#e6d54f' : '#ff6b6b', prefix: stats.saving >= 0 ? '+' : '' },
          { label: 'Balance', val: stats.balance, color: stats.balance >= 0 ? '#4ecdc4' : '#ff6b6b', prefix: stats.balance >= 0 ? '+' : '' },
        ].map(({ label, val, color, prefix }) => (
          <div key={label} className="bg-[#1a1a1a] border border-[#333] rounded-xl p-3 text-center">
            <p className="text-[#888] text-[0.7rem] uppercase mb-1">{label}</p>
            <p className="font-bold text-sm leading-tight" style={{ color }}>
              {prefix}${Math.abs(val).toFixed(0)}
            </p>
            {label === 'Saving' && <p className="text-[0.55rem] text-[#555] mt-0.5">this month</p>}
            {label === 'Balance' && <p className="text-[0.55rem] text-[#555] mt-0.5">all time</p>}
          </div>
        ))}
      </div>

      {subTab === 'calendar' && (
        <div className="animate-fade-in-up">
          {/* Month nav */}
          <div className="flex items-center justify-between mb-3">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1a1a1a] hover:bg-[#e6d54f22] text-[#888] hover:text-[#e6d54f] transition-all">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <span className="font-bold text-white text-lg">{format(currentMonth, 'MMMM yyyy')}</span>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1a1a1a] hover:bg-[#e6d54f22] text-[#888] hover:text-[#e6d54f] transition-all">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map(d => (
              <div key={d} className="text-center text-[0.7rem] text-[#555] font-semibold py-1">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Padding */}
            {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
            {/* Days */}
            {calDays.map(day => {
              const { transactions, recurring } = getDayItems(day)
              const hasItems = transactions.length > 0 || recurring.length > 0
              const todayFlag = isToday(day)
              const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
                + recurring.filter(r => r.type === 'income').reduce((s, r) => s + r.amount, 0)
              const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
                + recurring.filter(r => r.type === 'expense').reduce((s, r) => s + r.amount, 0)

              return (
                <button key={day.toISOString()}
                  onClick={() => { setSelectedDay(day); setIsDayModal(true) }}
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-start p-1 transition-all hover:scale-105 min-h-[48px]
                    ${todayFlag ? 'ring-2 ring-[#e6d54f]' : ''}
                    ${hasItems ? 'bg-[#1a1a1a]' : 'bg-[#0d0d0d] hover:bg-[#1a1a1a]'}`}
                  style={{ background: todayFlag ? 'rgba(230,213,79,0.1)' : undefined }}>
                  <span className={`text-xs font-bold mb-0.5 ${todayFlag ? 'text-[#e6d54f]' : 'text-[#ccc]'}`}>
                    {format(day, 'd')}
                  </span>
                  {income > 0 && (
                    <span className="text-[0.55rem] leading-none font-bold text-green-400">+${income >= 1000 ? (income/1000).toFixed(1)+'k' : income.toFixed(0)}</span>
                  )}
                  {expense > 0 && (
                    <span className="text-[0.55rem] leading-none font-bold text-red-400">-${expense >= 1000 ? (expense/1000).toFixed(1)+'k' : expense.toFixed(0)}</span>
                  )}
                  {recurring.length > 0 && (
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#a29bfe]" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {subTab === 'recurring' && (
        <div className="animate-fade-in-up">
          <div className="flex justify-end mb-3">
            <button onClick={() => setIsRecurModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-[#a29bfe22] border border-[#a29bfe] text-[#a29bfe] font-bold text-sm rounded-lg hover:bg-[#a29bfe33] transition-all">
              + Add Recurring
            </button>
          </div>

          {recurringItems.length === 0 ? (
            <div className="text-center py-12 text-[#555]">
              <p className="text-lg mb-1">No recurring items</p>
              <p className="text-sm">Add fixed income/expenses to auto-populate calendar</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recurringItems.map(item => (
                <div key={item.id} className="flex items-center gap-3 p-4 rounded-xl bg-[#1a1a1a] border border-[#333]"
                  style={{ borderLeft: `3px solid ${item.color}` }}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${item.type === 'income' ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'}`}>
                        {item.type.toUpperCase()}
                      </span>
                      <span className="text-white font-semibold">{item.description}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-[#888]">
                      <span className={item.type === 'income' ? 'text-green-400' : 'text-red-400'}>
                        ${item.amount.toFixed(2)}
                      </span>
                      <span>·</span>
                      <span>{item.frequency === 'biweekly' ? 'Every 2 weeks' : item.frequency === 'weekly' ? 'Weekly' : 'Monthly'}</span>
                      {item.lastPaidDate && <span>· Last: {format(parseISO(item.lastPaidDate), 'MMM d')}</span>}
                      {item.dayOfMonth && <span>· Day {item.dayOfMonth}</span>}
                    </div>
                  </div>
                  <button onClick={() => deleteRecurring(item.id)}
                    className="w-8 h-8 flex items-center justify-center text-[#555] hover:text-red-400 transition-colors">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Day Detail Modal */}
      <Modal isOpen={isDayModal && !!selectedDay} onClose={() => setIsDayModal(false)}
        title={selectedDay ? format(selectedDay, 'EEEE, MMMM d, yyyy') : ''}>
        {selectedDay && (() => {
          const { transactions, recurring } = getDayItems(selectedDay)
          return (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button onClick={() => openTransModal('income', selectedDay)}
                  className="flex-1 py-2 text-sm font-bold text-green-400 border border-green-800 rounded-lg hover:bg-green-900/30 transition-all">+ Income</button>
                <button onClick={() => openTransModal('expense', selectedDay)}
                  className="flex-1 py-2 text-sm font-bold text-red-400 border border-red-800 rounded-lg hover:bg-red-900/30 transition-all">+ Expense</button>
              </div>

              {recurring.length > 0 && (
                <div>
                  <p className="text-xs text-[#666] uppercase mb-2">🔁 Recurring</p>
                  <div className="space-y-1">
                    {recurring.map(r => (
                      <div key={r.id} className="flex items-center justify-between px-3 py-2 rounded-lg"
                        style={{ background: `${r.color}15`, border: `1px solid ${r.color}40` }}>
                        <span className="text-sm text-white">{r.description}</span>
                        <span className={`text-sm font-bold ${r.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                          {r.type === 'income' ? '+' : '-'}${r.amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {transactions.length > 0 && (
                <div>
                  <p className="text-xs text-[#666] uppercase mb-2">Transactions</p>
                  <div className="space-y-1">
                    {transactions.map(t => (
                      <div key={t.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#111]">
                        <span className="text-sm text-white">{t.description}</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-bold ${t.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                            {t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)}
                          </span>
                          <button onClick={() => deleteFinance(t.id)} className="text-[#555] hover:text-red-400">×</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {transactions.length === 0 && recurring.length === 0 && (
                <p className="text-center text-[#555] py-4">No items for this day</p>
              )}
            </div>
          )
        })()}
      </Modal>

      {/* Add Transaction Modal */}
      <Modal isOpen={isTransModal} onClose={() => setIsTransModal(false)}
        title={transType === 'income' ? '+ Add Income' : '+ Add Expense'}>
        <form onSubmit={handleTransSubmit} className="space-y-5" key={transModalKey}>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Description <span className="text-red-500">*</span></label>
            <IMESafeInput key={`trans-desc-${transModalKey}`} value={transForm.description} onValueChange={v => setTransForm(p => ({ ...p, description: v }))}
              className="input-field" placeholder={transType === 'income' ? 'Salary, freelance...' : 'Rent, groceries...'} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Amount ($) <span className="text-red-500">*</span></label>
              <input type="number" value={transForm.amount} step="0.01" min="0"
                onChange={e => setTransForm(p => ({ ...p, amount: e.target.value }))}
                className="input-field" placeholder="0.00" required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Date <span className="text-red-500">*</span></label>
              <input type="date" value={transForm.date}
                onChange={e => setTransForm(p => ({ ...p, date: e.target.value }))}
                className="input-field" style={{ colorScheme: 'dark' }} required />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => setIsTransModal(false)}
              className="flex-1 py-3 border-2 border-[#e6d54f] text-[#e6d54f] font-bold text-sm uppercase rounded-lg hover:bg-[#e6d54f] hover:text-black transition-all">Cancel</button>
            <button type="submit" disabled={submitting}
              className={`flex-1 py-3 font-bold text-sm uppercase rounded-lg transition-all disabled:opacity-50 ${transType === 'income' ? 'bg-green-600 text-white hover:bg-green-500' : 'bg-red-600 text-white hover:bg-red-500'}`}>
              {submitting ? 'Adding...' : `Add ${transType}`}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Recurring Modal */}
      <Modal isOpen={isRecurModal} onClose={() => { setIsRecurModal(false); setRecurModalKey(k => k + 1) }} title="Add Recurring Item">
        <form onSubmit={handleRecurSubmit} className="space-y-5" key={recurModalKey}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Type</label>
              <select value={recurForm.type} onChange={e => setRecurForm(p => ({ ...p, type: e.target.value }))} className="input-field">
                <option value="income">💰 Income</option>
                <option value="expense">💸 Expense</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Frequency</label>
              <select value={recurForm.frequency} onChange={e => setRecurForm(p => ({ ...p, frequency: e.target.value }))} className="input-field">
                <option value="biweekly">Bi-weekly (Every 2 weeks)</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly (Fixed day)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Description <span className="text-red-500">*</span></label>
            <IMESafeInput key={`recur-desc-${recurModalKey}`} value={recurForm.description} onValueChange={v => setRecurForm(p => ({ ...p, description: v }))}
              className="input-field" placeholder="e.g. Biweekly paycheck" required />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Amount ($) <span className="text-red-500">*</span></label>
            <input type="number" value={recurForm.amount} step="0.01" min="0"
              onChange={e => setRecurForm(p => ({ ...p, amount: e.target.value }))}
              className="input-field" placeholder="0.00" required />
          </div>
          {(recurForm.frequency === 'biweekly' || recurForm.frequency === 'weekly') && (
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">
                Last Paid Date <span className="text-[#888] text-xs">(used to calculate future dates)</span>
              </label>
              <input type="date" value={recurForm.lastPaidDate}
                onChange={e => setRecurForm(p => ({ ...p, lastPaidDate: e.target.value }))}
                className="input-field" style={{ colorScheme: 'dark' }} />
            </div>
          )}
          {recurForm.frequency === 'monthly' && (
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Day of Month (1-31)</label>
              <input type="number" value={recurForm.dayOfMonth} min="1" max="31"
                onChange={e => setRecurForm(p => ({ ...p, dayOfMonth: e.target.value }))}
                className="input-field" placeholder="e.g. 15" />
            </div>
          )}
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={() => setIsRecurModal(false)}
              className="flex-1 py-3 border-2 border-[#e6d54f] text-[#e6d54f] font-bold text-sm uppercase rounded-lg hover:bg-[#e6d54f] hover:text-black transition-all">Cancel</button>
            <button type="submit" disabled={submitting}
              className="flex-1 py-3 bg-[#a29bfe] text-black font-bold text-sm uppercase rounded-lg hover:shadow-[0_0_15px_rgba(162,155,254,0.4)] transition-all disabled:opacity-50">
              {submitting ? 'Adding...' : 'Add Recurring'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

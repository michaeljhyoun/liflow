'use client'

import { useState, useEffect, useMemo } from 'react'
import { Modal } from '@/components/ui/Modal'
import { showToast } from '@/components/ui/Toast'
import { IMESafeInput, IMESafeTextarea } from '@/components/ui/IMEInput'
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  addMonths, subMonths, isSameDay, isToday, parseISO,
  addDays, getDay
} from 'date-fns'

interface CalendarEvent { id: string; type: string; title: string; date: string; time?: string|null; notes?: string|null; color: string }
interface RecurringItem { id: string; type: string; description: string; amount: number; frequency: string; lastPaidDate?: string|null; dayOfMonth?: number|null; color: string; isActive: boolean }

// 미국 연방 공휴일 (고정 날짜)
function getUSHolidays(year: number): { date: string; name: string; flag: string }[] {
  return [
    { date: `${year}-01-01`, name: "New Year's Day", flag: '🇺🇸' },
    { date: `${year}-06-19`, name: 'Juneteenth', flag: '🇺🇸' },
    { date: `${year}-07-04`, name: 'Independence Day', flag: '🇺🇸' },
    { date: `${year}-11-11`, name: "Veterans Day", flag: '🇺🇸' },
    { date: `${year}-12-25`, name: 'Christmas Day', flag: '🇺🇸' },
    { date: `${year}-12-31`, name: "New Year's Eve", flag: '🎆' },
    // MLK Day: 3rd Monday in January
    ...getNthWeekday(year, 1, 1, 3, "MLK Day", '🇺🇸'),
    // Presidents Day: 3rd Monday in February
    ...getNthWeekday(year, 2, 1, 3, "Presidents Day", '🇺🇸'),
    // Memorial Day: last Monday in May
    ...getLastWeekday(year, 5, 1, "Memorial Day", '🇺🇸'),
    // Labor Day: 1st Monday in September
    ...getNthWeekday(year, 9, 1, 1, "Labor Day", '🇺🇸'),
    // Columbus Day: 2nd Monday in October
    ...getNthWeekday(year, 10, 1, 2, "Columbus Day", '🇺🇸'),
    // Thanksgiving: 4th Thursday in November
    ...getNthWeekday(year, 11, 4, 4, "Thanksgiving", '🦃'),
  ]
}

// 한국 공휴일 (고정)
function getKRHolidays(year: number): { date: string; name: string; flag: string }[] {
  return [
    { date: `${year}-01-01`, name: '신정', flag: '🇰🇷' },
    { date: `${year}-03-01`, name: '삼일절', flag: '🇰🇷' },
    { date: `${year}-05-05`, name: '어린이날', flag: '🇰🇷' },
    { date: `${year}-06-06`, name: '현충일', flag: '🇰🇷' },
    { date: `${year}-08-15`, name: '광복절', flag: '🇰🇷' },
    { date: `${year}-10-03`, name: '개천절', flag: '🇰🇷' },
    { date: `${year}-10-09`, name: '한글날', flag: '🇰🇷' },
    { date: `${year}-12-25`, name: '크리스마스', flag: '🎄' },
  ]
}

function getNthWeekday(year: number, month: number, dow: number, nth: number, name: string, flag: string) {
  const first = new Date(year, month - 1, 1)
  let count = 0
  let d = first
  while (d.getMonth() === month - 1) {
    if (d.getDay() === dow) { count++; if (count === nth) return [{ date: format(d, 'yyyy-MM-dd'), name, flag }] }
    d = addDays(d, 1)
  }
  return []
}

function getLastWeekday(year: number, month: number, dow: number, name: string, flag: string) {
  const last = endOfMonth(new Date(year, month - 1, 1))
  let d = last
  while (d.getDay() !== dow) d = addDays(d, -1)
  return [{ date: format(d, 'yyyy-MM-dd'), name, flag }]
}

function getRecurringDatesForMonth(item: RecurringItem, monthStart: Date, monthEnd: Date): Date[] {
  const dates: Date[] = []
  if (!item.isActive) return dates
  if (item.frequency === 'monthly' && item.dayOfMonth) {
    const d = new Date(monthStart.getFullYear(), monthStart.getMonth(), item.dayOfMonth)
    if (d >= monthStart && d <= monthEnd) dates.push(d)
  } else if ((item.frequency === 'biweekly' || item.frequency === 'weekly') && item.lastPaidDate) {
    const step = item.frequency === 'biweekly' ? 14 : 7
    let cur = parseISO(item.lastPaidDate)
    while (cur < monthStart) cur = addDays(cur, step)
    while (cur <= monthEnd) { if (cur >= monthStart) dates.push(new Date(cur)); cur = addDays(cur, step) }
  }
  return dates
}

const EVENT_TYPES = [
  { value: 'birthday', label: 'Birthday', icon: '🎂' },
  { value: 'appointment', label: 'Appointment', icon: '📅' },
  { value: 'anniversary', label: 'Anniversary', icon: '💝' },
  { value: 'other', label: 'Other', icon: '⭐' },
]
const COLORS = [
  { color: '#e6d54f', label: 'Yellow' }, { color: '#ff6b9d', label: 'Pink' },
  { color: '#4ecdc4', label: 'Cyan' }, { color: '#a29bfe', label: 'Purple' },
  { color: '#ffa94d', label: 'Orange' }, { color: '#44ff88', label: 'Green' },
]
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarTab() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [recurringItems, setRecurringItems] = useState<RecurringItem[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalKey, setModalKey] = useState(0)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const [isDayModal, setIsDayModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    type: 'appointment', title: '', date: format(new Date(), 'yyyy-MM-dd'),
    time: '', notes: '', color: '#e6d54f',
  })

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [ev, rec] = await Promise.all([fetch('/api/events'), fetch('/api/recurring')])
      if (ev.ok) setEvents(await ev.json())
      if (rec.ok) setRecurringItems(await rec.json())
    } catch { showToast('Load failed', 'error') }
    finally { setLoading(false) }
  }

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calDays = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const startPad = getDay(monthStart)

  // Holidays for current year ± 1
  const allHolidays = useMemo(() => {
    const yr = currentMonth.getFullYear()
    return [
      ...getUSHolidays(yr - 1), ...getUSHolidays(yr), ...getUSHolidays(yr + 1),
      ...getKRHolidays(yr - 1), ...getKRHolidays(yr), ...getKRHolidays(yr + 1),
    ]
  }, [currentMonth])

  const getDayData = (day: Date) => {
    const key = format(day, 'yyyy-MM-dd')
    const evs = events.filter(e => isSameDay(parseISO(e.date), day))
    const recs = recurringItems.flatMap(r => {
      const dates = getRecurringDatesForMonth(r, monthStart, monthEnd)
      return dates.some(d => isSameDay(d, day)) ? [r] : []
    })
    const holidays = allHolidays.filter(h => h.date === key)
    return { events: evs, recurring: recs, holidays }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch('/api/events', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, time: form.time || null, notes: form.notes || null }),
      })
      if (res.ok) {
        const data = await res.json()
        setEvents(prev => [...prev, data])
        setIsModalOpen(false)
        setIsDayModal(false)
        setModalKey(k => k + 1)
        setForm({ type: 'appointment', title: '', date: format(new Date(), 'yyyy-MM-dd'), time: '', notes: '', color: '#e6d54f' })
        showToast('Event added')
      } else showToast((await res.json()).error || 'Failed', 'error')
    } catch { showToast('Network error', 'error') }
    finally { setSubmitting(false) }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/events/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setEvents(prev => prev.filter(e => e.id !== id))
        showToast('Deleted')
      } else {
        showToast('Failed to delete', 'error')
      }
    } catch {
      showToast('Network error', 'error')
    }
  }

  const openAddForDay = (day: Date) => {
    setForm(p => ({ ...p, date: format(day, 'yyyy-MM-dd') }))
    setModalKey(k => k + 1)
    setIsDayModal(false)
    setIsModalOpen(true)
  }

  return (
    <div className="tab-content">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="text-xl font-bold text-white">Calendar</h2>
        <button onClick={() => { setForm(p => ({ ...p, date: format(new Date(), 'yyyy-MM-dd') })); setModalKey(k => k + 1); setIsModalOpen(true) }}
          className="flex items-center gap-2 px-4 py-2 bg-[#e6d54f] text-black font-bold text-sm uppercase rounded-lg hover:shadow-[0_0_15px_rgba(230,213,79,0.4)] transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          Add Event
        </button>
      </div>

      {/* Month nav */}
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#1a1a1a] hover:bg-[#e6d54f22] text-[#888] hover:text-[#e6d54f] transition-all">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="text-center">
          <span className="font-bold text-white text-lg">{format(currentMonth, 'MMMM yyyy')}</span>
          <div className="flex items-center justify-center gap-3 mt-1 text-[0.65rem] text-[#555]">
            <span>🇺🇸 US Holidays</span>
            <span>🇰🇷 KR Holidays</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#44ff88] inline-block" /> Income</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ff4444] inline-block" /> Expense</span>
          </div>
        </div>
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
          <div key={d} className={`text-center text-[0.7rem] font-semibold py-1 ${d === 'Sun' ? 'text-red-400' : d === 'Sat' ? 'text-blue-400' : 'text-[#555]'}`}>{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      {loading ? (
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => <div key={i} className="skeleton aspect-square rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}
          {calDays.map(day => {
            const { events: dayEvents, recurring, holidays } = getDayData(day)
            const todayFlag = isToday(day)
            const dayOfWeek = day.getDay()
            const hasIncome = recurring.some(r => r.type === 'income')
            const hasExpense = recurring.some(r => r.type === 'expense')
            const totalItems = dayEvents.length + recurring.length + holidays.length

            return (
              <button key={day.toISOString()}
                onClick={() => { setSelectedDay(day); setIsDayModal(true) }}
                className={`relative rounded-xl flex flex-col items-start p-1.5 transition-all hover:scale-105 min-h-[64px] text-left
                  ${todayFlag ? 'ring-2 ring-[#e6d54f] bg-[#e6d54f12]' : 'bg-[#0d0d0d] hover:bg-[#1a1a1a]'}`}>
                {/* Day number */}
                <span className={`text-xs font-bold leading-none mb-0.5 ${
                  todayFlag ? 'text-[#e6d54f]' : dayOfWeek === 0 ? 'text-red-400' : dayOfWeek === 6 ? 'text-blue-400' : 'text-[#888]'
                }`}>{format(day, 'd')}</span>

                {/* Holiday */}
                {holidays.length > 0 && (
                  <span className="text-[0.5rem] leading-tight line-clamp-1 text-[#ffaa00] w-full">
                    {holidays[0].flag} {holidays[0].name.length > 8 ? holidays[0].name.slice(0, 8) + '..' : holidays[0].name}
                  </span>
                )}

                {/* Events */}
                {dayEvents.slice(0, 2).map(ev => (
                  <span key={ev.id} className="text-[0.5rem] leading-tight w-full truncate rounded px-0.5"
                    style={{ color: ev.color, background: `${ev.color}22` }}>
                    {EVENT_TYPES.find(t => t.value === ev.type)?.icon} {ev.title.length > 7 ? ev.title.slice(0, 7) + '..' : ev.title}
                  </span>
                ))}

                {/* Finance dots */}
                {(hasIncome || hasExpense) && (
                  <div className="flex gap-0.5 mt-0.5">
                    {hasIncome && <span className="w-1.5 h-1.5 rounded-full bg-green-400" />}
                    {hasExpense && <span className="w-1.5 h-1.5 rounded-full bg-red-400" />}
                  </div>
                )}

                {/* More indicator */}
                {totalItems > 3 && (
                  <span className="text-[0.5rem] text-[#555]">+{totalItems - 3} more</span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* Day Detail Modal */}
      <Modal isOpen={isDayModal && !!selectedDay} onClose={() => setIsDayModal(false)}
        title={selectedDay ? format(selectedDay, 'EEEE, MMMM d, yyyy') : ''}>
        {selectedDay && (() => {
          const { events: dayEvents, recurring, holidays } = getDayData(selectedDay)
          return (
            <div className="space-y-4">
              <button onClick={() => openAddForDay(selectedDay)}
                className="w-full py-2 text-sm font-bold text-[#e6d54f] border border-[#e6d54f44] rounded-lg hover:bg-[#e6d54f15] transition-all">
                + Add Event This Day
              </button>

              {holidays.length > 0 && (
                <div>
                  <p className="text-xs text-[#666] uppercase mb-2">Holidays</p>
                  <div className="space-y-1">
                    {holidays.map((h, i) => (
                      <div key={i} className="flex items-center gap-2 px-3 py-2 bg-[#ffaa0015] border border-[#ffaa0040] rounded-lg">
                        <span>{h.flag}</span>
                        <span className="text-[#ffaa00] text-sm font-semibold">{h.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {recurring.length > 0 && (
                <div>
                  <p className="text-xs text-[#666] uppercase mb-2">🔁 Recurring Finance</p>
                  <div className="space-y-1">
                    {recurring.map(r => (
                      <div key={r.id} className="flex items-center justify-between px-3 py-2 rounded-lg"
                        style={{ background: `${r.color}12`, border: `1px solid ${r.color}30` }}>
                        <span className="text-sm text-white">{r.description}</span>
                        <span className={`text-sm font-bold ${r.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                          {r.type === 'income' ? '+' : '-'}${r.amount.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dayEvents.length > 0 && (
                <div>
                  <p className="text-xs text-[#666] uppercase mb-2">Events</p>
                  <div className="space-y-1">
                    {dayEvents.map(ev => (
                      <div key={ev.id} className="flex items-start justify-between gap-2 px-3 py-2 rounded-lg"
                        style={{ background: `${ev.color}15`, border: `1px solid ${ev.color}40` }}>
                        <div>
                          <p className="text-sm font-semibold" style={{ color: ev.color }}>
                            {EVENT_TYPES.find(t => t.value === ev.type)?.icon} {ev.title}
                          </p>
                          {ev.time && <p className="text-xs text-[#888]">⏰ {ev.time}</p>}
                          {ev.notes && <p className="text-xs text-[#666]">{ev.notes}</p>}
                        </div>
                        <button onClick={() => handleDelete(ev.id)} className="text-[#555] hover:text-red-400 text-lg leading-none">×</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {dayEvents.length === 0 && recurring.length === 0 && holidays.length === 0 && (
                <p className="text-center text-[#555] py-4">No items for this day</p>
              )}
            </div>
          )
        })()}
      </Modal>

      {/* Add Event Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Event">
        <form onSubmit={handleSubmit} className="space-y-5" key={modalKey}>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Event Type</label>
            <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className="input-field">
              {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Title <span className="text-red-500">*</span></label>
            <IMESafeInput key={`title-${modalKey}`} value={form.title} onValueChange={v => setForm(p => ({ ...p, title: v }))}
              className="input-field" placeholder="Event title" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Date <span className="text-red-500">*</span></label>
              <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                className="input-field" style={{ colorScheme: 'dark' }} required />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#ccc] mb-2">Time</label>
              <input type="time" value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))}
                className="input-field" style={{ colorScheme: 'dark' }} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#ccc] mb-2">Notes</label>
            <IMESafeTextarea key={`notes-${modalKey}`} value={form.notes} onValueChange={v => setForm(p => ({ ...p, notes: v }))}
              className="input-field resize-none" rows={2} placeholder="Optional notes..." />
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
              {submitting ? 'Adding...' : 'Add Event'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

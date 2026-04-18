'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { CalendarEvent } from '@/lib/types'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, TrashIcon, EditIcon, XIcon } from '@/components/Icons'

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']

const EVENT_COLORS: Record<string, { chip: string; dot: string }> = {
  blue:   { chip: 'bg-blue-100 text-blue-700',   dot: 'bg-blue-500' },
  green:  { chip: 'bg-green-100 text-green-700', dot: 'bg-green-500' },
  red:    { chip: 'bg-red-100 text-red-600',     dot: 'bg-red-500' },
  purple: { chip: 'bg-purple-100 text-purple-700', dot: 'bg-purple-500' },
  yellow: { chip: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-500' },
}

function toDS(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
}

type Modal = { mode: 'create'; date: string } | { mode: 'edit'; event: CalendarEvent }

export default function CalendarPage() {
  const supabase = createClient()
  const today = new Date()
  const [year, setYear]     = useState(today.getFullYear())
  const [month, setMonth]   = useState(today.getMonth())
  const [selDate, setSelDate] = useState(toDS(today.getFullYear(), today.getMonth(), today.getDate()))
  const [events, setEvents]   = useState<CalendarEvent[]>([])
  const [modal, setModal]     = useState<Modal | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [userId, setUserId]   = useState<string | null>(null)

  // Form state
  const [fTitle, setFTitle] = useState('')
  const [fDate, setFDate]   = useState('')
  const [fTime, setFTime]   = useState('')
  const [fColor, setFColor] = useState<CalendarEvent['color']>('blue')
  const [fErr, setFErr]     = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserId(user.id)
    })
    supabase.from('events').select('*').order('date', { ascending: true })
      .then(({ data }) => { if (data) setEvents(data) })
  }, [])

  /* ── calendar grid helpers ── */
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prevMonthDays = new Date(year, month, 0).getDate()
  const todayDS = toDS(today.getFullYear(), today.getMonth(), today.getDate())

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  function eventsOn(ds: string) {
    return events.filter(e => e.date === ds)
  }

  /* ── modal helpers ── */
  function openCreate(ds: string) {
    setFTitle(''); setFDate(ds); setFTime(''); setFColor('blue'); setFErr('')
    setModal({ mode: 'create', date: ds })
  }
  function openEdit(ev: CalendarEvent) {
    setFTitle(ev.title); setFDate(ev.date); setFTime(ev.time || ''); setFColor(ev.color); setFErr('')
    setModal({ mode: 'edit', event: ev })
  }

  async function saveEvent() {
    if (!fTitle.trim()) { setFErr('Title is required'); return }
    if (!fDate) { setFErr('Date is required'); return }

    if (modal?.mode === 'create') {
      const { data } = await supabase.from('events')
        .insert({ title: fTitle.trim(), date: fDate, time: fTime || null, color: fColor, user_id: userId })
        .select().single()
      if (data) setEvents(prev => [...prev, data].sort((a, b) => a.date.localeCompare(b.date)))
    } else if (modal?.mode === 'edit') {
      const id = modal.event.id
      await supabase.from('events')
        .update({ title: fTitle.trim(), date: fDate, time: fTime || null, color: fColor })
        .eq('id', id)
      setEvents(prev => prev.map(e => e.id === id
        ? { ...e, title: fTitle.trim(), date: fDate, time: fTime || null, color: fColor }
        : e).sort((a, b) => a.date.localeCompare(b.date))
      )
    }
    setModal(null)
  }

  async function deleteEvent(id: string) {
    await supabase.from('events').delete().eq('id', id)
    setEvents(prev => prev.filter(e => e.id !== id))
    setConfirmId(null)
  }

  /* ── render grid cells ── */
  const cells: { ds: string; current: boolean; day: number }[] = []
  for (let i = 0; i < firstDay; i++) {
    cells.push({ ds: toDS(year, month - 1, prevMonthDays - firstDay + 1 + i), current: false, day: prevMonthDays - firstDay + 1 + i })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ ds: toDS(year, month, d), current: true, day: d })
  }
  const remaining = 42 - cells.length
  for (let d = 1; d <= remaining; d++) {
    cells.push({ ds: toDS(year, month + 1, d), current: false, day: d })
  }

  const selEvents = eventsOn(selDate)

  return (
    <div className="flex h-full overflow-hidden">
      {/* Calendar grid */}
      <div className="flex-1 flex flex-col overflow-hidden p-4 lg:p-6">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">{MONTHS[month]} {year}</h2>
          <div className="flex items-center gap-1">
            <button onClick={prevMonth} className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition">
              <ChevronLeftIcon className="w-4 h-4 text-gray-500" />
            </button>
            <button
              onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); setSelDate(todayDS) }}
              className="px-3 h-8 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition"
            >Today</button>
            <button onClick={nextMonth} className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition">
              <ChevronRightIcon className="w-4 h-4 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 mb-1">
          {DAYS.map(d => (
            <div key={d} className="text-center text-xs font-semibold text-gray-400 py-1.5">{d}</div>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 flex-1 gap-px bg-gray-200 rounded-xl overflow-hidden border border-gray-200">
          {cells.map((cell, i) => {
            const evs = eventsOn(cell.ds)
            const isToday = cell.ds === todayDS
            const isSel   = cell.ds === selDate
            return (
              <div
                key={i}
                onClick={() => setSelDate(cell.ds)}
                className={`bg-white p-1.5 cursor-pointer transition-colors min-h-[72px]
                  ${isSel ? 'bg-primary-50' : 'hover:bg-gray-50'}
                  ${!cell.current ? 'opacity-40' : ''}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium mb-1 mx-auto
                  ${isToday ? 'bg-primary text-white font-bold' : 'text-gray-700'}`}>
                  {cell.day}
                </div>
                <div className="space-y-px">
                  {evs.slice(0, 2).map(ev => (
                    <div key={ev.id} className={`text-[10px] font-medium px-1 py-0.5 rounded truncate ${EVENT_COLORS[ev.color]?.chip ?? 'bg-blue-100 text-blue-700'}`}>
                      {ev.title}
                    </div>
                  ))}
                  {evs.length > 2 && (
                    <div className="text-[10px] text-gray-400 px-1">+{evs.length - 2} more</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Detail panel */}
      <div className="hidden lg:flex w-72 flex-col border-l border-gray-200 bg-white flex-shrink-0 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div>
            <p className="font-semibold text-gray-900 text-sm">
              {new Date(selDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <p className="text-xs text-gray-400">{selEvents.length} event{selEvents.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={() => openCreate(selDate)}
            className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center hover:bg-primary-dark transition"
          >
            <PlusIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {selEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2">
              <p className="text-sm">No events</p>
              <button onClick={() => openCreate(selDate)} className="text-xs text-primary font-medium hover:underline">
                Add event
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {selEvents.map(ev => (
                <div key={ev.id} className="p-3 rounded-lg border border-gray-100 hover:border-gray-200 group">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${EVENT_COLORS[ev.color]?.dot ?? 'bg-blue-500'}`} />
                      <p className="text-sm font-medium text-gray-900 truncate">{ev.title}</p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition flex-shrink-0">
                      <button onClick={() => openEdit(ev)} className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-700">
                        <EditIcon className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setConfirmId(ev.id)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {ev.time && <p className="text-xs text-gray-400 mt-1 ml-4">{ev.time}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Event modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-sm">
            <div className="flex items-center justify-between p-5 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">
                {modal.mode === 'create' ? 'New Event' : 'Edit Event'}
              </h3>
              <button onClick={() => setModal(null)} className="text-gray-400 hover:text-gray-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              {fErr && <p className="text-sm text-red-500">{fErr}</p>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Title *</label>
                <input
                  value={fTitle}
                  onChange={e => setFTitle(e.target.value)}
                  placeholder="Event title"
                  className="w-full px-3 py-2.5 border-[1.5px] border-gray-200 rounded-lg text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/10 transition"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Date *</label>
                  <input
                    type="date"
                    value={fDate}
                    onChange={e => setFDate(e.target.value)}
                    className="w-full px-3 py-2.5 border-[1.5px] border-gray-200 rounded-lg text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/10 transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Time</label>
                  <input
                    type="time"
                    value={fTime}
                    onChange={e => setFTime(e.target.value)}
                    className="w-full px-3 py-2.5 border-[1.5px] border-gray-200 rounded-lg text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/10 transition"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
                <div className="flex gap-2">
                  {(Object.keys(EVENT_COLORS) as CalendarEvent['color'][]).map(c => (
                    <button
                      key={c}
                      onClick={() => setFColor(c)}
                      className={`w-7 h-7 rounded-full transition-transform ${EVENT_COLORS[c].dot}
                        ${fColor === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-110'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t border-gray-200 justify-end">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={saveEvent} className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark">
                {modal.mode === 'create' ? 'Add Event' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {confirmId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm">
            <h3 className="font-semibold text-gray-900 mb-1">Delete event?</h3>
            <p className="text-sm text-gray-500 mb-5">This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmId(null)} className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={() => deleteEvent(confirmId)} className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

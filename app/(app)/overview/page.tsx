import { createClient } from '@/lib/supabase/server'
import type { Note, CalendarEvent, BusinessItem } from '@/lib/types'

function greeting(name: string) {
  const h = new Date().getHours()
  const time = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  return `${time}, ${name.split(' ')[0]} 👋`
}

function fmtDate(ds: string) {
  const d = new Date(ds + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const PRIORITY_COLOR: Record<string, string> = {
  high:   'bg-red-100 text-red-600',
  medium: 'bg-yellow-100 text-yellow-700',
  low:    'bg-green-100 text-green-700',
}

export default async function OverviewPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const name = (user?.user_metadata?.full_name as string) || user?.email?.split('@')[0] || 'there'

  const today = new Date().toISOString().slice(0, 10)
  const weekEnd = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)

  const [{ data: notes }, { data: events }, { data: biz }] = await Promise.all([
    supabase.from('notes').select('*').order('updated_at', { ascending: false }),
    supabase.from('events').select('*').gte('date', today).order('date', { ascending: true }),
    supabase.from('business_items').select('*').order('updated_at', { ascending: false }),
  ])

  const totalNotes = notes?.length ?? 0
  const upcomingCount = events?.filter(e => e.date <= weekEnd).length ?? 0
  const totalBiz = biz?.length ?? 0
  const highPriority = biz?.filter(b => b.priority === 'high').length ?? 0

  const recentNotes = (notes as Note[] | null)?.slice(0, 4) ?? []
  const upcomingEvents = (events as CalendarEvent[] | null)?.slice(0, 5) ?? []
  const priorityTasks = (biz as BusinessItem[] | null)?.filter(b => b.priority === 'high').slice(0, 4) ?? []

  const STATS = [
    { label: 'Total Notes', value: totalNotes, color: 'bg-blue-50 text-blue-600', dot: 'bg-blue-500' },
    { label: 'Upcoming Events', value: upcomingCount, color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
    { label: 'Work Tasks', value: totalBiz, color: 'bg-purple-50 text-purple-600', dot: 'bg-purple-500' },
    { label: 'High Priority', value: highPriority, color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  ]

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{greeting(name)}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {STATS.map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 shadow-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className={`w-2 h-2 rounded-full ${s.dot}`} />
              <span className="text-xs font-medium text-gray-500">{s.label}</span>
            </div>
            <p className={`text-3xl font-bold ${s.color.split(' ')[1]}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Notes */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Recent Notes</h2>
            <a href="/notes" className="text-xs text-primary font-medium hover:underline">View all</a>
          </div>
          {recentNotes.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No notes yet</p>
          ) : (
            <div className="space-y-2">
              {recentNotes.map(n => (
                <a href="/notes" key={n.id} className="block p-3 rounded-lg hover:bg-gray-50 transition">
                  <p className="text-sm font-medium text-gray-900 truncate">{n.title || 'Untitled'}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{n.body?.slice(0, 60) || 'Empty note'}</p>
                  <p className="text-[11px] text-gray-300 mt-1">{fmtTime(n.updated_at)}</p>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Upcoming Events</h2>
            <a href="/calendar" className="text-xs text-primary font-medium hover:underline">View all</a>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No upcoming events</p>
          ) : (
            <div className="space-y-2">
              {upcomingEvents.map(ev => (
                <div key={ev.id} className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50">
                  <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center text-center flex-shrink-0">
                    <span className="text-[10px] font-bold text-primary leading-none">
                      {new Date(ev.date + 'T00:00:00').getDate()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{ev.title}</p>
                    <p className="text-xs text-gray-400">{fmtDate(ev.date)}{ev.time ? ` · ${ev.time}` : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* High Priority Tasks */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Priority Tasks</h2>
            <a href="/business" className="text-xs text-primary font-medium hover:underline">View all</a>
          </div>
          {priorityTasks.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No high-priority tasks</p>
          ) : (
            <div className="space-y-2">
              {priorityTasks.map(t => (
                <div key={t.id} className="p-3 rounded-lg hover:bg-gray-50 transition">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${PRIORITY_COLOR[t.priority]}`}>
                      {t.priority.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-900 truncate">{t.title || 'Untitled'}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{t.body?.slice(0, 50) || ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

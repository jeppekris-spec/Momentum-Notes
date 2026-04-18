'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { BusinessItem } from '@/lib/types'
import { PlusIcon, SearchIcon, TrashIcon, ArrowLeftIcon } from '@/components/Icons'

type Priority = 'all' | 'high' | 'medium' | 'low'

const PRIORITY_STYLES: Record<string, { badge: string; dot: string }> = {
  high:   { badge: 'bg-red-100 text-red-600',     dot: 'bg-red-400' },
  medium: { badge: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-400' },
  low:    { badge: 'bg-green-100 text-green-700',  dot: 'bg-green-400' },
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function BusinessPage() {
  const supabase = createClient()
  const [items, setItems]       = useState<BusinessItem[]>([])
  const [selected, setSelected] = useState<BusinessItem | null>(null)
  const [search, setSearch]     = useState('')
  const [filter, setFilter]     = useState<Priority>('all')
  const [showEditor, setShowEditor] = useState(false)
  const [saving, setSaving]     = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [newModal, setNewModal]  = useState(false)
  const [userId, setUserId]      = useState<string | null>(null)
  const [nTitle, setNTitle]      = useState('')
  const [nPriority, setNPriority] = useState<BusinessItem['priority']>('medium')
  const saveTimer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserId(user.id)
    })
    supabase.from('business_items').select('*').order('updated_at', { ascending: false })
      .then(({ data }) => { if (data) setItems(data) })
  }, [])

  const filtered = items.filter(i => {
    const matchSearch = (i.title + i.body).toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || i.priority === filter
    return matchSearch && matchFilter
  })

  async function createItem() {
    if (!nTitle.trim()) return
    const { data } = await supabase.from('business_items')
      .insert({ title: nTitle.trim(), body: '', priority: nPriority, user_id: userId })
      .select().single()
    if (data) {
      setItems(prev => [data, ...prev])
      setSelected(data)
      setShowEditor(true)
      setNewModal(false)
      setNTitle('')
      setNPriority('medium')
    }
  }

  function selectItem(item: BusinessItem) {
    setSelected(item)
    setShowEditor(true)
  }

  const autoSave = useCallback((id: string, field: 'title' | 'body', value: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i))
    setSelected(prev => prev?.id === id ? { ...prev, [field]: value } : prev)
    clearTimeout(saveTimer.current)
    setSaving(true)
    saveTimer.current = setTimeout(async () => {
      await supabase.from('business_items')
        .update({ [field]: value, updated_at: new Date().toISOString() })
        .eq('id', id)
      setSaving(false)
    }, 600)
  }, [supabase])

  async function changePriority(id: string, priority: BusinessItem['priority']) {
    await supabase.from('business_items').update({ priority }).eq('id', id)
    setItems(prev => prev.map(i => i.id === id ? { ...i, priority } : i))
    setSelected(prev => prev?.id === id ? { ...prev, priority } : prev)
  }

  async function deleteItem(id: string) {
    await supabase.from('business_items').delete().eq('id', id)
    setItems(prev => prev.filter(i => i.id !== id))
    if (selected?.id === id) { setSelected(null); setShowEditor(false) }
    setConfirmId(null)
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* List panel */}
      <div className={`${showEditor ? 'hidden md:flex' : 'flex'} w-full md:w-72 lg:w-80 flex-col border-r border-gray-200 bg-white flex-shrink-0`}>
        {/* Search + new */}
        <div className="flex items-center gap-2 p-4 border-b border-gray-200">
          <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            <SearchIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
          <button
            onClick={() => setNewModal(true)}
            className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center hover:bg-primary-dark transition flex-shrink-0"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Priority filter */}
        <div className="flex gap-1 p-3 border-b border-gray-200">
          {(['all','high','medium','low'] as Priority[]).map(p => (
            <button
              key={p}
              onClick={() => setFilter(p)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition
                ${filter === p ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
            >
              {p}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2 p-8">
              <p className="text-sm">{search ? 'No results' : 'No tasks yet'}</p>
              {!search && (
                <button onClick={() => setNewModal(true)} className="text-xs text-primary font-medium hover:underline">
                  Create your first task
                </button>
              )}
            </div>
          ) : (
            filtered.map(item => (
              <div
                key={item.id}
                onClick={() => selectItem(item)}
                className={`px-4 py-3.5 border-b border-gray-100 cursor-pointer transition-colors
                  ${selected?.id === item.id ? 'bg-primary-50 border-l-2 border-l-primary' : 'hover:bg-gray-50'}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${PRIORITY_STYLES[item.priority].badge}`}>
                    {item.priority.toUpperCase()}
                  </span>
                </div>
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {item.title || <span className="text-gray-400 font-normal">Untitled</span>}
                </p>
                <p className="text-xs text-gray-400 truncate mt-0.5">
                  {item.body?.slice(0, 60) || 'No content'}
                </p>
                <p className="text-[11px] text-gray-300 mt-1">{fmtDate(item.updated_at)}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Editor panel */}
      <div className={`${showEditor ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden`}>
        {selected ? (
          <>
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-gray-200 bg-white flex-shrink-0">
              <button
                onClick={() => setShowEditor(false)}
                className="md:hidden flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"
              >
                <ArrowLeftIcon className="w-4 h-4" /> Tasks
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{saving ? 'Saving…' : 'Auto-saved'}</span>
                {/* Priority switcher */}
                <div className="flex gap-1">
                  {(['high','medium','low'] as BusinessItem['priority'][]).map(p => (
                    <button
                      key={p}
                      onClick={() => changePriority(selected.id, p)}
                      className={`text-[10px] font-semibold px-2 py-1 rounded capitalize transition
                        ${selected.priority === p ? PRIORITY_STYLES[p].badge : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setConfirmId(selected.id)}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition"
              >
                <TrashIcon className="w-4 h-4" /> Delete
              </button>
            </div>

            <div className="px-6 pt-6 pb-2 flex-shrink-0">
              <input
                key={selected.id + '-title'}
                defaultValue={selected.title}
                onChange={e => autoSave(selected.id, 'title', e.target.value)}
                placeholder="Task title"
                className="w-full text-2xl font-bold text-gray-900 outline-none placeholder:text-gray-300 bg-transparent"
              />
              <p className="text-xs text-gray-300 mt-1">{fmtDate(selected.updated_at)}</p>
            </div>

            <div className="mx-6 h-px bg-gray-100" />

            <textarea
              key={selected.id + '-body'}
              defaultValue={selected.body}
              onChange={e => autoSave(selected.id, 'body', e.target.value)}
              placeholder="Task notes…"
              className="flex-1 resize-none px-6 py-4 text-sm text-gray-700 outline-none placeholder:text-gray-300 bg-transparent leading-relaxed"
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-3">
            <svg viewBox="0 0 24 24" className="w-12 h-12 stroke-current fill-none stroke-[1.25] opacity-30 [stroke-linecap:round] [stroke-linejoin:round]">
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
            </svg>
            <p className="text-sm">Select a task or create a new one</p>
            <button onClick={() => setNewModal(true)} className="text-sm text-primary font-medium hover:underline">
              + New task
            </button>
          </div>
        )}
      </div>

      {/* New task modal */}
      {newModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-6">
            <h3 className="font-semibold text-gray-900 mb-4">New Task</h3>
            <div className="space-y-3">
              <input
                value={nTitle}
                onChange={e => setNTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && createItem()}
                placeholder="Task title"
                autoFocus
                className="w-full px-3 py-2.5 border-[1.5px] border-gray-200 rounded-lg text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/10 transition"
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                <div className="flex gap-2">
                  {(['high','medium','low'] as BusinessItem['priority'][]).map(p => (
                    <button
                      key={p}
                      onClick={() => setNPriority(p)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize transition
                        ${nPriority === p ? PRIORITY_STYLES[p].badge : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={() => setNewModal(false)} className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button onClick={createItem} className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary-dark">
                Create Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {confirmId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm">
            <h3 className="font-semibold text-gray-900 mb-1">Delete task?</h3>
            <p className="text-sm text-gray-500 mb-5">This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setConfirmId(null)} className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
              <button onClick={() => deleteItem(confirmId)} className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Note } from '@/lib/types'
import { PlusIcon, SearchIcon, TrashIcon, ArrowLeftIcon } from '@/components/Icons'

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function NotesPage() {
  const supabase = createClient()
  const [notes, setNotes] = useState<Note[]>([])
  const [selected, setSelected] = useState<Note | null>(null)
  const [search, setSearch] = useState('')
  const [showEditor, setShowEditor] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserId(user.id)
    })
    supabase.from('notes').select('*').order('updated_at', { ascending: false })
      .then(({ data }) => { if (data) setNotes(data) })
  }, [])

  const filtered = notes.filter(n =>
    (n.title + n.body).toLowerCase().includes(search.toLowerCase())
  )

  async function createNote() {
    const { data, error } = await supabase.from('notes')
      .insert({ title: '', body: '', user_id: userId })
      .select().single()
    if (data) {
      setNotes(prev => [data, ...prev])
      setSelected(data)
      setShowEditor(true)
    }
  }

  function selectNote(note: Note) {
    setSelected(note)
    setShowEditor(true)
  }

  const autoSave = useCallback((id: string, field: 'title' | 'body', value: string) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, [field]: value } : n))
    setSelected(prev => prev?.id === id ? { ...prev, [field]: value } : prev)
    clearTimeout(saveTimer.current)
    setSaving(true)
    saveTimer.current = setTimeout(async () => {
      await supabase.from('notes')
        .update({ [field]: value, updated_at: new Date().toISOString() })
        .eq('id', id)
      setSaving(false)
    }, 600)
  }, [supabase])

  async function deleteNote(id: string) {
    await supabase.from('notes').delete().eq('id', id)
    setNotes(prev => prev.filter(n => n.id !== id))
    if (selected?.id === id) { setSelected(null); setShowEditor(false) }
    setConfirmId(null)
  }

  return (
    <div className="flex h-full overflow-hidden">
      {/* List panel */}
      <div className={`${showEditor ? 'hidden md:flex' : 'flex'} w-full md:w-72 lg:w-80 flex-col border-r border-gray-200 bg-white flex-shrink-0`}>
        {/* Header */}
        <div className="flex items-center gap-2 p-4 border-b border-gray-200">
          <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
            <SearchIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
            />
          </div>
          <button
            onClick={createNote}
            className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center hover:bg-primary-dark transition flex-shrink-0"
          >
            <PlusIcon className="w-4 h-4" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2 p-8">
              <p className="text-sm">{search ? 'No results' : 'No notes yet'}</p>
              {!search && (
                <button onClick={createNote} className="text-xs text-primary font-medium hover:underline">
                  Create your first note
                </button>
              )}
            </div>
          ) : (
            filtered.map(note => (
              <div
                key={note.id}
                onClick={() => selectNote(note)}
                className={`px-4 py-3.5 border-b border-gray-100 cursor-pointer transition-colors
                  ${selected?.id === note.id ? 'bg-primary-50 border-l-2 border-l-primary' : 'hover:bg-gray-50'}`}
              >
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {note.title || <span className="text-gray-400 font-normal">Untitled</span>}
                </p>
                <p className="text-xs text-gray-400 truncate mt-0.5">
                  {note.body?.slice(0, 70) || 'Empty note'}
                </p>
                <p className="text-[11px] text-gray-300 mt-1">{fmtDate(note.updated_at)}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Editor panel */}
      <div className={`${showEditor ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden`}>
        {selected ? (
          <>
            {/* Editor toolbar */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-gray-200 bg-white flex-shrink-0">
              <button
                onClick={() => setShowEditor(false)}
                className="md:hidden flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"
              >
                <ArrowLeftIcon className="w-4 h-4" /> Notes
              </button>
              <span className="text-xs text-gray-400">{saving ? 'Saving…' : 'Auto-saved'}</span>
              <button
                onClick={() => setConfirmId(selected.id)}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition"
              >
                <TrashIcon className="w-4 h-4" /> Delete
              </button>
            </div>

            {/* Title */}
            <div className="px-6 pt-6 pb-2 flex-shrink-0">
              <input
                key={selected.id + '-title'}
                defaultValue={selected.title}
                onChange={e => autoSave(selected.id, 'title', e.target.value)}
                placeholder="Note title"
                className="w-full text-2xl font-bold text-gray-900 outline-none placeholder:text-gray-300 bg-transparent"
              />
              <p className="text-xs text-gray-300 mt-1">{fmtDate(selected.updated_at)}</p>
            </div>

            {/* Divider */}
            <div className="mx-6 h-px bg-gray-100" />

            {/* Body */}
            <textarea
              key={selected.id + '-body'}
              defaultValue={selected.body}
              onChange={e => autoSave(selected.id, 'body', e.target.value)}
              placeholder="Start writing…"
              className="flex-1 resize-none px-6 py-4 text-sm text-gray-700 outline-none placeholder:text-gray-300 bg-transparent leading-relaxed"
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-3">
            <svg viewBox="0 0 24 24" className="w-12 h-12 stroke-current fill-none stroke-[1.25] opacity-30 [stroke-linecap:round] [stroke-linejoin:round]">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
            <p className="text-sm">Select a note or create a new one</p>
            <button
              onClick={createNote}
              className="text-sm text-primary font-medium hover:underline"
            >+ New note</button>
          </div>
        )}
      </div>

      {/* Delete confirm dialog */}
      {confirmId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm">
            <h3 className="font-semibold text-gray-900 mb-1">Delete note?</h3>
            <p className="text-sm text-gray-500 mb-5">This cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmId(null)}
                className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50"
              >Cancel</button>
              <button
                onClick={() => deleteNote(confirmId)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600"
              >Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

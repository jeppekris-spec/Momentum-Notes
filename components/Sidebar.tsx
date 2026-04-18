'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import MNLogo from './MNLogo'
import { OverviewIcon, NotesIcon, CalendarIcon, BusinessIcon, LogOutIcon } from './Icons'
import { createClient } from '@/lib/supabase/client'

const NAV = [
  { href: '/overview', label: 'Overview', Icon: OverviewIcon },
  { href: '/notes',    label: 'Notes',    Icon: NotesIcon },
  { href: '/calendar', label: 'Calendar', Icon: CalendarIcon },
  { href: '/business', label: 'Business', Icon: BusinessIcon },
]

export default function Sidebar({ user }: { user: User }) {
  const pathname = usePathname()
  const router = useRouter()
  const initials = (user.user_metadata?.full_name as string)?.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)
    || user.email?.slice(0, 2).toUpperCase()
    || 'MN'

  async function logout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <nav className="hidden md:flex w-60 min-w-[240px] flex-col h-screen bg-white border-r border-gray-200 flex-shrink-0">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-5 flex-shrink-0">
          <MNLogo size="sm" />
          <span className="text-[15px] font-bold text-gray-900 truncate">Momentum Notes</span>
        </div>

        {/* Nav */}
        <div className="flex-1 px-2 overflow-y-auto">
          {NAV.map(({ href, label, Icon }) => {
            const active = pathname === href
            return (
              <Link key={href} href={href} className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg mb-0.5 transition-colors relative
                ${active ? 'bg-primary-50' : 'hover:bg-gray-50'}`}>
                <div className={`w-[30px] h-[30px] rounded-[7px] flex items-center justify-center flex-shrink-0
                  ${active ? 'bg-primary-100' : 'bg-gray-100'}`}>
                  <Icon className={`w-4 h-4 ${active ? 'text-primary' : 'text-gray-500'}`} />
                </div>
                <span className={`text-sm ${active ? 'font-semibold text-primary' : 'font-medium text-gray-600'}`}>
                  {label}
                </span>
                {active && (
                  <span className="absolute right-0 top-1 bottom-1 w-0.5 bg-primary rounded-l" />
                )}
              </Link>
            )
          })}
        </div>

        <div className="h-px bg-gray-200 mx-2" />

        {/* User */}
        <div className="group px-3.5 py-3 flex items-center gap-2.5 cursor-pointer relative">
          <div className="w-[34px] h-[34px] rounded-full bg-primary-50 flex items-center justify-center text-[11px] font-bold text-primary flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-gray-900 truncate">
              {(user.user_metadata?.full_name as string) || 'User'}
            </p>
            <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
          </div>
          <button
            onClick={logout}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500"
            title="Sign out"
          >
            <LogOutIcon className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* ── Mobile bottom nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex z-50">
        {NAV.map(({ href, label, Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href} className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors
              ${active ? 'text-primary' : 'text-gray-400'}`}>
              <Icon className={`w-5 h-5 ${active ? 'text-primary' : 'text-gray-400'}`} />
              {label}
            </Link>
          )
        })}
      </nav>
    </>
  )
}

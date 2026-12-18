import { Link, useLocation } from 'react-router-dom'
import { TOURNAMENT_CONFIG } from '../config/tournament'
import { useApp } from '../context'
import { HomeIcon, RadioIcon, ShieldIcon, TrophyIcon, TvIcon, UnoMark, UserPlusIcon } from './Icons'
import RulesButton from './RulesButton'

// Responsive Black UNO Top Bar tuned cleanly for Mobile (bottom bar), iPad (768px-1024px), and Desktop (1280px+).
export default function NavBar() {
  const { pathname } = useLocation()
  const { session, isAdmin } = useApp()
  const status = session?.status
  const isLive = ['closed', 'round1', 'round2', 'round3', 'playoff', 'final', 'done'].includes(status)

  const links = [
    { to: '/', label: 'Home', short: 'Home', Icon: HomeIcon, active: pathname === '/' || pathname === '/home' },
    ...(status === 'registration'
      ? [{ to: '/join', label: 'Join', short: 'Join', Icon: UserPlusIcon, active: pathname === '/join' }]
      : []),
    ...(isLive
      ? [{ to: '/session', label: status === 'done' ? 'Results' : 'Live', short: status === 'done' ? 'Results' : 'Live', Icon: RadioIcon, active: pathname === '/session' || pathname === '/live', liveDot: status !== 'done' && status !== 'closed' }]
      : []),
    { to: '/leaderboards', label: 'Leaderboards', short: 'Scores', Icon: TrophyIcon, active: pathname === '/leaderboards' },
  ]

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/15 bg-uno-black/95">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-3 lg:gap-5">
            <Link to="/" className="flex shrink-0 items-center gap-2">
              <UnoMark className="size-7" />
              <span className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                {TOURNAMENT_CONFIG.appName}
              </span>
            </Link>

            {/* iPad & Desktop Segmented Pill Nav */}
            <nav aria-label="Main" className="hidden items-center gap-1 rounded-full border border-white/20 bg-uno-card p-1 md:flex">
              {links.map((item) => {
                const Icon = item.Icon
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={item.active ? 'page' : undefined}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition lg:px-3.5 ${
                      item.active
                        ? 'bg-white text-uno-black'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{item.label}</span>
                    {item.liveDot && (
                      <span className="size-2 rounded-full bg-uno-green animate-live-pulse" aria-hidden="true" />
                    )}
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/display"
              title="Open Projector Mode"
              className="hidden min-h-9 items-center gap-1.5 rounded-full border border-white/30 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white shadow-[2px_2px_0_0_rgba(255,255,255,0.2)] transition hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-white sm:inline-flex"
            >
              <TvIcon className="size-3.5 text-uno-blue" />
              <span className="hidden lg:inline">Projector</span>
            </Link>
            <RulesButton />
            <Link
              to="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-uno-yellow bg-uno-yellow px-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-uno-black shadow-[2px_2px_0_0_#FFFFFF] transition hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_0_#FFFFFF] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <ShieldIcon className="size-3.5" />
              <span className="hidden sm:inline">{isAdmin ? 'Admin' : 'Organiser'}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-white/20 bg-uno-black pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch">
          {links.map((item) => {
            const Icon = item.Icon
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={item.active ? 'page' : undefined}
                className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                  item.active ? 'bg-white text-uno-black' : 'text-white/75 hover:text-white'
                }`}
              >
                <span className="relative">
                  <Icon className="size-5" />
                  {item.liveDot && (
                    <span className="absolute -right-1 -top-0.5 size-2 rounded-full bg-uno-green animate-live-pulse" />
                  )}
                </span>
                <span>{item.short}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}

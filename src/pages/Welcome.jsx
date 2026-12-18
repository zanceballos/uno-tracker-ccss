import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import { CrownIcon, TvIcon } from '../components/Icons'
import LeaveTeam from '../components/LeaveTeam'
import Modal from '../components/Modal'
import TeamBadge from '../components/TeamBadge'
import TeamDetails from '../components/TeamDetails'
import { resolveTeamColor } from '../components/teamColors'
import UnoCardShowcase from '../components/three/UnoCardShowcase'
import { STATUS_META, TOURNAMENT_CONFIG } from '../config/tournament'
import { useApp } from '../context'
import { fmtDate } from '../fmtDate'
import usePast from '../hooks/usePast'

export default function Welcome() {
  const { session, myTeam, teams, players, loading } = useApp()
  const { past } = usePast()
  const [detail, setDetail] = useState(null)
  const navigate = useNavigate()

  const status = session?.status ?? 'upcoming'
  const meta = STATUS_META[status] ?? STATUS_META.upcoming
  const isLive = ['closed', 'round1', 'round2', 'round3', 'playoff', 'final', 'done'].includes(status)
  const myColor = myTeam ? resolveTeamColor(myTeam) : null
  const activeTeamsCount = teams.filter((t) => t.members?.length).length

  const topWinner = past
    .filter((s) => s.standings?.length)
    .map((s) => ({ ...s.standings[0], id: s.id, session: s.name, date: s.date }))
    .sort((a, b) => b.points - a.points || (b.date?.seconds ?? 0) - (a.date?.seconds ?? 0))[0] ?? null

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {/* 01 / HERO TOURNAMENT PASS */}
      <div className="uno-wild-frame rounded-3xl">
        <section className="rounded-[21px] bg-uno-black p-5 sm:p-7 lg:p-8">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_15rem] lg:grid-cols-[1fr_18rem] lg:gap-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="uno-stamp">
                  {['round1', 'round2', 'round3', 'playoff', 'final'].includes(status) && (
                    <span className="size-2 rounded-full bg-uno-green animate-live-pulse" />
                  )}
                  01 / {meta.label}
                </span>
                {session && (
                  <span className="rounded-full border border-white/20 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                    {fmtDate(session.date)}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-3xl font-bold leading-[1.08] text-white sm:text-4xl lg:text-5xl">
                {loading ? 'Loading…' : (session?.name ?? 'Uno Night')}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                {meta.summary}
              </p>

              {/* Boarding-pass 3-stat strip */}
              {session && (
                <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-md sm:gap-3">
                  <div className="flex flex-col items-center justify-center rounded-xl border border-white/20 bg-uno-card px-3 py-2.5 text-center">
                    <span className="flex min-h-7 items-center font-mono text-xl font-extrabold tabular-nums leading-none text-white sm:min-h-8 sm:text-2xl">
                      {players.length}
                    </span>
                    <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Players</span>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-xl border border-white/20 bg-uno-card px-3 py-2.5 text-center">
                    <span className="flex min-h-7 items-center font-mono text-xl font-extrabold tabular-nums leading-none text-uno-yellow sm:min-h-8 sm:text-2xl">
                      {activeTeamsCount || teams.length}
                    </span>
                    <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Teams</span>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-xl border border-white/20 bg-uno-card px-3 py-2.5 text-center">
                    <span className="flex min-h-7 items-center font-mono text-sm font-extrabold uppercase leading-none text-uno-green sm:min-h-8 sm:text-base">
                      {session.mode === 'mixed' ? 'Mixed' : 'Choose'}
                    </span>
                    <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">Mode</span>
                  </div>
                </div>
              )}

              {/* Registered Player Pass */}
              {myTeam && (
                <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-xl border-2 border-white/80 bg-uno-card px-4 py-3 pl-5">
                  <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-1.5 rounded-r-full ${myColor.bar}`} />
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">Your Seat</span>
                    <TeamBadge color={myTeam.color} colorIndex={myTeam.colorIndex} name={myTeam.name} size="sm" pill />
                  </div>
                  <LeaveTeam />
                </div>
              )}

              {/* Dashed Boarding-Pass Divider + Tactile Action Buttons */}
              <div className="mt-6 border-t border-dashed border-white/20 pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  {status === 'registration' && !myTeam && (
                    <Button variant="yellow" size="lg" className="w-full sm:w-auto" onClick={() => navigate('/join')}>
                      Join Tournament →
                    </Button>
                  )}
                  {isLive && (
                    <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={() => navigate('/session')}>
                      {status === 'done' ? 'See Final Results →' : myTeam ? 'Go to My Table →' : 'Watch Live Game →'}
                    </Button>
                  )}
                  <Button variant="secondary" size="md" className="flex-1 sm:flex-none" onClick={() => navigate('/display')}>
                    <TvIcon className="size-3.5 text-uno-blue" />
                    Projector ↗
                  </Button>
                  <Button variant="ghost" size="md" className="flex-1 sm:flex-none" onClick={() => navigate('/leaderboards')}>
                    Leaderboards →
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <UnoCardShowcase mode="hero" />
            </div>
          </div>
        </section>
      </div>

      {/* 02 & 03 / CLEAN 2-CARD ROW (Mobile 1-col, iPad & Desktop equal-height 2-col) */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="uno-panel flex flex-col overflow-hidden rounded-2xl">
          <div aria-hidden="true" className="uno-strip-blue h-2 w-full shrink-0 border-b border-white/15" />
          <div className="flex flex-1 flex-col items-center justify-center gap-5 p-5 text-center sm:p-6 lg:flex-row lg:justify-start lg:text-left">
            <img
              src={TOURNAMENT_CONFIG.qrCodeSrc}
              alt="QR code to open Uno Tracker"
              width="136"
              height="136"
              className="size-32 shrink-0 rounded-xl border-2 border-white bg-white p-2 shadow-[3px_3px_0_0_rgba(255,255,255,0.2)] sm:size-36"
            />
            <div className="min-w-0">
              <span className="uno-stamp">02 / QR PASS</span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                {status === 'registration' ? 'Scan to join' : 'Follow on mobile'}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Point your phone camera at the QR code or open:
              </p>
              <a
                href={TOURNAMENT_CONFIG.liveUrl}
                className="mt-2.5 inline-block break-all font-mono text-xs font-bold text-uno-yellow underline underline-offset-4 hover:text-white"
              >
                {TOURNAMENT_CONFIG.liveUrlDisplay} ↗
              </a>
            </div>
          </div>
        </section>

        <section className="uno-panel flex flex-col overflow-hidden rounded-2xl">
          <div aria-hidden="true" className="uno-strip-yellow h-2 w-full shrink-0 border-b border-white/15" />
          <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
            <div>
              <span className="uno-stamp">03 / WINNER PRIZE</span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                {TOURNAMENT_CONFIG.rewards.title}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">{TOURNAMENT_CONFIG.rewards.subtitle}</p>
            </div>
            <ul className="flex flex-wrap items-center gap-4 border-t border-dashed border-white/18 pt-4">
              {TOURNAMENT_CONFIG.rewards.items.map((r) => (
                <li key={r.name} className="flex flex-col items-center gap-1.5">
                  <img
                    src={r.src}
                    alt={`${r.name} logo`}
                    className="size-14 rounded-full border-2 border-white bg-white object-contain p-1.5 shadow-[2px_2px_0_0_rgba(255,255,255,0.2)]"
                  />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/85">{r.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* 04 / COMPACT REIGNING CHAMPION BANNER */}
      {topWinner && (
        <section className="uno-panel-yellow flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
          <button
            type="button"
            onClick={() => setDetail(topWinner)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 text-left"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-uno-black bg-uno-yellow text-uno-black shadow-[3px_3px_0_0_#FFFFFF]">
              <CrownIcon className="size-6" />
            </span>
            <div className="min-w-0">
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-[0.12em] text-uno-yellow">
                04 / HALL OF FAME · BEST TEAM OVERALL
              </span>
              <p className="mt-0.5 truncate font-display text-xl font-bold text-white">
                {topWinner.members?.length ? topWinner.members.join(', ') : topWinner.name}
              </p>
              <p className="font-mono text-xs text-ink-muted">
                {topWinner.name} · {topWinner.points} PTS · {topWinner.session}
              </p>
            </div>
          </button>

          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
            <Link
              to="/hall-of-fame"
              className="inline-flex h-10 flex-1 items-center justify-center whitespace-nowrap rounded-full border-2 border-uno-yellow bg-uno-yellow px-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-uno-black shadow-[3px_3px_0_0_#FFFFFF] transition hover:-translate-x-[1px] hover:-translate-y-[1px] sm:flex-none"
            >
              3D Hall of Fame →
            </Link>
            <Link
              to="/leaderboards"
              className="inline-flex h-10 flex-1 items-center justify-center whitespace-nowrap rounded-full border-2 border-white bg-uno-elevated px-5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-white shadow-[3px_3px_0_0_rgba(255,255,255,0.28)] transition hover:-translate-x-[1px] hover:-translate-y-[1px] sm:flex-none"
            >
              All Leaderboards →
            </Link>
          </div>
        </section>
      )}

      {detail && (
        <Modal title="Team Details" onClose={() => setDetail(null)}>
          <TeamDetails team={detail} />
        </Modal>
      )}
    </div>
  )
}

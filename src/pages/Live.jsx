import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { CheeringSquadCard, FormatBadge } from '../components/FormatBanner'
import { SearchIcon, TvIcon } from '../components/Icons'
import LiveDot from '../components/LiveDot'
import MatchCard from '../components/MatchCard'
import RoundEndedModal from '../components/RoundEndedModal'
import StandingsTable from '../components/StandingsTable'
import TableSeatingSection from '../components/tableSeating/TableSeatingSection'
import TimerBar from '../components/TimerBar'
import TournamentBracket from '../components/TournamentBracket'
import { MaskedHeadline } from '../components/motion/TactilePrimitives'
import { TOURNAMENT_CONFIG } from '../config/tournament'
import { useApp } from '../context'
import useCountdownTo from '../hooks/useCountdownTo'
import useOnline from '../hooks/useOnline'
import { cardSnap, directionalSheetVariants, getTabDirection } from '../lib/motion'
import { DEFAULT_ROUNDS } from '../logic/flow'

const TABS = [
  { id: 'tables', num: '01', label: 'Tables' },
  { id: 'standings', num: '02', label: 'Standings' },
  { id: 'bracket', num: '03', label: 'Bracket' },
]
const TAB_ORDER = TABS.map((t) => t.id)

export default function Live({ scores = {} }) {
  const { user, session, teams, players, myTeam } = useApp()
  const [q, setQ] = useState('')
  const [tabState, setTabState] = useState({ id: 'tables', dir: 1 })
  const online = useOnline()
  const left = useCountdownTo(session.roundEndsAt)

  const tab = tabState.id
  const setTab = (nextId) => {
    setTabState((prev) => ({
      id: nextId,
      dir: getTabDirection(TAB_ORDER, prev.id, nextId),
    }))
  }

  const stage = session.status
  const round = stage === 'final' || stage === 'playoff' ? stage : stage.replace('round', '')
  const totalRounds = session.rounds ?? DEFAULT_ROUNDS
  const tables = session.seating?.[round] ?? []
  const roundMeta = session.roundMeta?.[round] ?? null
  const byId = Object.fromEntries(teams.map((t) => [t.id, t]))
  const byeTeams = (roundMeta?.byeTeamIds ?? []).map((id) => byId[id]).filter((tm) => tm?.members?.length)
  const myTeamResting = Boolean(myTeam && byeTeams.some((tm) => tm.id === myTeam.id))
  const myTable = (() => {
    if (!myTeam) return null
    if (user?.uid) {
      const bySquad = tables.findIndex((t) =>
        Object.values(t.squads ?? {}).some((ids) => Array.isArray(ids) && ids.includes(user.uid)),
      )
      if (bySquad >= 0) return bySquad + 1
    }
    const byTeam = tables.findIndex((t) => Array.isArray(t?.teams) && t.teams.includes(myTeam.id))
    return byTeam >= 0 ? byTeam + 1 : null
  })()
  const stageTitle = stage === 'final'
    ? 'Grand Final'
    : stage === 'playoff'
      ? 'Tie-Break Play-Off'
      : `Round ${round} of ${totalRounds}`

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <RoundEndedModal session={session} left={left} />

      {/* 1. Broadcast Stage & Boarding-Pass Timer Header */}
      <section className="uno-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <LiveDot connected={online} />
              <span className="uno-stamp">{session.name}</span>
              {roundMeta?.label && <FormatBadge format={roundMeta.format} label={roundMeta.label} />}
            </div>
            <MaskedHeadline
              as="h1"
              text={stageTitle}
              className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl"
            />
          </div>

          <div className="flex items-center gap-2.5">
            {myTable ? (
              <div className="rounded-xl border-2 border-uno-black bg-uno-yellow px-4 py-2 text-center text-uno-black shadow-[3px_3px_0_0_#FFFFFF]">
                <span className="block font-mono text-[10px] font-extrabold uppercase tracking-wider text-uno-black/75">Your Seat</span>
                <span className="font-display text-xl font-bold leading-none">Table {myTable}</span>
              </div>
            ) : myTeamResting ? (
              <div className="rounded-xl border-2 border-uno-yellow bg-uno-yellow/15 px-4 py-2 text-center text-uno-yellow">
                <span className="block font-mono text-[10px] font-extrabold uppercase tracking-wider text-uno-yellow/80">This Round</span>
                <span className="font-display text-lg font-bold leading-none">Cheering Squad</span>
              </div>
            ) : null}
            <Link
              to="/display"
              className="hidden min-h-10 items-center gap-1.5 rounded-full border-2 border-white/80 bg-uno-elevated px-4 font-mono text-xs font-bold uppercase tracking-[0.08em] text-white shadow-[3px_3px_0_0_rgba(255,255,255,0.25)] transition hover:-translate-y-[2px] active:translate-y-[1px] sm:inline-flex"
            >
              <TvIcon className="size-3.5 text-uno-blue" />
              Projector ↗
            </Link>
          </div>
        </div>

        <div className="mt-5 border-t border-dashed border-white/18 pt-5">
          {left == null ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-white/25 bg-uno-black px-4 py-3 text-sm">
              <span className="font-medium text-white/90">
                Take your seats — the 15-minute round clock starts once all tables are ready.
              </span>
              <span className="shrink-0 font-mono text-xl font-extrabold tabular-nums text-uno-yellow">15:00</span>
            </div>
          ) : (
            <TimerBar secondsLeft={left} totalSeconds={TOURNAMENT_CONFIG.roundSeconds} />
          )}
        </div>
      </section>

      {/* 2. Tactile Numbered View Switcher with `layoutId="live-view-pill"` */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Live tournament views" className="inline-grid w-full grid-cols-3 gap-1 rounded-full border-2 border-white/25 bg-uno-card p-1 sm:w-auto">
          {TABS.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`relative min-h-10 cursor-pointer rounded-full px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors sm:px-5 sm:text-xs ${
                  active ? 'text-uno-black' : 'text-ink-muted hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="live-view-pill"
                    transition={cardSnap}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-white"
                  />
                )}
                <span className="relative z-10">
                  <span className="hidden sm:inline opacity-60">{t.num} · </span>{t.label}
                </span>
              </button>
            )
          })}
        </div>

        {tab === 'standings' && (
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              aria-label="Find team or player"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find team or player…"
              className="h-10 w-full rounded-full border border-white/25 bg-uno-card pl-10 pr-4 text-sm font-medium text-white placeholder:text-ink-subtle focus:border-uno-yellow focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* 3. Active View with Directional Sheet Sweep */}
      <AnimatePresence mode="wait" custom={tabState.dir}>
        <motion.div
          key={tab}
          custom={tabState.dir}
          variants={directionalSheetVariants}
          initial="enter"
          animate="center"
          exit="exit"
        >
          {tab === 'tables' && (
            <div className="flex flex-col gap-6">
              <TableSeatingSection
                session={session}
                round={round}
                stageTitle={stageTitle}
                tables={tables}
                teamsById={byId}
                players={players}
                scores={scores}
                myTeamId={myTeam?.id}
                myPlayerId={user?.uid}
                formatMeta={roundMeta}
              />

              {byeTeams.length > 0 && (
                <CheeringSquadCard teams={byeTeams} myTeamId={myTeam?.id} />
              )}

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {tables.map((t, i) => {
                  const tableTeamIds = Array.isArray(t?.teams) ? t.teams : []
                  const seatedTeams = tableTeamIds.map((id) => byId[id]).filter((tm) => tm?.members?.length)
                  if (!seatedTeams.length) return null
                  return (
                    <MatchCard
                      key={`${round}-${i}-${tableTeamIds.join('-')}`}
                      index={i}
                      teams={seatedTeams}
                      squads={t.squads}
                      players={players}
                      score={scores[`${round}_${i}`]}
                      myTeamId={myTeam?.id}
                      myPlayerId={user?.uid}
                      isLive={left != null && left > 0}
                    />
                  )
                })}
                {!tables.length && (
                  <div className="uno-panel col-span-full rounded-2xl p-8 text-center text-sm text-ink-muted">
                    Table assignments will appear shortly.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'standings' && (
            <StandingsTable
              session={session}
              teams={teams}
              scores={scores}
              highlightId={myTeam?.id}
              searchTerm={q}
            />
          )}

          {tab === 'bracket' && (
            <TournamentBracket session={session} teams={teams} scores={scores} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

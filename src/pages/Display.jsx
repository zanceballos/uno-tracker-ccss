import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, useSearchParams } from 'react-router-dom'
import Backdrop from '../components/Backdrop'
import Button from '../components/Button'
import { CheeringSquadCard, FormatBadge } from '../components/FormatBanner'
import { CrownIcon, MaximizeIcon, SparkleIcon, UnoMark, XIcon } from '../components/Icons'
import LiveDot from '../components/LiveDot'
import MatchCard from '../components/MatchCard'
import Podium from '../components/Podium'
import StandingsTable from '../components/StandingsTable'
import TableSeatingSection from '../components/tableSeating/TableSeatingSection'
import TeamBadge from '../components/TeamBadge'
import { resolveTeamColor } from '../components/teamColors'
import UnoCardShowcase from '../components/three/UnoCardShowcase'
import TimerBar from '../components/TimerBar'
import TournamentBracket from '../components/TournamentBracket'
import ChampionCeremony from '../components/motion/ChampionCeremony'
import { MaskedHeadline, RollingNumber } from '../components/motion/TactilePrimitives'
import { useDirectionalValue, useMotionPref } from '../components/motion/motionContext'
import ProjectorStingerHost from '../components/transitions/ProjectorStingerHost'
import { STATUS_META, TOURNAMENT_CONFIG } from '../config/tournament'
import { useApp } from '../context'
import use3DPref from '../hooks/use3DPref'
import useCountdownTo from '../hooks/useCountdownTo'
import useOnline from '../hooks/useOnline'
import useScores from '../hooks/useScores'
import useTransitionQueue from '../hooks/useTransitionQueue'
import { readSfxPref, writeSfxPref } from '../lib/broadcastAudio'
import { directionalSheetVariants, getStageDirection } from '../lib/motion'
import { TRANSITION_TYPES, buildTransitionEvent } from '../lib/transitionEvents'
import { DEFAULT_ROUNDS } from '../logic/flow'
import { finalOrder } from '../logic/ranking'
import { formatTeamHeading } from '../logic/teamName'

// Zero-Chrome Black UNO Projector Mode (/display):
// Bold UNO colors on deep matte black, scroll-linked UNO cards in corners, huge projector typography,
// Firestore-synced Full-Stage Broadcast Stingers, ambient live status ticker, optional Web Audio SFX,
// and seamless handoff into the 4-Act Champion Crown Ceremony.
export default function Display() {
  const { session, teams, players, isAdmin, loading } = useApp()
  const { reduced: motionReduced } = useMotionPref()
  const [searchParams, setSearchParams] = useSearchParams()
  const scores = useScores(session?.id)
  const left = useCountdownTo(session?.roundEndsAt)
  const online = useOnline()
  const { pref, supported, reduced: pref3DReduced, toggle: toggle3D } = use3DPref()
  const reduced = motionReduced || pref3DReduced
  const [fs, setFs] = useState(() => typeof document !== 'undefined' && Boolean(document.fullscreenElement))
  const [sfxEnabled, setSfxEnabled] = useState(readSfxPref)
  const [promotedIds, setPromotedIds] = useState([])
  const [archivedNoticedFor, setArchivedNoticedFor] = useState(null)

  const toggleSfx = () => {
    const next = !sfxEnabled
    setSfxEnabled(next)
    writeSfxPref(next)
  }

  const status = session?.status ?? 'upcoming'
  const direction = useDirectionalValue(status, getStageDirection)

  const meta = STATUS_META[status] ?? STATUS_META.upcoming
  const totalRounds = session?.rounds ?? DEFAULT_ROUNDS
  const isRoundStage = ['round1', 'round2', 'round3', 'playoff', 'final'].includes(status)
  const round = status === 'final' || status === 'playoff' ? status : status.replace('round', '')
  const tables = isRoundStage ? (session?.seating?.[round] ?? []) : []
  const roundMeta = isRoundStage ? (session?.roundMeta?.[round] ?? null) : null
  const byId = Object.fromEntries(teams.map((t) => [t.id, t]))
  const activeTeams = teams.filter((t) => t.members?.length)
  const byeTeams = (roundMeta?.byeTeamIds ?? []).map((id) => byId[id]).filter((tm) => tm?.members?.length)
  const finalRanked = status === 'done' ? finalOrder(activeTeams) : []
  const champion = finalRanked[0] ?? null

  // Ambient live status ticker stats
  const activeTablesCount = tables.filter((t) => t?.teams?.length).length
  const scoredTablesCount = tables.filter((t, i) => t?.teams?.length && Boolean(scores[`${round}_${i}`])).length
  const playingTablesCount = Math.max(0, activeTablesCount - scoredTablesCount)

  const ambientTickerText = (() => {
    if (!online) return 'OFFLINE · Waiting for connection'
    if (status === 'registration') return `LIVE · Registration Open · ${players.length} Player${players.length === 1 ? '' : 's'} Joined`
    if (status === 'closed') return `LIVE · Lineup Locked · ${activeTeams.length} Active Teams`
    if (status === 'done') return 'COMPLETE · Tournament Archived to Hall of Fame'
    if (isRoundStage) {
      const label = status === 'final' ? 'Grand Final' : status === 'playoff' ? 'Tie-Break Play-Off' : `Round ${round}`
      if (activeTablesCount > 0 && playingTablesCount > 0) {
        return `LIVE · ${label} in Progress · ${playingTablesCount}/${activeTablesCount} Table${activeTablesCount === 1 ? '' : 's'} Playing`
      }
      if (activeTablesCount > 0 && playingTablesCount === 0) {
        return `LIVE · ${label} · All ${activeTablesCount} Table${activeTablesCount === 1 ? '' : 's'} Scored`
      }
      return `LIVE · ${label} Ready`
    }
    return `LIVE · ${meta.label}`
  })()

  // Track Champion Ceremony overlay state cleanly
  const ceremonyQuery = searchParams.get('ceremony') === '1'
  const [ceremonyState, setCeremonyState] = useState({
    open: false,
    autoShownForSession: null,
  })

  // Firestore-synced Broadcast Stinger FIFO Queue
  const handleEventComplete = useCallback((finishedEvent) => {
    if (!finishedEvent) return
    if (
      finishedEvent.type === TRANSITION_TYPES.FINAL_ENDED_TALLYING &&
      finishedEvent.meta?.launchCeremony
    ) {
      setCeremonyState((prev) => ({
        open: true,
        autoShownForSession: session?.id ?? prev.autoShownForSession,
      }))
    }
    if (
      finishedEvent.type === TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION &&
      finishedEvent.meta?.promotedTeam?.id
    ) {
      setPromotedIds([finishedEvent.meta.promotedTeam.id])
    }
  }, [session?.id])

  const stingerQueue = useTransitionQueue({
    sessionId: session?.id ?? null,
    incomingEvent: session?.activeTransitionEvent ?? null,
    mode: 'projector',
    reduced,
    onEventComplete: handleEventComplete,
  })

  const tallyStingerPlaying = stingerQueue.current?.type === TRANSITION_TYPES.FINAL_ENDED_TALLYING

  // Auto-launch Champion Ceremony once `done` is reached (waiting cleanly if `FINAL_ENDED_TALLYING` bridge is currently playing!)
  if (
    status === 'done' &&
    champion &&
    session?.id &&
    !tallyStingerPlaying &&
    ceremonyState.autoShownForSession !== session.id
  ) {
    setCeremonyState({
      open: true,
      autoShownForSession: session.id,
    })
  } else if (ceremonyQuery && champion && !ceremonyState.open && !tallyStingerPlaying) {
    setCeremonyState((prev) => ({ ...prev, open: true }))
  }

  const closeCeremony = () => {
    setCeremonyState((prev) => ({ ...prev, open: false }))
    if (ceremonyQuery) {
      const next = new URLSearchParams(searchParams)
      next.delete('ceremony')
      setSearchParams(next, { replace: true })
    }
    // Show subtle calm "Saved to 3D Hall of Fame" closing stamp once per finished session
    if (status === 'done' && session?.id && archivedNoticedFor !== session.id) {
      setArchivedNoticedFor(session.id)
      stingerQueue.enqueueLocal(
        buildTransitionEvent({
          type: TRANSITION_TYPES.SESSION_ARCHIVED,
          stage: 'done',
          title: 'Saved to 3D Hall of Fame',
          subtitle: `${session.name} champions are archived in the 3D gallery.`,
          meta: { sessionName: session.name },
        }),
      )
    }
  }

  useEffect(() => {
    if (!promotedIds.length) return undefined
    const timer = window.setTimeout(() => setPromotedIds([]), 6500)
    return () => window.clearTimeout(timer)
  }, [promotedIds])

  useEffect(() => {
    const onFs = () => setFs(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { /* ignore */ }
  }

  const stageHeading = status === 'final'
    ? 'GRAND FINAL'
    : status === 'playoff'
      ? 'TIE-BREAK PLAY-OFF'
      : status.startsWith('round')
        ? `ROUND ${round} OF ${totalRounds}`
        : meta.headline.toUpperCase()

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-uno-black text-white">
      <Backdrop />

      {/* Broadcast Header Bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-white/20 bg-uno-black/95 px-6 py-4 xl:px-8">
        <div className="flex items-center gap-4">
          <UnoMark className="size-10" />
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              {TOURNAMENT_CONFIG.organisation}
            </p>
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              {loading ? 'Loading…' : (session?.name ?? 'Uno Night')}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {/* Subtle Ambient Live Broadcast Status Ticker */}
          <div
            role="status"
            aria-live="polite"
            className="hidden items-center gap-2 rounded-full border border-white/20 bg-uno-card px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.09em] text-white/90 2xl:inline-flex"
          >
            <motion.span
              aria-hidden="true"
              animate={reduced ? { opacity: 1 } : { scale: [1, 1.35, 1], opacity: [0.45, 1, 0.45] }}
              transition={reduced ? { duration: 0 } : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className={`size-2 rounded-full ${online ? 'bg-uno-green' : 'bg-uno-yellow'}`}
            />
            <span className="tabular-nums">{ambientTickerText}</span>
          </div>

          {roundMeta?.label && (
            <FormatBadge format={roundMeta.format} label={roundMeta.label} size="projector" />
          )}
          <span className="rounded-full border-2 border-white bg-uno-yellow px-4 py-1 font-mono text-sm font-extrabold uppercase tracking-[0.1em] text-uno-black shadow-[3px_3px_0_0_rgba(255,255,255,0.28)] xl:text-lg">
            {stageHeading}
          </span>
          <LiveDot connected={online} />

          {/* Discreet Operator Controls */}
          <div className="flex items-center gap-1 rounded-full border border-white/25 bg-uno-card p-1 opacity-80 transition hover:opacity-100">
            {status === 'done' && champion && (
              <button
                type="button"
                onClick={() => setCeremonyState((prev) => ({ ...prev, open: true }))}
                title="Replay 4-Act Champion Ceremony"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-uno-yellow hover:bg-white/10"
              >
                <CrownIcon className="size-3.5" />
                Ceremony
              </button>
            )}
            <button
              type="button"
              onClick={toggleSfx}
              aria-pressed={sfxEnabled}
              title="Toggle subtle synthesized broadcast audio cues (muted by default)"
              className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-bold uppercase tracking-wider transition ${
                sfxEnabled
                  ? 'bg-uno-yellow text-uno-black'
                  : 'text-ink-muted hover:bg-white/10 hover:text-white'
              }`}
            >
              SFX: {sfxEnabled ? 'ON' : 'OFF'}
            </button>
            {supported && !reduced && (
              <button
                type="button"
                onClick={toggle3D}
                title="Toggle 3D graphics"
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted hover:bg-white/10 hover:text-white"
              >
                <SparkleIcon className="size-3.5 text-uno-yellow" />
                3D: {pref ? 'ON' : 'OFF'}
              </button>
            )}
            <button
              type="button"
              onClick={toggleFullscreen}
              title="Toggle fullscreen"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-white/10 hover:text-white"
            >
              <MaximizeIcon className="size-4" />
            </button>
            <Link
              to={isAdmin ? '/admin' : '/session'}
              title={fs ? 'Exit Display' : 'Return to app'}
              className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted hover:bg-white/10 hover:text-white"
            >
              <XIcon className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Ambient Live Status Bar on narrower Projector widths (< 2xl) */}
      <div className="relative z-10 flex items-center justify-center border-b border-white/10 bg-uno-card/70 px-4 py-1.5 2xl:hidden">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] tabular-nums text-white/85">
          <motion.span
            aria-hidden="true"
            animate={reduced ? { opacity: 1 } : { scale: [1, 1.35, 1], opacity: [0.45, 1, 0.45] }}
            transition={reduced ? { duration: 0 } : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className={`size-2 rounded-full ${online ? 'bg-uno-green' : 'bg-uno-yellow'}`}
          />
          {ambientTickerText}
        </span>
      </div>

      {/* Full-Bleed 16:9 Stage Content with Directional Stage Sweeps */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-6 p-6 xl:p-8">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={`${session?.id ?? 'none'}-${status}`}
            custom={direction}
            variants={directionalSheetVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="flex flex-1 flex-col gap-6"
          >
            {/* PHASE A: Registration / Upcoming */}
            {(status === 'upcoming' || status === 'registration') && (
              <div className="grid flex-1 items-center gap-8 lg:grid-cols-[26rem_1fr]">
                <div className="uno-wild-frame rounded-3xl">
                  <section className="flex flex-col items-center rounded-[21px] bg-uno-black p-8 text-center">
                    <span className="uno-stamp border-uno-green/50 bg-uno-green text-white">
                      {status === 'registration' ? '01 / SCAN TO JOIN' : '01 / STARTING SOON'}
                    </span>
                    <div className="mt-6 rounded-2xl border-2 border-white bg-white p-4 shadow-[4px_4px_0_0_rgba(255,255,255,0.22)]">
                      <img
                        src={TOURNAMENT_CONFIG.qrCodeSrc}
                        alt="QR code to join tournament"
                        className="size-64 xl:size-72"
                      />
                    </div>
                    <p className="mt-5 font-mono text-xl font-extrabold text-uno-yellow xl:text-2xl">
                      {TOURNAMENT_CONFIG.liveUrlDisplay}
                    </p>
                    <p className="mt-1.5 font-mono text-sm font-bold uppercase tracking-[0.12em] tabular-nums text-ink-muted">
                      <RollingNumber value={players.length} /> PLAYER{players.length === 1 ? '' : 'S'} JOINED
                    </p>
                  </section>
                </div>

                <section>
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                    <MaskedHeadline
                      as="h2"
                      text={session?.mode === 'mixed' ? 'Players Ready for Mixed Draw' : 'Teams Filling Up'}
                      className="font-display text-4xl font-extrabold tracking-tight text-white"
                    />
                    <span className="font-mono text-sm font-bold uppercase tracking-[0.1em] tabular-nums text-ink-muted">
                      {activeTeams.length}/{teams.length} TEAMS ACTIVE
                    </span>
                  </div>

                  {session?.mode === 'mixed' && players.some((p) => !p.teamId) ? (
                    <div className="uno-panel rounded-2xl p-6">
                      <div className="flex flex-wrap gap-3">
                        {players.map((p, idx) => (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-2.5 rounded-xl border-2 border-white/25 bg-uno-black px-5 py-2.5 font-display text-2xl font-extrabold text-white"
                          >
                            <span className="font-mono text-sm font-bold text-uno-yellow">{String(idx + 1).padStart(2, '0')}</span>
                            {String(p.name ?? '').trim().split(/\s+/)[0]}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {teams.map((t) => {
                        const c = resolveTeamColor(t)
                        const count = t.members?.length ?? 0
                        return (
                          <div key={t.id} className="uno-panel relative overflow-hidden rounded-2xl p-5 pl-6">
                            <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-2 rounded-r-full ${c.bar}`} />
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <TeamBadge color={t.color} colorIndex={t.colorIndex} name={t.name} size="projector" pill />
                              </div>
                              <span className="shrink-0 font-mono text-2xl font-extrabold tabular-nums text-ink-muted">{count}/4</span>
                            </div>
                            <p className="mt-3 text-xl font-semibold text-white/85">
                              {count ? t.members.join(', ') : 'Waiting for players…'}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* PHASE B: Teams Locked */}
            {status === 'closed' && (
              <div className="flex flex-1 flex-col justify-center gap-7">
                <div className="text-center">
                  <MaskedHeadline
                    as="h2"
                    text="Teams are locked!"
                    className="font-display text-5xl font-extrabold text-white"
                  />
                  <p className="mt-2 text-2xl text-ink-muted">Get ready — Round 1 tables are coming up next.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {activeTeams.map((t) => {
                    const c = resolveTeamColor(t)
                    return (
                      <div key={t.id} className="uno-panel relative overflow-hidden rounded-2xl p-5 pl-6">
                        <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-2 rounded-r-full ${c.bar}`} />
                        <TeamBadge color={t.color} colorIndex={t.colorIndex} name={t.name} size="projector" pill />
                        <p className="mt-3 text-xl font-semibold text-white/85">{t.members.join(', ')}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* PHASE C: Active Rounds, Play-Off & Grand Final */}
            {isRoundStage && (
              <>
                <section className="uno-panel rounded-2xl px-6 py-4">
                  {left == null ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 py-1">
                      <div>
                        <span className="uno-stamp">READY · CLOCK STANDING BY</span>
                        <p className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-white">
                          Take your seats — waiting for the round timer
                        </p>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-5xl font-extrabold tabular-nums text-uno-yellow">
                        <span className="rounded-xl border border-white/20 bg-uno-black px-3.5 py-2">15</span>
                        <span>:</span>
                        <span className="rounded-xl border border-white/20 bg-uno-black px-3.5 py-2">00</span>
                      </div>
                    </div>
                  ) : (
                    <TimerBar secondsLeft={left} totalSeconds={TOURNAMENT_CONFIG.roundSeconds} size="projector" />
                  )}
                </section>

                <TableSeatingSection
                  session={session}
                  round={round}
                  stageTitle={stageHeading}
                  tables={tables}
                  teamsById={byId}
                  players={players}
                  scores={scores}
                  formatMeta={roundMeta}
                  projector
                  force2D={!pref}
                />

                {byeTeams.length > 0 && (
                  <CheeringSquadCard teams={byeTeams} projector />
                )}

                <div className="grid flex-1 gap-6 xl:grid-cols-[minmax(0,34rem)_1fr] xl:items-start">
                  <div className="flex flex-col gap-4">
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
                          isLive={left != null && left > 0}
                          projector
                        />
                      )
                    })}
                  </div>

                  <div className="flex flex-col gap-6">
                    <StandingsTable session={session} teams={teams} scores={scores} promotedIds={promotedIds} projector />
                    <TournamentBracket session={session} teams={teams} scores={scores} projector />
                  </div>
                </div>
              </>
            )}

            {/* PHASE D: Tournament Finished — 4-Color UNO Wild Champion Spotlight + Podium */}
            {status === 'done' && (
              <div className="grid flex-1 items-center gap-8 xl:grid-cols-[1fr_1.15fr]">
                <div className="uno-wild-frame rounded-3xl">
                  <section className="rounded-[21px] bg-uno-black p-8 text-center">
                    <span className="inline-flex items-center gap-2 rounded-md border border-uno-black bg-uno-yellow px-4 py-1.5 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-uno-black shadow-[3px_3px_0_0_#FFFFFF]">
                      <CrownIcon className="size-4" />
                      TOURNAMENT CHAMPION
                    </span>
                    {champion ? (
                      <>
                        <MaskedHeadline
                          as="h2"
                          text={formatTeamHeading(champion.name)}
                          className="mt-4 break-words font-display text-5xl font-extrabold tracking-tight text-white xl:text-6xl"
                        />
                        <p className="mt-2 text-2xl font-semibold text-ink-muted">
                          {champion.members.join(', ')}
                        </p>
                        <div className="mt-6 flex justify-center">
                          <UnoCardShowcase mode="champion" champion={champion} />
                        </div>
                        <div className="mt-6 flex justify-center">
                          <Button
                            variant="yellow"
                            size="lg"
                            onClick={() => setCeremonyState((prev) => ({ ...prev, open: true }))}
                          >
                            <CrownIcon className="size-4" />
                            Launch Champion Ceremony
                          </Button>
                        </div>
                      </>
                    ) : (
                      <p className="mt-6 text-xl font-semibold text-ink-muted">
                        No active teams recorded for this session.
                      </p>
                    )}
                  </section>
                </div>

                <div className="flex flex-col gap-6">
                  <section className="uno-panel rounded-2xl p-6">
                    <Podium
                      projector
                      items={finalRanked.map((t) => ({
                        ...t,
                        sub: t.finalAward != null ? `Final: +${t.finalAward} pts` : undefined,
                      }))}
                    />
                  </section>
                  <StandingsTable session={session} teams={teams} scores={scores} promotedIds={promotedIds} projector finalMode />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Firestore-Synced Full-Stage Broadcast Stingers & Non-Interruptive Live Tickers */}
      <ProjectorStingerHost
        event={stingerQueue.current}
        durationMs={stingerQueue.durationMs}
        queueLength={stingerQueue.queueLength}
        reduced={reduced}
        sfxEnabled={sfxEnabled}
        onSkip={stingerQueue.dismissCurrent}
      />

      {/* 4-Act Theatrical Champion Crown Ceremony */}
      <ChampionCeremony
        open={ceremonyState.open && Boolean(champion)}
        session={session}
        rankedTeams={finalRanked}
        scores={scores}
        onClose={closeCeremony}
      />
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Backdrop from '../components/Backdrop'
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
import { STATUS_META, TOURNAMENT_CONFIG } from '../config/tournament'
import { useApp } from '../context'
import use3DPref from '../hooks/use3DPref'
import useCountdownTo from '../hooks/useCountdownTo'
import useOnline from '../hooks/useOnline'
import useScores from '../hooks/useScores'
import { DEFAULT_ROUNDS } from '../logic/flow'
import { finalOrder } from '../logic/ranking'
import { formatTeamHeading } from '../logic/teamName'

// Zero-Chrome Black UNO Projector Mode (/display):
// Bold UNO colors on deep matte black, rotated UNO cards in corners, huge projector typography.
export default function Display() {
  const { session, teams, players, isAdmin, loading } = useApp()
  const scores = useScores(session?.id)
  const left = useCountdownTo(session?.roundEndsAt)
  const online = useOnline()
  const { pref, supported, reduced, toggle: toggle3D } = use3DPref()
  const [fs, setFs] = useState(Boolean(document.fullscreenElement))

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

  const status = session?.status ?? 'upcoming'
  const meta = STATUS_META[status] ?? STATUS_META.upcoming
  const totalRounds = session?.rounds ?? DEFAULT_ROUNDS
  const isRoundStage = ['round1', 'round2', 'round3', 'playoff', 'final'].includes(status)
  const round = status === 'final' || status === 'playoff' ? status : status.replace('round', '')
  const tables = isRoundStage ? (session?.seating?.[round] ?? []) : []
  const byId = Object.fromEntries(teams.map((t) => [t.id, t]))
  const activeTeams = teams.filter((t) => t.members?.length)
  const finalRanked = status === 'done' ? finalOrder(activeTeams) : []
  const champion = finalRanked[0] ?? null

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
          <span className="rounded-full border-2 border-white bg-uno-yellow px-4 py-1 font-mono text-sm font-extrabold uppercase tracking-[0.1em] text-uno-black shadow-[3px_3px_0_0_rgba(255,255,255,0.28)] xl:text-lg">
            {stageHeading}
          </span>
          <LiveDot connected={online} />

          {/* Discreet Operator Controls */}
          <div className="flex items-center gap-1 rounded-full border border-white/25 bg-uno-card p-1 opacity-75 transition hover:opacity-100">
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

      {/* Full-Bleed 16:9 Stage Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-6 p-6 xl:p-8">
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
                  {players.length} PLAYER{players.length === 1 ? '' : 'S'} JOINED
                </p>
              </section>
            </div>

            <section>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-4xl font-extrabold tracking-tight text-white">
                  {session?.mode === 'mixed' ? 'Players Ready for Mixed Draw' : 'Teams Filling Up'}
                </h2>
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
              <h2 className="font-display text-5xl font-extrabold text-white">Teams are locked!</h2>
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
              projector
              force2D={!pref}
            />

            <div className="grid flex-1 gap-6 xl:grid-cols-[minmax(0,34rem)_1fr] xl:items-start">
              <div className="flex flex-col gap-4">
                {tables.map((t, i) => {
                  const seatedTeams = t.teams.map((id) => byId[id]).filter((tm) => tm?.members?.length)
                  if (!seatedTeams.length) return null
                  return (
                    <MatchCard
                      key={i}
                      index={i}
                      teams={seatedTeams}
                      score={scores[`${round}_${i}`]}
                      isLive={left != null && left > 0}
                      projector
                    />
                  )
                })}
              </div>

              <div className="flex flex-col gap-6">
                <StandingsTable session={session} teams={teams} scores={scores} projector />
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
                    <h2 className="mt-4 break-words font-display text-5xl font-extrabold tracking-tight text-white xl:text-6xl">
                      {formatTeamHeading(champion.name)}
                    </h2>
                    <p className="mt-2 text-2xl font-semibold text-ink-muted">
                      {champion.members.join(', ')}
                    </p>
                    <div className="mt-6 flex justify-center">
                      <UnoCardShowcase mode="champion" champion={champion} />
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
              <StandingsTable session={session} teams={teams} scores={scores} projector finalMode />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

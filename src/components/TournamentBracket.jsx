import { DEFAULT_ROUNDS } from '../logic/flow'
import { finalOrder, finalistPlan } from '../logic/ranking'
import { CrownIcon } from './Icons'
import TeamBadge from './TeamBadge'
import { resolveTeamColor } from './teamColors'

function StageCard({ num, title, badge, state = 'pending', children }) {
  const border = state === 'live'
    ? 'border-2 border-uno-yellow shadow-[3px_3px_0_0_#FFDE00]'
    : state === 'done'
      ? 'border border-white/25 shadow-[3px_3px_0_0_rgba(255,255,255,0.12)]'
      : 'border border-white/12 opacity-75'

  return (
    <div className={`flex min-w-[14rem] flex-1 flex-col rounded-2xl bg-uno-black p-4 ${border}`}>
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-dashed border-white/15 pb-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
          {num} / {title}
        </span>
        {badge && (
          <span className={`font-mono text-[11px] font-bold uppercase ${
            state === 'live'
              ? 'text-uno-yellow'
              : state === 'done'
                ? 'text-uno-green'
                : 'text-ink-subtle'
          }`}>
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

function Connector({ active }) {
  const stroke = active ? '#00A651' : 'rgba(255,255,255,0.24)'
  return (
    <div aria-hidden="true" className="hidden w-7 shrink-0 items-center justify-center lg:flex">
      <svg viewBox="0 0 28 24" className="h-6 w-7">
        <path
          d="M0 12 H24"
          stroke={stroke}
          strokeWidth="2"
          strokeDasharray={active ? undefined : '4 3'}
          fill="none"
        />
        <circle cx="24" cy="12" r="3" fill={stroke} />
      </svg>
    </div>
  )
}

function NodeTeamRow({ team, score, isWinner, dimmed }) {
  if (!team) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-dashed border-white/15 bg-uno-card/40 px-3 py-2 font-mono text-xs text-ink-subtle">
        <span>TBD Finalist</span>
        <span>—</span>
      </div>
    )
  }
  const c = resolveTeamColor(team)
  return (
    <div className={`relative flex items-center justify-between gap-2 overflow-hidden rounded-xl border px-3 py-2 pl-3.5 ${
      isWinner
        ? 'border-uno-yellow bg-uno-yellow/15'
        : 'border-white/14 bg-uno-card'
    } ${dimmed ? 'opacity-45' : ''}`}>
      <span aria-hidden="true" className={`absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full ${c.bar}`} />
      <div className="min-w-0 flex-1">
        <TeamBadge color={team.color} colorIndex={team.colorIndex} name={team.name} size="xs" />
      </div>
      <span className={`shrink-0 font-mono text-xs font-extrabold tabular-nums ${isWinner ? 'text-uno-yellow' : 'text-white'}`}>
        {score ?? `${team.points ?? 0} pts`}
      </span>
    </div>
  )
}

export default function TournamentBracket({ session, teams, scores = {}, projector = false }) {
  const status = session?.status
  const rounds = session?.rounds ?? DEFAULT_ROUNDS
  const activeTeams = teams.filter((t) => t.members?.length)
  const byId = Object.fromEntries(activeTeams.map((t) => [t.id, t]))
  const plan = finalistPlan(session, activeTeams, scores, 3)

  const leagueRoundNums = Array.from({ length: rounds }, (_, i) => i + 1)
  const isLeague = /^round\d$/.test(status ?? '')
  const currentRound = isLeague ? Number(status.replace('round', '')) : null
  const leagueComplete = ['playoff', 'final', 'done'].includes(status)

  const showPlayoff = Boolean(session?.seating?.playoff?.length) || status === 'playoff' || plan.state === 'needsPlayoff'
  const playoffIds = session?.seating?.playoff?.[0]?.teams ?? plan.tie?.teams?.map((t) => t.id) ?? []
  const playoffScore = scores.playoff_0

  const finalIds = session?.seating?.final?.[0]?.teams ?? (leagueComplete ? plan.finalists.map((t) => t.id) : [])
  const finalScore = scores.final_0
  const finalRanked = status === 'done' || finalScore ? finalOrder(activeTeams) : []
  const champion = status === 'done' ? finalRanked[0] : (finalScore?.winnerId ? byId[finalScore.winnerId] : null)

  return (
    <section className="uno-panel rounded-2xl p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-white/15 pb-4">
        <div>
          <span className="uno-stamp">BRACKET · PROGRESSION</span>
          <h2 className={`mt-2 font-display font-bold text-white ${projector ? 'text-3xl' : 'text-2xl'}`}>
            Road to the Final
          </h2>
        </div>
        <span className="rounded-full border border-uno-green bg-uno-green/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-uno-green">
          Top 3 Qualify
        </span>
      </div>

      <div className="flex flex-col gap-3 overflow-x-auto pb-1.5 lg:flex-row lg:items-stretch lg:gap-0">
        <StageCard
          num="01"
          title="League"
          badge={leagueComplete ? 'Done' : isLeague ? `R${currentRound}/${rounds}` : 'Soon'}
          state={leagueComplete ? 'done' : isLeague ? 'live' : 'pending'}
        >
          <div className="flex flex-col gap-2">
            {leagueRoundNums.map((r) => {
              const tables = session?.seating?.[String(r)] ?? []
              const scoredCount = tables.filter((_, i) => scores[`${r}_${i}`]).length
              const active = status === `round${r}`
              const done = (tables.length > 0 && scoredCount === tables.length) || leagueComplete || (currentRound != null && r < currentRound)

              return (
                <div
                  key={r}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-bold ${
                    active
                      ? 'border-uno-green bg-uno-green/15 text-white'
                      : done
                        ? 'border-white/15 bg-uno-card text-white'
                        : 'border-white/10 bg-uno-card/40 text-ink-subtle'
                  }`}
                >
                  <span>Round {r}</span>
                  <span className="font-mono tabular-nums text-ink-muted">
                    {tables.length ? `${scoredCount}/${tables.length}` : done ? 'Done' : '—'}
                  </span>
                </div>
              )
            })}
          </div>
        </StageCard>

        {showPlayoff && (
          <>
            <Connector active={leagueComplete} />
            <StageCard
              num="02"
              title="Play-Off"
              badge={playoffScore ? 'Done' : status === 'playoff' ? 'Live' : 'Tie'}
              state={status === 'playoff' ? 'live' : playoffScore ? 'done' : 'pending'}
            >
              <div className="flex flex-col gap-1.5">
                {playoffIds.map((id) => {
                  const tm = byId[id]
                  const pts = playoffScore?.award?.[id]
                  return (
                    <NodeTeamRow
                      key={id}
                      team={tm}
                      score={pts != null ? `+${pts}` : undefined}
                      isWinner={Boolean(playoffScore && plan.finalists.some((f) => f.id === id))}
                      dimmed={Boolean(playoffScore && !plan.finalists.some((f) => f.id === id))}
                    />
                  )
                })}
              </div>
            </StageCard>
          </>
        )}

        <Connector active={status === 'final' || status === 'done'} />

        <StageCard
          num={showPlayoff ? '03' : '02'}
          title="Grand Final"
          badge={status === 'done' || finalScore ? 'Done' : status === 'final' ? 'Live' : 'Top 3'}
          state={status === 'final' ? 'live' : status === 'done' || finalScore ? 'done' : 'pending'}
        >
          <div className="flex flex-col gap-1.5">
            {[0, 1, 2].map((slot) => {
              const id = finalIds[slot]
              const tm = id ? byId[id] : null
              const award = finalScore?.award?.[id] ?? tm?.finalAward
              const isChamp = Boolean(champion && tm && champion.id === tm.id)
              return (
                <NodeTeamRow
                  key={id ?? `slot-${slot}`}
                  team={tm}
                  score={award != null ? `+${award} pts` : undefined}
                  isWinner={isChamp}
                  dimmed={Boolean(champion && tm && !isChamp)}
                />
              )
            })}
          </div>
        </StageCard>

        <Connector active={status === 'done'} />

        <StageCard
          num={showPlayoff ? '04' : '03'}
          title="Champion"
          badge={champion ? 'Crowned' : 'TBD'}
          state={champion ? 'done' : 'pending'}
        >
          {champion ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-uno-black bg-uno-yellow p-3 text-center text-uno-black shadow-[3px_3px_0_0_#FFFFFF]">
              <CrownIcon className="mb-1 size-5 text-uno-black" />
              <TeamBadge color={champion.color} colorIndex={champion.colorIndex} name={champion.name} size="sm" pill />
              <p className="mt-1.5 font-mono text-xs font-extrabold tabular-nums text-uno-black">
                {champion.points ?? 0} PTS{champion.finalAward != null ? ` · +${champion.finalAward}` : ''}
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-uno-card/40 p-4 text-center">
              <CrownIcon className="size-5 text-ink-subtle" />
              <p className="mt-1 font-mono text-[11px] font-semibold uppercase text-ink-subtle">Grand Final Winner</p>
            </div>
          )}
        </StageCard>
      </div>
    </section>
  )
}

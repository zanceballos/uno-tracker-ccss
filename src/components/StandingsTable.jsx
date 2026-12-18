import { DEFAULT_ROUNDS } from '../logic/flow'
import { computeTeamStandingsStats, finalOrder, finalistPlan, lastCardsOf, rankLeague } from '../logic/ranking'
import NameList from './NameList'
import TeamBadge from './TeamBadge'

const FORM_STYLE = {
  3: 'bg-uno-green text-white border-uno-green',
  2: 'bg-uno-yellow text-uno-black border-uno-yellow',
  1: 'bg-uno-elevated text-white/80 border-white/20',
}

export default function StandingsTable({
  session,
  teams,
  scores = {},
  highlightId = null,
  searchTerm = '',
  projector = false,
  finalMode = false,
  onSelect = null,
}) {
  const activeTeams = teams.filter((t) => t.members?.length)
  const lastCards = lastCardsOf(session, scores)
  const ranked = finalMode ? finalOrder(activeTeams) : rankLeague(activeTeams, lastCards)
  const plan = finalistPlan(session, activeTeams, scores, 3)
  const stats = computeTeamStandingsStats(activeTeams, scores)
  const totalRounds = session?.rounds ?? DEFAULT_ROUNDS
  const tieIds = new Set((plan.tie?.teams ?? []).map((t) => t.id))
  const finalistIds = new Set((plan.finalists ?? []).map((t) => t.id))
  const term = searchTerm.trim().toLowerCase()

  if (!ranked.length) {
    return (
      <div className="uno-panel rounded-2xl p-8 text-center">
        <p className="font-display text-xl font-bold text-white">No active teams yet</p>
        <p className="mt-1 text-sm text-ink-muted">Teams will appear on the standings table as players register.</p>
      </div>
    )
  }

  return (
    <div className="uno-panel overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className={`border-b border-dashed border-white/18 bg-uno-elevated/80 font-mono font-bold uppercase tracking-[0.1em] text-ink-muted ${
              projector ? 'text-xs' : 'text-[10px] sm:text-[11px]'
            }`}>
              <th className={`w-11 text-center ${projector ? 'py-3.5 pl-4 pr-2' : 'py-3 pl-3 pr-1'}`}>#</th>
              <th className={projector ? 'px-3 py-3.5' : 'px-2 py-3'}>Team</th>
              <th className={`text-center ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title="Rounds scored">Rds</th>
              <th className={`hidden text-center sm:table-cell ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title="1st-place (3-pt) wins">1st</th>
              <th className={`hidden text-center md:table-cell ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title="Cards left in last round (tie-breaker)">Cards</th>
              <th className={`hidden text-center sm:table-cell ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`}>Form</th>
              {finalMode && <th className={`text-center ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`}>Final</th>}
              <th className={`text-right ${projector ? 'py-3.5 pl-3 pr-5' : 'py-3 pl-2 pr-4'}`}>Pts</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/10">
            {ranked.map((t, idx) => {
              const rank = idx + 1
              const st = stats[t.id] ?? { played: 0, wins: 0, form: [] }
              const isMatch = term
                ? `${t.name} ${(t.members ?? []).join(' ')}`.toLowerCase().includes(term)
                : t.id === highlightId
              const isTop3 = finalMode ? rank <= 3 : finalistIds.has(t.id) || (plan.state === 'clear' && rank <= 3)
              const isTieCut = !finalMode && tieIds.has(t.id)
              const zoneBar = isTieCut
                ? 'bg-uno-yellow'
                : isTop3
                  ? 'bg-uno-green'
                  : 'bg-transparent'

              const showCutLine = !finalMode && rank === 3 && ranked.length > 3

              return (
                <tr
                  key={t.id}
                  onClick={onSelect ? () => onSelect(t) : undefined}
                  className={`relative transition ${
                    onSelect ? 'cursor-pointer hover:bg-white/6' : ''
                  } ${isMatch ? 'bg-white/10' : ''} ${
                    showCutLine ? 'border-b-2 border-dashed border-uno-green/60' : ''
                  }`}
                >
                  <td className={`relative text-center font-mono font-extrabold tabular-nums ${
                    projector ? 'py-4 pl-4 pr-2 text-2xl' : 'py-3.5 pl-3 pr-1 text-sm'
                  } ${rank === 1 ? 'text-uno-yellow' : rank <= 3 ? 'text-white' : 'text-ink-muted'}`}>
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full ${zoneBar}`}
                    />
                    {String(rank).padStart(2, '0')}
                  </td>

                  <td className={projector ? 'px-3 py-4' : 'px-2 py-3.5'}>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className={projector ? 'max-w-[22rem]' : 'max-w-[13rem] sm:max-w-[17rem]'}>
                        <TeamBadge
                          color={t.color}
                          colorIndex={t.colorIndex}
                          name={t.name}
                          size={projector ? 'projector' : 'sm'}
                          pill
                        />
                      </div>
                      {t.id === highlightId && (
                        <span className={`rounded-md bg-uno-yellow font-mono font-extrabold uppercase tracking-wider text-uno-black ${
                          projector ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[10px]'
                        }`}>
                          You
                        </span>
                      )}
                    </div>
                    <NameList
                      team={t}
                      inline
                      className={`mt-1 text-ink-muted ${projector ? 'text-base' : 'text-xs'}`}
                    />
                  </td>

                  <td className={`text-center font-mono font-semibold tabular-nums text-ink-muted ${
                    projector ? 'px-3 py-4 text-xl' : 'px-2 py-3.5 text-xs sm:text-sm'
                  }`}>
                    {st.played}/{totalRounds}
                  </td>

                  <td className={`hidden text-center font-mono font-semibold tabular-nums text-ink-muted sm:table-cell ${
                    projector ? 'px-3 py-4 text-xl' : 'px-2 py-3.5 text-sm'
                  }`}>
                    {st.wins}
                  </td>

                  <td className={`hidden text-center font-mono font-semibold tabular-nums text-ink-muted md:table-cell ${
                    projector ? 'px-3 py-4 text-xl' : 'px-2 py-3.5 text-sm'
                  }`}>
                    {Number.isFinite(t.cards) ? t.cards : '—'}
                  </td>

                  <td className={`hidden text-center sm:table-cell ${projector ? 'px-3 py-4' : 'px-2 py-3.5'}`}>
                    <div className="inline-flex items-center justify-center gap-1">
                      {st.form.length > 0 ? st.form.map((f, formIdx) => (
                        <span
                          key={f.key ?? `${f.round}-${formIdx}`}
                          title={`Round ${f.round}: +${f.pts} pts`}
                          className={`inline-grid place-items-center rounded-md border font-mono font-extrabold tabular-nums ${
                            projector ? 'size-8 text-sm' : 'size-6 text-[11px]'
                          } ${FORM_STYLE[f.pts] ?? FORM_STYLE[1]}`}
                        >
                          {f.pts}
                        </span>
                      )) : <span className="font-mono text-xs text-ink-subtle">—</span>}
                    </div>
                  </td>

                  {finalMode && (
                    <td className={`text-center font-mono font-extrabold tabular-nums text-uno-yellow ${
                      projector ? 'px-3 py-4 text-2xl' : 'px-2 py-3.5 text-sm'
                    }`}>
                      {t.finalAward != null ? `+${t.finalAward}` : '—'}
                    </td>
                  )}

                  <td className={`text-right font-mono font-extrabold tabular-nums text-white ${
                    projector ? 'py-4 pl-3 pr-5 text-3xl' : 'py-3.5 pl-2 pr-4 text-lg sm:text-xl'
                  }`}>
                    {t.points ?? 0}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className={`flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-white/15 bg-uno-elevated/50 px-4 py-2.5 font-mono text-ink-muted ${
        projector ? 'text-xs' : 'text-[11px]'
      }`}>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 uppercase tracking-wider">
            <span className="h-3 w-1 rounded-full bg-uno-green" />
            {finalMode ? 'Podium (Top 3)' : 'Grand Final Zone (Top 3)'}
          </span>
          {!finalMode && tieIds.size > 0 && (
            <span className="inline-flex items-center gap-2 uppercase tracking-wider">
              <span className="h-3 w-1 rounded-full bg-uno-yellow" />
              Cut-Line Tie (Play-Off)
            </span>
          )}
        </div>
        {!finalMode && <span className="hidden text-ink-subtle sm:inline">TIE-BREAK · FEWEST CARDS LEFT</span>}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EDITORIAL_EASE, rubberStampVariants, scoreboardTick } from '../lib/motion'
import { DEFAULT_ROUNDS } from '../logic/flow'
import {
  computeTeamStandingsStats,
  finalOrder,
  finalistPlan,
  hasUnevenByeGames,
  lastCardsOf,
  rankLeague,
} from '../logic/ranking'
import { FormatInfoButton, InfoModalButton } from './FormatBanner'
import NameList from './NameList'
import TeamBadge from './TeamBadge'
import { RollingNumber } from './motion/TactilePrimitives'

const FORM_STYLE = {
  3: 'bg-uno-green text-white border-uno-green',
  2: 'bg-uno-yellow text-uno-black border-uno-yellow',
  1: 'bg-uno-elevated text-white/80 border-white/20',
}

function deterministicTilt(index) {
  const tilts = [-8, 6, -5, 7, -6]
  return tilts[index % tilts.length]
}

export default function StandingsTable({
  session,
  teams,
  scores = {},
  highlightId = null,
  promotedIds = [],
  searchTerm = '',
  projector = false,
  finalMode = false,
  onSelect = null,
}) {
  const activeTeams = teams.filter((t) => t.members?.length)
  const lastCards = lastCardsOf(session, scores)
  const stats = computeTeamStandingsStats(activeTeams, scores, session)
  const useAverage = !finalMode && hasUnevenByeGames(activeTeams, session, scores)
  const ranked = finalMode ? finalOrder(activeTeams) : rankLeague(activeTeams, lastCards, { stats, useAverage })
  const plan = finalistPlan(session, activeTeams, scores, 3)
  const totalRounds = session?.rounds ?? DEFAULT_ROUNDS
  const tieIds = new Set((plan.tie?.teams ?? []).map((t) => t.id))
  const finalistIds = new Set((plan.finalists ?? []).map((t) => t.id))
  const promotedSet = new Set(promotedIds)
  const term = searchTerm.trim().toLowerCase()
  const curRoundKey = /^round\d$/.test(session?.status ?? '') ? session.status.slice(5) : null
  const restingIds = new Set(curRoundKey ? (session?.roundMeta?.[curRoundKey]?.byeTeamIds ?? []) : [])
  const hasAnyMultiTableRound = activeTeams.some((t) => (stats[t.id]?.played ?? 0) > (stats[t.id]?.roundsPlayed ?? 0))
  const showAvgCol = !finalMode && (useAverage || activeTeams.some((t) => (stats[t.id]?.byes ?? 0) > 0))

  // Track rank overtakes cleanly across live score updates (pure React 19 state diffing)
  const rankSig = `${session?.id ?? 'none'}:${finalMode ? 'f' : 'l'}:${ranked.map((t) => t.id).join(',')}`
  const [rankTracker, setRankTracker] = useState(() => ({
    sessionKey: `${session?.id ?? 'none'}:${finalMode ? 'f' : 'l'}`,
    sig: rankSig,
    ranks: Object.fromEntries(ranked.map((t, i) => [t.id, i + 1])),
    deltas: {},
  }))

  if (rankTracker.sig !== rankSig) {
    const nextSessionKey = `${session?.id ?? 'none'}:${finalMode ? 'f' : 'l'}`
    const nextRanks = Object.fromEntries(ranked.map((t, i) => [t.id, i + 1]))
    const nextDeltas = {}
    if (rankTracker.sessionKey === nextSessionKey) {
      for (const [id, newRank] of Object.entries(nextRanks)) {
        const oldRank = rankTracker.ranks[id]
        if (oldRank != null && oldRank !== newRank) {
          nextDeltas[id] = oldRank - newRank // positive = climbed up, negative = dropped down
        }
      }
    }
    setRankTracker({
      sessionKey: nextSessionKey,
      sig: rankSig,
      ranks: nextRanks,
      deltas: nextDeltas,
    })
  }

  const hasDeltas = Object.keys(rankTracker.deltas).length > 0
  useEffect(() => {
    if (!hasDeltas) return undefined
    const timer = window.setTimeout(() => {
      setRankTracker((prev) => (Object.keys(prev.deltas).length ? { ...prev, deltas: {} } : prev))
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [hasDeltas, rankTracker.sig])

  if (!ranked.length) {
    return (
      <div className="uno-panel rounded-2xl p-8 text-center">
        <p className="font-display text-xl font-bold text-white">No active teams yet</p>
        <p className="mt-1 text-sm text-ink-muted">Teams will appear on the standings table as players register.</p>
      </div>
    )
  }

  return (
    <div className="uno-panel relative overflow-hidden rounded-2xl">
      {/* Subtle UNO card-corner registration ticks */}
      <span aria-hidden="true" className="pointer-events-none absolute left-2 top-2 size-2 border-l-2 border-t-2 border-white/30" />
      <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 size-2 border-r-2 border-t-2 border-white/30" />
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className={`border-b border-dashed border-white/18 bg-uno-elevated/80 font-mono font-bold uppercase tracking-[0.1em] text-ink-muted ${
              projector ? 'text-xs' : 'text-[10px] sm:text-[11px]'
            }`}>
              <th className={`w-12 text-center ${projector ? 'py-3.5 pl-4 pr-2' : 'py-3 pl-3 pr-1'}`}>#</th>
              <th className={projector ? 'px-3 py-3.5' : 'px-2 py-3'}>Team</th>
              <th className={`text-center ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title={hasAnyMultiTableRound ? 'Games scored' : 'Rounds scored'}>
                {hasAnyMultiTableRound ? 'Gms' : 'Rds'}
              </th>
              <th className={`hidden text-center sm:table-cell ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title="1st-place (3-pt) wins">1st</th>
              <th className={`hidden text-center md:table-cell ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title="Cards left in last round (tie-breaker)">Cards</th>
              <th className={`hidden text-center sm:table-cell ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`}>Form</th>
              {showAvgCol && (
                <th className={`text-center ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`} title="Average points per game">
                  <span className="inline-flex items-center justify-center gap-1">
                    <span>Avg</span>
                    {!projector && (
                      <InfoModalButton title="Why is Avg shown?" ariaLabel="Explain average points per game">
                        <p>
                          While one team is resting as the <strong className="text-uno-yellow">Cheering Squad</strong>, teams temporarily have different numbers of games played.
                        </p>
                        <p>
                          <strong className="text-white">Avg (Points ÷ Games)</strong> keeps rankings fair until all 3 rounds finish.
                        </p>
                      </InfoModalButton>
                    )}
                  </span>
                </th>
              )}
              {finalMode && <th className={`text-center ${projector ? 'px-3 py-3.5' : 'px-2 py-3'}`}>Final</th>}
              <th className={`text-right ${projector ? 'py-3.5 pl-3 pr-5' : 'py-3 pl-2 pr-4'}`}>Pts</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/10">
            {ranked.map((t, idx) => {
              const rank = idx + 1
              const st = stats[t.id] ?? { played: 0, wins: 0, form: [] }
              const delta = rankTracker.deltas[t.id] ?? 0
              const isPromoted = promotedSet.has(t.id)
              const isMatch = term
                ? `${t.name} ${(t.members ?? []).join(' ')}`.toLowerCase().includes(term)
                : t.id === highlightId
              const isTop3 = finalMode ? rank <= 3 : finalistIds.has(t.id) || (plan.state === 'clear' && rank <= 3)
              const isTieCut = !finalMode && tieIds.has(t.id)
              const zoneBar = isPromoted
                ? 'bg-uno-yellow'
                : isTieCut
                  ? 'bg-uno-yellow'
                  : isTop3
                    ? 'bg-uno-green'
                    : 'bg-transparent'

              const showCutLine = !finalMode && rank === 3 && ranked.length > 3

              return (
                <motion.tr
                  key={t.id}
                  layout="position"
                  transition={scoreboardTick}
                  onClick={onSelect ? () => onSelect(t) : undefined}
                  className={`relative transition-colors duration-300 ${
                    onSelect ? 'cursor-pointer hover:bg-white/6' : ''
                  } ${
                    isPromoted
                      ? 'bg-uno-yellow/18'
                      : delta > 0
                        ? 'bg-uno-green/14'
                        : delta < 0
                          ? 'bg-uno-red/10'
                          : isMatch
                            ? 'bg-white/10'
                            : ''
                  } ${
                    showCutLine ? 'border-b-2 border-dashed border-uno-green/60' : ''
                  }`}
                >
                  <td className={`relative text-center font-mono font-extrabold tabular-nums ${
                    projector ? 'py-4 pl-4 pr-2 text-2xl' : 'py-3.5 pl-3 pr-1 text-sm'
                  } ${rank === 1 ? 'text-uno-yellow' : rank <= 3 ? 'text-white' : 'text-ink-muted'}`}>
                    <motion.span
                      aria-hidden="true"
                      animate={
                        delta !== 0 || isPromoted
                          ? { scaleY: [1, 1.15, 1], opacity: [0.65, 1, 1] }
                          : { scaleY: 1, opacity: 1 }
                      }
                      transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                      className={`absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full ${zoneBar}`}
                    />
                    <div className="flex flex-col items-center justify-center leading-none">
                      <span>{String(rank).padStart(2, '0')}</span>
                      <AnimatePresence>
                        {delta !== 0 && (
                          <motion.span
                            key={`delta-${t.id}-${delta}`}
                            initial={{ scale: 0.6, opacity: 0, y: delta > 0 ? 4 : -4 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.7, opacity: 0 }}
                            transition={scoreboardTick}
                            aria-label={delta > 0 ? `Up ${delta} places` : `Down ${Math.abs(delta)} places`}
                            className={`mt-1 inline-flex items-center rounded px-1 py-0.5 font-mono text-[9px] font-extrabold leading-none ${
                              delta > 0
                                ? 'bg-uno-green text-white'
                                : 'bg-uno-red/85 text-white'
                            }`}
                          >
                            {delta > 0 ? `▲${delta}` : `▼${Math.abs(delta)}`}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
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
                      {isPromoted && (
                        <motion.span
                          initial={{ scale: 0.75, opacity: 0 }}
                          animate={{ scale: [1, 1.06, 1], opacity: 1 }}
                          transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                          className={`rounded-md border border-uno-black bg-uno-yellow font-mono font-extrabold uppercase tracking-wider text-uno-black ${
                            projector ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[10px]'
                          }`}
                        >
                          Promoted ★
                        </motion.span>
                      )}
                      {!finalMode && restingIds.has(t.id) && (
                        <span className={`inline-flex items-center gap-1.5 rounded-md border border-uno-yellow/50 bg-uno-yellow/15 font-mono font-extrabold uppercase tracking-wider text-uno-yellow ${
                          projector ? 'px-2.5 py-0.5 text-xs' : 'px-2 py-0.5 text-[10px]'
                        }`}>
                          <motion.span
                            aria-hidden="true"
                            animate={{ scale: [1, 1.35, 1], opacity: [0.55, 1, 0.55] }}
                            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                            className="size-1.5 rounded-full bg-uno-yellow"
                          />
                          Cheering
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
                    {hasAnyMultiTableRound ? st.played : `${st.played}/${totalRounds}`}
                  </td>

                  <td className={`hidden text-center font-mono font-semibold tabular-nums text-ink-muted sm:table-cell ${
                    projector ? 'px-3 py-4 text-xl' : 'px-2 py-3.5 text-sm'
                  }`}>
                    <RollingNumber value={st.wins} />
                  </td>

                  <td className={`hidden text-center font-mono font-semibold tabular-nums text-ink-muted md:table-cell ${
                    projector ? 'px-3 py-4 text-xl' : 'px-2 py-3.5 text-sm'
                  }`}>
                    {Number.isFinite(t.cards) ? t.cards : '—'}
                  </td>

                  <td className={`hidden text-center sm:table-cell ${projector ? 'px-3 py-4' : 'px-2 py-3.5'}`}>
                    <div className="inline-flex items-center justify-center gap-1">
                      {st.form.length > 0 ? st.form.map((f, formIdx) => (
                        <motion.span
                          key={f.key ?? `${t.id}-${f.round}-${formIdx}`}
                          title={`Round ${f.round}: +${f.pts} pts`}
                          custom={deterministicTilt(formIdx)}
                          variants={rubberStampVariants}
                          initial="hidden"
                          animate="visible"
                          className={`inline-grid place-items-center rounded-md border font-mono font-extrabold tabular-nums ${
                            projector ? 'size-8 text-sm' : 'size-6 text-[11px]'
                          } ${FORM_STYLE[f.pts] ?? FORM_STYLE[1]}`}
                        >
                          {f.pts}
                        </motion.span>
                      )) : <span className="font-mono text-xs text-ink-subtle">—</span>}
                    </div>
                  </td>

                  {showAvgCol && (
                    <td className={`text-center font-mono font-extrabold tabular-nums ${
                      useAverage ? 'text-uno-yellow' : 'text-ink-muted'
                    } ${projector ? 'px-3 py-4 text-xl' : 'px-2 py-3.5 text-xs sm:text-sm'}`}>
                      {st.played > 0 ? <RollingNumber value={st.ppg.toFixed(2)} /> : '—'}
                    </td>
                  )}

                  {finalMode && (
                    <td className={`text-center font-mono font-extrabold tabular-nums text-uno-yellow ${
                      projector ? 'px-3 py-4 text-2xl' : 'px-2 py-3.5 text-sm'
                    }`}>
                      {t.finalAward != null ? <RollingNumber value={t.finalAward} prefix="+" /> : '—'}
                    </td>
                  )}

                  <td className={`text-right font-mono font-extrabold tabular-nums text-white ${
                    projector ? 'py-4 pl-3 pr-5 text-3xl' : 'py-3.5 pl-2 pr-4 text-lg sm:text-xl'
                  }`}>
                    <RollingNumber value={t.points ?? 0} />
                  </td>
                </motion.tr>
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
        {!finalMode && (
          <span className="inline-flex items-center gap-1.5 text-ink-subtle">
            <span className="hidden sm:inline">
              {useAverage ? 'FAIR RANK · AVG PTS/GAME' : 'TIE-BREAK · FEWEST CARDS LEFT'}
            </span>
            {!projector && showAvgCol && (
              <FormatInfoButton initialFormat="round-robin-bye" label="What is Cheering Squad?" compact />
            )}
          </span>
        )}
      </div>
    </div>
  )
}

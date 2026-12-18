import { motion } from 'framer-motion'
import { EDITORIAL_EASE, cardDeal, cardSnap, editorialWipe } from '../../lib/motion'
import { resolveTeamColor } from '../teamColors'
import TeamCardChip from '../uno/TeamCardChip'
import UnoCard from '../uno/UnoCard'
import WildCardEmblem from '../uno/WildCardEmblem'
import CountdownRule from './CountdownRule'

/**
 * 4. TABLE_SUBMITTED (Mid-Round Live Progress Ticker)
 * Non-interruptive bottom-right warm-paper UNO ticket card so kids still playing aren't blocked.
 * Uses a mini vertical `<UnoCard>` table badge + `<TeamCardChip>` winner + animated progress bar.
 */
export function TableSubmittedTicker({ event, durationMs, onSkip }) {
  const completed = Number(event.meta?.completedTables) || 1
  const total = Math.max(completed, Number(event.meta?.totalTables) || 1)
  const pct = Math.max(0.08, Math.min(1, completed / total))
  const winner = event.meta?.winnerTeam ?? null
  const c = winner ? resolveTeamColor(winner) : resolveTeamColor('green')

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ y: 44, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: 36, opacity: 0, scale: 0.97 }}
      transition={cardSnap}
      className="pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[5px_5px_0_0_#18181B]"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <UnoCard
            color={c.token}
            hex={c.hex}
            corner={`T${event.meta?.tableNumber ?? 1}`}
            center={`T${event.meta?.tableNumber ?? 1}`}
            size="xs"
          />
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#52525B]">
              TABLE COMPLETE
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              {winner ? (
                <>
                  <span className="font-mono text-xs font-extrabold uppercase text-[#15803D]">1ST:</span>
                  <TeamCardChip team={winner} size="sm" surface="paper" />
                </>
              ) : (
                <p className="truncate font-display text-base font-extrabold text-[#18181B]">
                  {event.title}
                </p>
              )}
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <div className="h-2 w-28 overflow-hidden rounded-full border border-[#18181B]/40 bg-[#F2EFE9]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: pct }}
                  transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                  style={{ transformOrigin: 'left', backgroundColor: '#15803D' }}
                  className="h-full w-full"
                />
              </div>
              <span className="font-mono text-[11px] font-extrabold tabular-nums text-[#18181B]">
                {completed}/{total} Tables Done
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSkip}
          aria-label="Dismiss ticker"
          className="cursor-pointer rounded-full border border-[#18181B]/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
        >
          ×
        </button>
      </div>

      <CountdownRule durationMs={durationMs} tone="ink" />
    </motion.div>
  )
}

/**
 * 5. ROUND_ENDED (`Round 1 / 2 / 3` Complete)
 * Bold Swiss-poster header ("CARDS DOWN · ROUND X COMPLETE!") over fanned vertical 5:7
 * `<UnoCard>` Table Winner Cards showing each winning team's locked color, name, and +3 points.
 */
export function RoundEndedStinger({ event, durationMs }) {
  const winners = Array.isArray(event.meta?.tableWinners) ? event.meta.tableWinners : []

  return (
    <motion.div
      initial={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.7 }}
      animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
      exit={{ y: -28, opacity: 0 }}
      transition={editorialWipe}
      className="flex w-full max-w-5xl flex-col items-center text-center"
    >
      <span className="inline-flex items-center gap-2 rounded-md border-2 border-[#18181B] bg-[#D93025] px-4 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.16em] text-white shadow-[3px_3px_0_0_#18181B]">
        ROUND {event.roundNumber ?? ''} · COMPLETE
      </span>

      <div className="mt-2 overflow-hidden">
        <motion.h2
          initial={{ y: '108%' }}
          animate={{ y: '0%' }}
          transition={{ duration: 0.45, delay: 0.08, ease: EDITORIAL_EASE }}
          className="font-card text-4xl uppercase leading-[1.02] tracking-tight text-[#FAF8F2] sm:text-5xl xl:text-6xl"
          style={{ textShadow: '4px 4px 0 #18181B' }}
        >
          CARDS DOWN · ROUND {event.roundNumber ?? ''} DONE!
        </motion.h2>
      </div>

      {/* Staggered Vertical 5:7 Table Winner UNO Cards */}
      {winners.length > 0 && (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.09, delayChildren: 0.14 } },
          }}
          className="mt-7 flex flex-wrap items-center justify-center gap-4 sm:gap-6"
        >
          {winners.map((item, idx) => {
            const c = resolveTeamColor(item.team)
            const tilt = (idx - (winners.length - 1) / 2) * 4
            return (
              <motion.div
                key={`tw-${item.tableNumber}-${item.team?.id ?? item.team?.name}`}
                variants={{
                  hidden: { y: 36, opacity: 0, scale: 0.88, rotate: tilt * 2 },
                  visible: { y: 0, opacity: 1, scale: 1, rotate: tilt, transition: cardDeal },
                }}
              >
                <UnoCard
                  color={c.token}
                  hex={c.hex}
                  corner={`+${item.points ?? 3}`}
                  size="md"
                >
                  <div className="flex aspect-[3/4] w-[86%] -rotate-[14deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] bg-[#FAF8F2] px-2 text-center shadow-[2px_2px_0_0_rgba(24,24,27,0.35)]">
                    <span className="rotate-[14deg] font-mono text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#52525B]">
                      TABLE {item.tableNumber}
                    </span>
                    <span className="mt-0.5 rotate-[14deg] line-clamp-2 font-display text-sm font-extrabold leading-tight text-[#18181B]">
                      {item.team?.name}
                    </span>
                    <span className="mt-1 rotate-[14deg] font-card text-lg leading-none text-[#15803D]">
                      +{item.points ?? 3}
                    </span>
                  </div>
                </UnoCard>
              </motion.div>
            )
          })}
        </motion.div>
      )}

      {/* Readable Warm-Paper Footer Ribbon */}
      <div className="mt-7 w-full max-w-xl overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[5px_5px_0_0_#18181B]">
        <p className="px-5 py-3.5 font-display text-base font-extrabold text-[#18181B] sm:text-xl">
          {event.subtitle || 'Standings updating live across all screens!'}
        </p>
        <CountdownRule durationMs={durationMs} tone="ink" />
      </div>
    </motion.div>
  )
}

/**
 * 6A. TIEBREAKER_TRIGGERED
 * Two clashing tilted 5:7 `<UnoCard>` finalist cards (`-10deg` vs `+10deg`) facing off around a bold
 * yellow Wild VS emblem over a punchy Swiss-poster deadlock ribbon.
 */
export function TiebreakerStinger({ event, durationMs }) {
  const tied = Array.isArray(event.meta?.tiedTeams) ? event.meta.tiedTeams : []

  return (
    <motion.div
      initial={{ scale: 0.94, opacity: 0, y: 18 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.96, opacity: 0 }}
      transition={editorialWipe}
      className="flex w-full max-w-4xl flex-col items-center text-center"
    >
      <span className="rounded-md border-2 border-[#18181B] bg-[#F5C400] px-4 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.18em] text-[#18181B] shadow-[3px_3px_0_0_#18181B]">
        CUT-LINE DEADLOCK · PLAY-OFF CALLED
      </span>

      <h2
        className="mt-2 font-card text-4xl uppercase leading-none tracking-tight text-[#F5C400] sm:text-5xl xl:text-6xl"
        style={{ textShadow: '4px 4px 0 #18181B' }}
      >
        DEADLOCK · TIEBREAKER!
      </h2>

      {/* Clashing UNO Team Cards Face-Off */}
      {tied.length > 0 && (
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-5">
          {tied.slice(0, 3).map((tm, idx) => {
            const c = resolveTeamColor(tm)
            const tilt = idx === 0 ? -9 : idx === tied.length - 1 ? 9 : 0
            return (
              <div key={tm.id ?? `${tm.name}-${idx}`} className="flex items-center gap-3 sm:gap-5">
                <motion.div
                  initial={{ x: idx === 0 ? -40 : 40, rotate: 0, opacity: 0 }}
                  animate={{ x: 0, rotate: tilt, opacity: 1 }}
                  transition={cardDeal}
                >
                  <UnoCard color={c.token} hex={c.hex} corner="VS" size="md">
                    <div className="flex aspect-[3/4] w-[86%] -rotate-[14deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] bg-[#FAF8F2] px-2 text-center shadow-[2px_2px_0_0_rgba(24,24,27,0.35)]">
                      <span className="rotate-[14deg] line-clamp-2 font-display text-sm font-extrabold leading-tight text-[#18181B]">
                        {tm.name}
                      </span>
                      <span className="mt-1 rotate-[14deg] font-mono text-xs font-extrabold tabular-nums text-[#52525B]">
                        {tm.points ?? 0} PTS
                      </span>
                    </div>
                  </UnoCard>
                </motion.div>

                {idx < Math.min(tied.length, 3) - 1 && (
                  <span className="inline-grid size-12 place-items-center rounded-full border-2 border-[#18181B] bg-[#F5C400] font-card text-base text-[#18181B] shadow-[3px_3px_0_0_#18181B]">
                    VS
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="mt-7 w-full max-w-xl overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#F5C400] text-[#18181B] shadow-[6px_6px_0_0_#18181B]">
        <p className="px-5 py-3.5 font-display text-base font-extrabold text-[#18181B] sm:text-xl">
          {event.subtitle || 'One quick deciding game determines the final Grand Final spot.'}
        </p>
        <CountdownRule durationMs={durationMs} tone="yellow" />
      </div>
    </motion.div>
  )
}

/**
 * 6B. TEAM_WITHDRAWN_PROMOTION
 * Calm, respectful flat #FAF8F2 notification card using `<TeamCardChip>` mini UNO cards
 * showing the withdrawn team and the newly promoted finalist.
 */
export function WithdrawalPromotionStinger({ event, durationMs }) {
  const withdrawn = event.meta?.withdrawnTeam ?? null
  const promoted = event.meta?.promotedTeam ?? null

  return (
    <motion.div
      initial={{ y: -32, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -24, opacity: 0 }}
      transition={editorialWipe}
      className="w-full max-w-3xl overflow-hidden rounded-3xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[8px_8px_0_0_#18181B]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#18181B] bg-[#F2EFE9] px-6 py-3">
        <span className="inline-flex items-center gap-2 font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#18181B]">
          <WildCardEmblem className="size-4" />
          ROSTER UPDATE · AUTO-PROMOTION
        </span>
        {event.meta?.targetStage && (
          <span className="rounded-md border border-[#18181B] bg-[#15803D] px-2.5 py-0.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.1em] text-white">
            {event.meta.targetStage}
          </span>
        )}
      </div>

      <div className="px-6 py-7 text-center sm:px-10">
        <h2 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-[#18181B] sm:text-4xl">
          {event.title}
        </h2>

        {withdrawn && promoted && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <span className="opacity-65 line-through">
              <TeamCardChip team={withdrawn} size="md" pill surface="paper" />
            </span>
            <span className="font-card text-xl text-[#18181B]">→</span>
            <motion.span
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: [0.9, 1.05, 1], opacity: 1 }}
              transition={{ delay: 0.16, ...cardDeal }}
            >
              <TeamCardChip team={promoted} size="lg" pill surface="paper" />
            </motion.span>
          </div>
        )}

        {event.subtitle && (
          <p className="mt-4 font-sans text-base font-semibold text-[#52525B] sm:text-lg">
            {event.subtitle}
          </p>
        )}
      </div>

      <CountdownRule durationMs={durationMs} tone="ink" />
    </motion.div>
  )
}

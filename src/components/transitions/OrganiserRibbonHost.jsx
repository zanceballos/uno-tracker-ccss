import { AnimatePresence, motion } from 'framer-motion'
import { editorialWipe } from '../../lib/motion'
import { TRANSITION_TYPES } from '../../lib/transitionEvents'
import CountdownRule from './CountdownRule'

const ACCENT_BY_TYPE = {
  [TRANSITION_TYPES.SESSION_OPENED]: { dot: '#15803D', tag: 'REGISTRATION OPEN' },
  [TRANSITION_TYPES.TEAMS_LOCKED]: { dot: '#1D4ED8', tag: 'TEAMS LOCKED' },
  [TRANSITION_TYPES.ROUND_STARTING]: { dot: '#D93025', tag: 'ROUND STARTING' },
  [TRANSITION_TYPES.TABLE_SUBMITTED]: { dot: '#15803D', tag: 'TABLE SCORED' },
  [TRANSITION_TYPES.ROUND_ENDED]: { dot: '#F5C400', tag: 'ROUND COMPLETE' },
  [TRANSITION_TYPES.TIEBREAKER_TRIGGERED]: { dot: '#F5C400', tag: 'TIEBREAKER' },
  [TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION]: { dot: '#F5C400', tag: 'AUTO-PROMOTION' },
  [TRANSITION_TYPES.FINALISTS_LOCKED]: { dot: '#0D4F3C', tag: 'FINALISTS LOCKED' },
  [TRANSITION_TYPES.GRAND_FINAL_STARTING]: { dot: '#18181B', tag: 'GRAND FINAL' },
  [TRANSITION_TYPES.FINAL_ENDED_TALLYING]: { dot: '#D93025', tag: 'COUNTING SCORES' },
  [TRANSITION_TYPES.SESSION_ARCHIVED]: { dot: '#0D4F3C', tag: 'ARCHIVED' },
}

/**
 * Organiser Control — Compact Kinetic Ribbon.
 *
 * - Strictly non-blocking (`pointer-events-none` outer overlay) so busy volunteers can keep clicking
 *   buttons and entering scores without interruption
 * - Flat warm-editorial paper card (#FAF8F2, 1px #18181B ink border, hard 3px offset shadow)
 * - Auto-dismisses in 2.2s with a razor-thin bottom countdown rule (`scaleX: 1 -> 0`)
 */
export default function OrganiserRibbonHost({
  event,
  durationMs = 2200,
  queueLength = 0,
  onSkip,
}) {
  const accent = event ? (ACCENT_BY_TYPE[event.type] ?? { dot: '#18181B', tag: 'BROADCAST' }) : null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-[4.5rem] z-40 flex justify-center"
    >
      <AnimatePresence mode="wait">
        {event && (
          <motion.div
            key={event.id}
            role="status"
            initial={{ y: -26, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -22, opacity: 0, scale: 0.98 }}
            transition={editorialWipe}
            className="pointer-events-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[4px_4px_0_0_#18181B]"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full border border-[#18181B]"
                  style={{ backgroundColor: accent.dot }}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-[#18181B] px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#FAF8F2]">
                      ON PROJECTOR
                    </span>
                    <span className="font-mono text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#52525B]">
                      {accent.tag}
                    </span>
                    {queueLength > 1 && (
                      <span className="font-mono text-[10px] font-bold text-[#0D4F3C]">
                        · +{queueLength - 1} queued
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-display text-sm font-extrabold text-[#18181B]">
                    {event.title}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onSkip}
                aria-label="Dismiss broadcast ribbon"
                className="inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full border border-[#18181B]/25 font-mono text-xs font-bold text-[#52525B] transition hover:border-[#18181B] hover:bg-[#18181B] hover:text-[#FAF8F2]"
              >
                ×
              </button>
            </div>

            <CountdownRule durationMs={durationMs} tone="ink" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

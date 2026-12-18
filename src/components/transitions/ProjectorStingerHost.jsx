import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { playBroadcastChime } from '../../lib/broadcastAudio'
import { EDITORIAL_EASE, cardSnap } from '../../lib/motion'
import { NON_BLOCKING_TYPES, TRANSITION_TYPES } from '../../lib/transitionEvents'
import {
  RoundStartingStinger,
  SessionOpenedStinger,
  TeamsLockedStinger,
} from './EarlyMilestoneStingers'
import {
  FinalTallyBridgeStinger,
  FinalistsLockedStinger,
  GrandFinalStartingStinger,
  SessionArchivedStamp,
} from './FinalsStingers'
import {
  RoundEndedStinger,
  TableSubmittedTicker,
  TiebreakerStinger,
  WithdrawalPromotionStinger,
} from './MidGameStingers'

function chimeForType(type) {
  switch (type) {
    case TRANSITION_TYPES.ROUND_STARTING:
      return null // RoundStartingStinger fires its own 3-2-1-DEAL snaps
    case TRANSITION_TYPES.FINALISTS_LOCKED:
    case TRANSITION_TYPES.GRAND_FINAL_STARTING:
      return 'triumph'
    case TRANSITION_TYPES.TIEBREAKER_TRIGGERED:
    case TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION:
      return 'alert'
    case TRANSITION_TYPES.SESSION_OPENED:
    case TRANSITION_TYPES.TEAMS_LOCKED:
      return 'open'
    default:
      return 'warm'
  }
}

/**
 * Full-Stage Projector Broadcast Stinger Host.
 *
 * - Renders full-stage centered editorial overlays for major milestones (with `Esc` / "Skip" button)
 * - Renders non-interruptive bottom-right editorial tickets for `TABLE_SUBMITTED` & `SESSION_ARCHIVED`
 *   so kids still playing at live tables are never blocked
 * - Guarantees clean unmounting (`AnimatePresence`) with zero leftover click-blocking backdrops
 */
export default function ProjectorStingerHost({
  event,
  durationMs = 2600,
  queueLength = 0,
  reduced = false,
  sfxEnabled = false,
  onSkip,
}) {
  useEffect(() => {
    if (!event || !sfxEnabled) return
    const variant = chimeForType(event.type)
    if (variant) playBroadcastChime(variant)
  }, [event, sfxEnabled])

  const isNonBlocking = Boolean(event && NON_BLOCKING_TYPES.has(event.type))

  const renderStinger = (ev) => {
    switch (ev.type) {
      case TRANSITION_TYPES.SESSION_OPENED:
        return <SessionOpenedStinger event={ev} durationMs={durationMs} />
      case TRANSITION_TYPES.TEAMS_LOCKED:
        return <TeamsLockedStinger event={ev} durationMs={durationMs} />
      case TRANSITION_TYPES.ROUND_STARTING:
        return (
          <RoundStartingStinger
            event={ev}
            durationMs={durationMs}
            reduced={reduced}
            sfxEnabled={sfxEnabled}
          />
        )
      case TRANSITION_TYPES.TABLE_SUBMITTED:
        return <TableSubmittedTicker event={ev} durationMs={durationMs} onSkip={onSkip} />
      case TRANSITION_TYPES.ROUND_ENDED:
        return <RoundEndedStinger event={ev} durationMs={durationMs} />
      case TRANSITION_TYPES.TIEBREAKER_TRIGGERED:
        return <TiebreakerStinger event={ev} durationMs={durationMs} />
      case TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION:
        return <WithdrawalPromotionStinger event={ev} durationMs={durationMs} />
      case TRANSITION_TYPES.FINALISTS_LOCKED:
        return (
          <FinalistsLockedStinger
            event={ev}
            durationMs={durationMs}
            reduced={reduced}
            sfxEnabled={sfxEnabled}
          />
        )
      case TRANSITION_TYPES.GRAND_FINAL_STARTING:
        return <GrandFinalStartingStinger event={ev} durationMs={durationMs} reduced={reduced} />
      case TRANSITION_TYPES.FINAL_ENDED_TALLYING:
        return <FinalTallyBridgeStinger event={ev} durationMs={durationMs} reduced={reduced} />
      case TRANSITION_TYPES.SESSION_ARCHIVED:
        return <SessionArchivedStamp event={ev} durationMs={durationMs} onSkip={onSkip} />
      default:
        return <SessionOpenedStinger event={ev} durationMs={durationMs} />
    }
  }

  return (
    <AnimatePresence mode="wait">
      {event && isNonBlocking && (
        <div
          key={`nonblock-${event.id}`}
          className="pointer-events-none fixed inset-x-4 bottom-5 z-[62] flex justify-center sm:justify-end sm:px-6"
        >
          {renderStinger(event)}
        </div>
      )}

      {event && !isNonBlocking && (
        <motion.div
          key={`stage-${event.id}`}
          role="dialog"
          aria-modal="false"
          aria-label={event.title || 'Tournament broadcast alert'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
          onClick={onSkip}
          className="fixed inset-0 z-[65] flex flex-col items-center justify-center bg-[#141413]/88 p-4 sm:p-8"
        >
          <div onClick={(e) => e.stopPropagation()} className="flex w-full justify-center">
            {renderStinger(event)}
          </div>

          {/* Calm Bottom-Right Corner Skip Control so it never fights the hero UNO card fan */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, ...cardSnap }}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-5 right-5 z-[68] flex items-center gap-2"
          >
            {queueLength > 1 && (
              <span className="rounded-full border border-[#18181B] bg-[#F2EFE9] px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#18181B]">
                +{queueLength - 1} Up Next
              </span>
            )}
            <button
              type="button"
              onClick={onSkip}
              className="cursor-pointer rounded-full border border-[#18181B] bg-[#FAF8F2]/95 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#18181B] shadow-[2px_2px_0_0_#18181B] transition hover:-translate-y-[1px] hover:bg-[#FFFFFF]"
            >
              Skip (Esc) →
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

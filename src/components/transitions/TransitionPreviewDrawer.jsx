import { useState } from 'react'
import { motion } from 'framer-motion'
import { cardSnap } from '../../lib/motion'
import { TRANSITION_TYPES, buildPreviewEvent } from '../../lib/transitionEvents'

const CATALOG = [
  { type: TRANSITION_TYPES.SESSION_OPENED, label: 'Session Opened', tag: '01 · Register' },
  { type: TRANSITION_TYPES.TEAMS_LOCKED, label: 'Teams Locked', tag: '02 · Lineup' },
  { type: TRANSITION_TYPES.ROUND_STARTING, label: 'Round Start (3-2-1)', tag: '03 · Shutter' },
  { type: TRANSITION_TYPES.TABLE_SUBMITTED, label: 'Table Submitted', tag: '04 · Ticker' },
  { type: TRANSITION_TYPES.ROUND_ENDED, label: 'Round Complete', tag: '05 · Winners' },
  { type: TRANSITION_TYPES.TIEBREAKER_TRIGGERED, label: 'Tiebreaker Alert', tag: '06 · Deadlock' },
  { type: TRANSITION_TYPES.TEAM_WITHDRAWN_PROMOTION, label: 'Auto-Promotion', tag: '07 · Roster' },
  { type: TRANSITION_TYPES.FINALISTS_LOCKED, label: 'Finalists Locked', tag: '08 · Top 3' },
  { type: TRANSITION_TYPES.GRAND_FINAL_STARTING, label: 'Grand Final Start', tag: '09 · Curtain' },
  { type: TRANSITION_TYPES.FINAL_ENDED_TALLYING, label: 'Champion Bridge', tag: '10 · Tally' },
  { type: TRANSITION_TYPES.SESSION_ARCHIVED, label: 'Saved to Gallery', tag: '11 · Archive' },
]

/**
 * Volunteer-friendly "Preview Broadcast Alerts" panel inside Admin -> Settings.
 * Lets volunteers click-test every single milestone stinger locally (Projector Full-Stage or
 * Organiser Ribbon) or broadcast a live test to the Projector without playing a dummy tournament.
 */
export default function TransitionPreviewDrawer({
  session,
  teams = [],
  onPreviewProjector,
  onPreviewRibbon,
  onBroadcastLive = null,
}) {
  const [target, setTarget] = useState('projector') // 'projector' | 'ribbon' | 'live'

  const fire = (type) => {
    const ev = buildPreviewEvent(type, { session, teams })
    if (target === 'projector') onPreviewProjector?.(ev)
    else if (target === 'ribbon') onPreviewRibbon?.(ev)
    else if (target === 'live') onBroadcastLive?.(ev)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/18 bg-uno-black p-2.5">
        <span className="px-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
          Preview Mode
        </span>
        <div role="radiogroup" aria-label="Broadcast alert preview mode" className="inline-flex flex-wrap gap-1">
          {[
            { id: 'projector', label: 'Projector Full-Stage' },
            { id: 'ribbon', label: 'Organiser Ribbon' },
            ...(onBroadcastLive ? [{ id: 'live', label: 'Send to Live Projector' }] : []),
          ].map((opt) => {
            const active = target === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTarget(opt.id)}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] transition ${
                  active
                    ? 'border-uno-yellow bg-uno-yellow text-uno-black'
                    : 'border-white/20 bg-uno-card text-ink-muted hover:border-white/50 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {CATALOG.map((item) => (
          <motion.button
            key={item.type}
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ y: 1, scale: 0.985 }}
            transition={cardSnap}
            onClick={() => fire(item.type)}
            className="flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-white/20 bg-uno-black px-3.5 py-2.5 text-left transition-colors hover:border-uno-yellow"
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-uno-yellow">
              {item.tag}
            </span>
            <span className="font-display text-sm font-bold text-white">
              {item.label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}

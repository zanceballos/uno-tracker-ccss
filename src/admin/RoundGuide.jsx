import { useState } from 'react'
import { Section } from './ui'

const STEPS = {
  setup: [
    'Announce table numbers (or open Projector Mode so kids see their tables).',
    'Shuffle and deal 7 cards to every player.',
    'Flip the top card to start the discard pile.',
    'Remind players: 10 seconds per turn (late = draw 1 & skip), wrong card = draw 1.',
    'Once facilitators are ready, press "Start Timer".',
  ],
  play: [
    'Facilitators monitor the 10-second turn rule and penalties.',
    'Settle disputes via the Rules sheet; the floater makes the final call.',
    'Round ends immediately when any player has 0 cards, or after 15 minutes.',
    'If time expires, count cards remaining (fewest = 2 pts, others = 1 pt).',
  ],
  score: [
    'Confirm who went out first (if anyone) at each table.',
    'Count remaining cards twice before entering table scores.',
    'Verify every table shows "Scored".',
    'Advance to the next round, play-off, or Grand Final.',
  ],
}
const TABS = [['setup', '01 · Setup'], ['play', '02 · Play'], ['score', '03 · Score']]

export default function RoundGuide({ phase, title }) {
  const [tab, setTab] = useState(null)
  const [done, setDone] = useState({})
  const cur = tab ?? phase

  return (
    <Section title={title} hint="Optional checklist for table facilitators" collapsible defaultOpen={false}>
      <div role="tablist" aria-label="Round phase" className="mb-3 grid grid-cols-3 gap-1 rounded-full border border-white/20 bg-uno-black p-1">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={cur === k}
            onClick={() => setTab(k)}
            className={`h-9 cursor-pointer rounded-full px-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition ${
              cur === k ? 'bg-uno-yellow text-uno-black' : 'text-ink-muted hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-dashed divide-white/12">
        {STEPS[cur].map((t, i) => {
          const id = `${cur}:${i}`
          return (
            <li key={id}>
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-white/5">
                <input
                  type="checkbox"
                  checked={!!done[id]}
                  onChange={() => setDone({ ...done, [id]: !done[id] })}
                  className="mt-0.5 size-4 shrink-0 accent-uno-green"
                />
                <span className="mt-0.5 font-mono text-[11px] font-bold text-ink-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className={done[id] ? 'text-ink-subtle line-through' : 'text-white/90'}>{t}</span>
              </label>
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

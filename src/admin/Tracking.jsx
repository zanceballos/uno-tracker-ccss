import { useState } from 'react'
import { summarize } from '../logic/participants'
import { Section } from './ui'

export default function Tracking({ scores, teams, players }) {
  const [onlyUnplayed, setOnlyUnplayed] = useState(false)
  const { winners, participation } = summarize(scores, teams, players)
  const playedCount = participation.filter((p) => p.rounds.length).length
  const pct = participation.length ? Math.round((playedCount / participation.length) * 100) : 0
  const shownPlayers = onlyUnplayed ? participation.filter((p) => !p.rounds.length) : participation

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Section title="Round & Table Winners" hint="Recorded automatically when each table is scored">
        {winners.length ? (
          <ul className="divide-y divide-dashed divide-white/15">
            {winners.map((w) => (
              <li key={w.key} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                    {w.round} · TABLE {w.table}
                  </span>
                  <span className="font-mono text-sm font-extrabold tabular-nums text-uno-green">
                    +{w.points} PTS
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-bold text-white">{w.team}</p>
                {w.members.length > 0 && (
                  <p className="mt-0.5 text-xs text-ink-muted">{w.members.join(', ')}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/20 bg-uno-black/70 p-6 text-center text-sm text-ink-muted">
            No tables scored yet.
          </div>
        )}
      </Section>

      <Section
        title="Who Has Played"
        hint={`${playedCount} of ${participation.length} players have played at least 1 round (${pct}%)`}
        action={
          <button
            type="button"
            onClick={() => setOnlyUnplayed((v) => !v)}
            className={`h-9 cursor-pointer whitespace-nowrap rounded-full border-2 px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition ${
              onlyUnplayed
                ? 'border-uno-yellow bg-uno-yellow text-uno-black shadow-[2px_2px_0_0_#FFFFFF]'
                : 'border-white/25 bg-uno-black text-ink-muted hover:border-white hover:text-white'
            }`}
          >
            {onlyUnplayed ? 'Showing: Unplayed' : 'Filter: Unplayed'}
          </button>
        }
      >
        <div className="mb-4 h-2.5 overflow-hidden rounded-full border border-white/15 bg-uno-black">
          <div className="h-full rounded-full bg-uno-green transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>

        {shownPlayers.length ? (
          <ul className="max-h-96 divide-y divide-dashed divide-white/12 overflow-y-auto">
            {shownPlayers.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{p.name}</p>
                  <p className="font-mono text-[11px] text-ink-muted">{p.team}</p>
                </div>
                {p.rounds.length ? (
                  <span className="flex shrink-0 flex-wrap justify-end gap-1">
                    {p.rounds.map((r, i) => (
                      <span key={i} className="rounded-md bg-uno-green/20 px-2 py-0.5 font-mono text-[11px] font-bold text-uno-green">
                        {r}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-md bg-uno-yellow/20 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-uno-yellow">
                    Not played
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/20 bg-uno-black/70 p-6 text-center text-sm text-ink-muted">
            {onlyUnplayed ? 'Everyone has played at least once!' : 'No players registered yet.'}
          </div>
        )}
      </Section>
    </div>
  )
}

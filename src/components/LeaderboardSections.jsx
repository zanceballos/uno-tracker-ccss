import { useState } from 'react'
import { fmtDate } from '../fmtDate'
import { ChevronDownIcon, TrophyIcon } from './Icons'
import NameList from './NameList'
import Podium from './Podium'
import RankBadge from './RankBadge'
import TeamBadge from './TeamBadge'

const teamTitle = (t) => (t.members?.length ? t.members.join(', ') : t.name)

export function HallOfFame({ past, onSelect }) {
  const winners = past
    .filter((s) => s.standings?.length)
    .map((s) => ({ ...s.standings[0], id: s.id, session: s.name, date: s.date }))
    .sort((a, b) => b.points - a.points || (b.date?.seconds ?? 0) - (a.date?.seconds ?? 0))

  return (
    <section className="uno-panel rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <span className="uno-stamp">01 / HALL OF FAME</span>
          <h2 className="mt-2 flex items-center gap-2 font-display text-2xl font-bold text-white">
            <TrophyIcon className="size-5 text-uno-yellow" />
            Tournament Champions
          </h2>
        </div>
      </div>

      {!winners.length ? (
        <div className="rounded-xl border border-dashed border-white/20 bg-uno-black/60 p-6 text-center text-sm text-ink-muted">
          No winners yet. The champion of each session will be crowned here!
        </div>
      ) : (() => {
        const [best, ...rest] = winners
        return (
          <>
            {/* Signature Bold UNO Yellow Champion Card with tactile hard offset shadow */}
            <button
              type="button"
              onClick={() => onSelect(best)}
              className="w-full cursor-pointer rounded-2xl border-2 border-white bg-uno-yellow p-5 text-center text-uno-black shadow-[5px_5px_0_0_rgba(255,255,255,0.28)] transition hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px]"
            >
              <span className="inline-block rounded-md border border-uno-black/30 bg-uno-black/10 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.14em] text-uno-black">
                ★ Best Team Overall
              </span>
              <span className="mt-2 block break-words font-display text-2xl font-bold leading-tight sm:text-3xl">
                {teamTitle(best)}
              </span>
              <div className="mt-2.5 flex justify-center">
                <TeamBadge color={best.color} colorIndex={best.colorIndex} name={best.name} size="sm" pill />
              </div>
              <span className="mt-2.5 block font-mono text-xs font-bold uppercase tracking-wider text-uno-black/80">
                {best.points} pts · {best.session} · {fmtDate(best.date)}
              </span>
            </button>

            {rest.length > 0 && (
              <>
                <h3 className="mb-2 mt-6 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Other Winning Teams
                </h3>
                <ol className="divide-y divide-white/10 rounded-xl border border-white/15 bg-uno-black/60 px-3.5">
                  {rest.map((w, i) => (
                    <li key={w.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(w)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left transition hover:opacity-85"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="font-mono text-xs font-bold text-ink-muted">
                            {String(i + 2).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-display text-base font-bold text-white">{teamTitle(w)}</p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2">
                              <TeamBadge color={w.color} colorIndex={w.colorIndex} name={w.name} size="xs" pill />
                              <span className="font-mono text-[11px] text-ink-muted">{w.session}</span>
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-base font-extrabold tabular-nums text-white">
                          {w.points} pts
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </>
        )
      })()}
    </section>
  )
}

export function PastBoards({ past, onSelect }) {
  const [open, setOpen] = useState(null)
  const show = (s) => (t) => onSelect({ ...t, session: s.name, date: s.date })

  return (
    <section className="uno-panel rounded-2xl p-5 sm:p-6">
      <div className="mb-4">
        <span className="uno-stamp">02 / ARCHIVE</span>
        <h2 className="mt-2 font-display text-2xl font-bold text-white">Past Sessions</h2>
      </div>

      {!past.length ? (
        <div className="rounded-xl border border-dashed border-white/20 bg-uno-black/60 p-6 text-center text-sm text-ink-muted">
          No past sessions archived yet.
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {past.map((s, idx) => {
            const expanded = open === s.id
            return (
              <li key={s.id} className="overflow-hidden rounded-xl border border-white/15 bg-uno-black/70">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? null : s.id)}
                  className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-white/5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-xs font-bold text-uno-yellow">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <span className="font-display text-base font-bold text-white">{s.name}</span>
                      <span className="ml-2 font-mono text-[11px] text-ink-muted">· {fmtDate(s.date)}</span>
                    </div>
                  </div>
                  <ChevronDownIcon className={`size-4 shrink-0 text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>

                {expanded && (
                  <div className="border-t border-dashed border-white/15 bg-uno-card px-4 pb-4 pt-5">
                    <Podium
                      onSelect={show(s)}
                      items={(s.standings ?? []).map((t) => ({
                        ...t,
                        sub: t.finalAward != null ? `Final: +${t.finalAward}` : undefined,
                      }))}
                    />

                    {(s.standings ?? []).length > 3 && (
                      <ol start={4} className="mt-4 divide-y divide-white/10 rounded-xl border border-white/12 bg-uno-black">
                        {s.standings.slice(3).map((t, i) => (
                          <li key={t.id ?? `${t.name}-${i}`}>
                            <button
                              type="button"
                              onClick={() => show(s)(t)}
                              className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-white/5"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="w-6 text-center font-mono text-xs font-bold tabular-nums text-ink-muted">
                                  {String(i + 4).padStart(2, '0')}
                                </span>
                                <div className="min-w-0">
                                  <TeamBadge color={t.color} colorIndex={t.colorIndex} name={t.name} size="xs" pill />
                                  <NameList team={t} inline className="mt-0.5 text-xs text-ink-muted" />
                                </div>
                              </div>
                              <span className="shrink-0 font-mono text-sm font-extrabold tabular-nums text-white">
                                {t.points}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ol>
                    )}

                    {s.winners?.length > 0 && (
                      <div className="mt-4 rounded-xl border border-white/12 bg-uno-black p-3.5">
                        <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted">Round Winners</p>
                        <ul className="space-y-1 text-xs text-ink-muted">
                          {s.winners.map((w, i) => (
                            <li key={i} className="flex justify-between gap-2">
                              <span className="font-mono">{w.round} · T{w.table}</span>
                              <span className="font-bold text-white">{w.team}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// Clean 2-column indexed track-list layout inspired by reference Image 6 ("All 24 tracks")
export function OverallPlayers({ ranking, limit = 30 }) {
  return (
    <section className="uno-panel rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-dashed border-white/15 pb-4">
        <div>
          <span className="uno-stamp">03 / COMPLETE INDEX</span>
          <h2 className="mt-2 font-display text-2xl font-bold text-white">
            All {ranking.length} Players
          </h2>
        </div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Ranked by total points
        </span>
      </div>

      {!ranking.length ? (
        <div className="rounded-xl border border-dashed border-white/20 bg-uno-black/60 p-6 text-center text-sm text-ink-muted">
          No player rankings yet. Finish a session to appear on the board!
        </div>
      ) : (
        <ol className="grid gap-x-8 gap-y-1 md:grid-cols-2">
          {ranking.slice(0, limit).map((p, i) => {
            const top3 = i < 3
            return (
              <li
                key={p.name}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${
                  i === 0 ? 'border border-uno-yellow/50 bg-uno-yellow/10' : 'border-b border-white/8'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {top3 ? (
                    <RankBadge rank={i + 1} size="sm" />
                  ) : (
                    <span className="w-6 text-center font-mono text-xs font-bold tabular-nums text-ink-muted">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-white">{p.name}</p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {p.sessions} {p.sessions === 1 ? 'session' : 'sessions'}
                    </p>
                  </div>
                </div>
                <span className={`shrink-0 font-mono text-base font-extrabold tabular-nums ${i === 0 ? 'text-uno-yellow' : 'text-white'}`}>
                  {p.points} <span className="text-[10px] font-semibold text-ink-muted">PTS</span>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

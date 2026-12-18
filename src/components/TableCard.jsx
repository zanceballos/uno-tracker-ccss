import { useState } from 'react'
import { motion } from 'framer-motion'
import { INVALID_SHAKE } from '../lib/motion'
import { playCounts, suggestParticipants } from '../logic/participants'
import { resolveResult } from '../logic/scoring'
import Button from './Button'
import { CheckIcon, MinusIcon, PlusIcon, UndoIcon } from './Icons'
import TeamBadge from './TeamBadge'
import { resolveTeamColor } from './teamColors'

const STRIPS = ['uno-strip-red', 'uno-strip-blue', 'uno-strip-green', 'uno-strip-yellow']

export default function TableCard({
  index,
  teams,
  saved,
  onSave,
  onUndo,
  players = [],
  history = [],
  perTeam = 2,
  squads = null,
}) {
  const [winner, setWinner] = useState(saved?.cards?.[saved.winnerId] === 0 ? saved.winnerId : '')
  const [cards, setCards] = useState(() => Object.fromEntries(teams.map((t) => [t.id, saved?.cards?.[t.id] ?? ''])))
  const [err, setErr] = useState('')
  const [shakeCount, setShakeCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const counts = playCounts(history)
  const [part, setPart] = useState(() => {
    const validSquads = squads
      ? Object.fromEntries(
          teams
            .filter((t) => Array.isArray(squads[t.id]) && squads[t.id].length > 0)
            .map((t) => [
              t.id,
              squads[t.id].filter((pid) => players.some((p) => p.id === pid && p.teamId === t.id)),
            ])
            .filter(([, ids]) => ids.length > 0),
        )
      : {}
    return {
      ...suggestParticipants(players, teams.map((t) => t.id), history, perTeam),
      ...validSquads,
      ...(saved?.participants ?? {}),
    }
  })

  const togglePlayer = (tid, pid) =>
    setPart((p) => ({
      ...p,
      [tid]: p[tid]?.includes(pid) ? p[tid].filter((x) => x !== pid) : [...(p[tid] ?? []), pid],
    }))

  const bumpCards = (tid, delta) => {
    setCards((prev) => {
      const cur = prev[tid] === '' || prev[tid] == null ? 0 : Number(prev[tid])
      const next = Math.max(0, (Number.isNaN(cur) ? 0 : cur) + delta)
      return { ...prev, [tid]: String(next) }
    })
  }

  const entries = teams.map((t) => ({ id: t.id, cards: t.id === winner ? 0 : cards[t.id] }))
  const res = resolveResult(entries, winner || null)

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!res.ok) {
      setErr(res.error)
      setShakeCount((n) => n + 1)
      return
    }
    const none = teams.find((t) => players.some((p) => p.teamId === t.id) && !part[t.id]?.length)
    if (none) {
      setErr(`Select who played for ${none.name}.`)
      setShakeCount((n) => n + 1)
      return
    }
    setErr('')
    setBusy(true)
    try {
      await onSave(entries, winner || null, part)
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.form
      key={`table-card-shake-${shakeCount}`}
      animate={shakeCount > 0 ? INVALID_SHAKE : undefined}
      onSubmit={submit}
      className={`flex flex-col overflow-hidden rounded-2xl bg-uno-card ${
        saved ? 'uno-panel-green' : 'uno-panel'
      }`}
    >
      <div aria-hidden="true" className={`h-2 w-full border-b border-white/15 ${STRIPS[index % STRIPS.length]}`} />

      <div className="flex items-center justify-between gap-2 border-b border-dashed border-white/18 bg-uno-elevated/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-ink-muted">0{index + 1}</span>
          <h3 className="font-display text-xl font-bold text-white">Table {index + 1}</h3>
        </div>
        {saved ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-uno-green px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-white">
            <CheckIcon className="size-3" />
            Scored
          </span>
        ) : (
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-uno-yellow">
            Pending
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div>
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
            01 / Who went out first?
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setWinner('')}
              className={`min-h-8 cursor-pointer rounded-full border px-3 font-mono text-[11px] font-bold uppercase tracking-wider transition ${
                winner === ''
                  ? 'border-white bg-white text-uno-black'
                  : 'border-white/25 bg-uno-black text-ink-muted hover:text-white'
              }`}
            >
              No one (Time up)
            </button>
            {teams.map((t) => {
              const c = resolveTeamColor(t)
              const active = winner === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWinner(active ? '' : t.id)}
                  className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] font-bold uppercase tracking-wider transition ${
                    active
                      ? 'border-uno-green bg-uno-green text-white'
                      : 'border-white/25 bg-uno-black text-white hover:border-white/60'
                  }`}
                >
                  <span className={`size-2 rounded-full ${active ? 'bg-white' : c.bar}`} />
                  {t.name}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
            02 / Cards remaining &amp; players
          </p>
          <div className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/15 bg-uno-black">
            {teams.map((t) => {
              const c = resolveTeamColor(t)
              const won = winner === t.id
              const previewPts = res.ok ? res.award[t.id] : saved?.award?.[t.id]
              const roster = players.filter((p) => p.teamId === t.id)

              return (
                <div key={t.id} className="relative p-3 pl-4">
                  <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-1.5 rounded-r-full ${c.bar}`} />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <TeamBadge color={t.color} colorIndex={t.colorIndex} name={t.name} size="sm" pill />
                      {previewPts != null && (
                        <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-extrabold tabular-nums ${
                          previewPts === 3
                            ? 'bg-uno-green text-white'
                            : previewPts === 2
                              ? 'bg-uno-yellow text-uno-black'
                              : 'bg-white/15 text-white'
                        }`}>
                          +{previewPts} PT{previewPts === 1 ? '' : 'S'}
                        </span>
                      )}
                    </div>

                    {won ? (
                      <span className="rounded-md border border-uno-green/40 bg-uno-green/15 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-uno-green">
                        0 Cards (Out!)
                      </span>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Decrease cards for ${t.name}`}
                          onClick={() => bumpCards(t.id, -1)}
                          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-uno-elevated text-white hover:border-white"
                        >
                          <MinusIcon className="size-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          inputMode="numeric"
                          aria-label={`Cards left for ${t.name}`}
                          placeholder="0"
                          value={cards[t.id]}
                          onChange={(e) => setCards({ ...cards, [t.id]: e.target.value })}
                          className="h-9 w-16 rounded-lg border border-white/25 bg-uno-elevated px-2 text-center font-mono text-base font-extrabold tabular-nums text-white focus:border-uno-yellow focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={`Increase cards for ${t.name}`}
                          onClick={() => bumpCards(t.id, 1)}
                          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-uno-elevated text-white hover:border-white"
                        >
                          <PlusIcon className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {roster.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="mr-1 font-mono text-[10px] font-bold uppercase text-ink-muted">Played:</span>
                      {roster.map((p) => {
                        const on = part[t.id]?.includes(p.id)
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => togglePlayer(t.id, p.id)}
                            className={`inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-bold transition ${
                              on
                                ? 'border-white bg-white text-uno-black'
                                : 'border-white/20 bg-uno-card text-ink-muted hover:text-white'
                            }`}
                          >
                            {on && <CheckIcon className="size-3" />}
                            <span>{p.name}</span>
                            {counts[p.id] > 0 && (
                              <span className={`font-mono text-[10px] ${on ? 'text-uno-black/70' : 'text-ink-subtle'}`}>
                                ({counts[p.id]})
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {err && (
          <p role="alert" className="rounded-xl border border-uno-red bg-uno-red/15 px-3 py-2 text-xs font-bold text-[#FF8A8E]">
            {err}
          </p>
        )}

        <div className="mt-auto flex gap-2.5 pt-1">
          <Button type="submit" variant={saved ? 'secondary' : 'success'} disabled={busy} className="flex-1">
            {busy ? 'Saving…' : saved ? 'Update Score →' : 'Save Table Score →'}
          </Button>
          {saved && onUndo && (
            <Button type="button" variant="danger" size="md" disabled={busy} onClick={onUndo} title="Undo this table score">
              <UndoIcon className="size-4" />
              <span className="sr-only sm:not-sr-only">Undo</span>
            </Button>
          )}
        </div>
      </div>
    </motion.form>
  )
}

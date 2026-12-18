import { useState } from 'react'
import { motion } from 'framer-motion'
import Button from '../components/Button'
import { PencilIcon, PlusIcon, UserPlusIcon, XIcon } from '../components/Icons'
import Select from '../components/Select'
import { useMotionPref } from '../components/motion/motionContext'
import { resolveTeamColor } from '../components/teamColors'
import { useConfirm } from '../context'
import { EDITORIAL_EASE } from '../lib/motion'
import { lowestPoints } from '../logic/late'
import { addTeam, addWalkIn, movePlayer, removePlayer, renamePlayer } from './actions'
import AutoAssign from './AutoAssign'
import InlineTeamName from './InlineTeamName'

function TeamAdd({ team, full, onAdd }) {
  const [v, setV] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (onAdd(team, v)) setV('')
  }
  return (
    <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-dashed border-white/15 pt-3">
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        disabled={full}
        aria-label={`Add player to ${team.name}`}
        placeholder={full ? 'Team full (4/4)' : '+ Add walk-in…'}
        className="h-10 min-w-0 flex-1 rounded-xl border border-white/25 bg-uno-elevated px-3 text-sm font-medium text-white placeholder:text-ink-subtle focus:border-uno-yellow focus:outline-none disabled:opacity-45"
      />
      <Button type="submit" variant="secondary" size="md" disabled={full || !v.trim()}>
        Add
      </Button>
    </form>
  )
}

function InlineName({ value, onSave }) {
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(value)

  if (!edit) {
    return (
      <button
        type="button"
        aria-label={`Rename ${value}`}
        onClick={() => { setV(value); setEdit(true) }}
        className="group flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-xl px-2 text-left text-sm font-semibold text-white hover:bg-white/8"
      >
        <span className="truncate">{value}</span>
        <PencilIcon className="size-3.5 shrink-0 text-ink-subtle opacity-0 transition group-hover:opacity-100" />
      </button>
    )
  }

  const done = (save) => {
    setEdit(false)
    if (save && v.trim() && v.trim() !== value) onSave(v.trim())
  }

  return (
    <input
      autoFocus
      value={v}
      maxLength={30}
      aria-label={`New name for ${value}`}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => done(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); done(true) }
        else if (e.key === 'Escape') done(false)
      }}
      className="h-10 min-w-0 flex-1 rounded-xl border-2 border-uno-yellow bg-uno-black px-2.5 text-sm font-bold text-white focus:outline-none"
    />
  )
}

export default function TeamEditor({ sid, session = null, scores = {}, mode, teams, players, toast, canAddTeam, started, promotedIds = [], onPromote = null }) {
  const confirm = useConfirm()
  const { trackSync } = useMotionPref()
  const [name, setName] = useState('')
  const [teamId, setTeamId] = useState('')
  const promotedSet = new Set(promotedIds)

  const count = (t) => players.filter((p) => p.teamId === t.id).length
  const waiting = players.filter((p) => !p.teamId)
  const run = async (fn, msg) => {
    try {
      const res = await trackSync(fn())
      const parts = [msg]
      if (res?.promoted?.length) {
        parts.push(`Auto-promoted ${res.promoted.map((t) => t.name).join(', ')} to Grand Final`)
        onPromote?.(res.promoted.map((t) => t.id))
      }
      if (res?.regenerated?.label) {
        parts.push(`Upcoming tables updated (${res.regenerated.label})`)
      }
      toast(parts.join(' · '))
    } catch {
      toast('Something went wrong. Try again.')
    }
  }
  const rename = (p) => (nm) => run(() => renamePlayer(sid, p.id, nm), `Renamed to ${nm}`)

  const smallest = [...teams].sort((a, b) => count(a) - count(b))[0]
  const target = teams.find((t) => t.id === (teamId || smallest?.id))
  const freshPoints = (team) => (started && !count(team) ? lowestPoints(teams.filter((t) => t.id !== team.id)) : null)

  const addTo = (team, nm) => {
    if (!nm.trim() || !team) return false
    if (count(team) >= 4) { toast(`Team ${team.name} is full (4 players)`); return false }
    run(() => addWalkIn(sid, nm.trim(), team.id, freshPoints(team)), `Added ${nm.trim()} to ${team.name}`)
    return true
  }

  const add = (e) => {
    e.preventDefault()
    if (addTo(target, name)) setName('')
  }

  const move = (p, to) => {
    const dest = teams.find((t) => t.id === to)
    if (!dest) return
    if (count(dest) >= 4) return toast(`Team ${dest.name} is full (4 players)`)
    run(() => movePlayer(sid, p, to, freshPoints(dest), { session, teams, players, scores }), `Moved ${p.name} to ${dest.name}`)
  }

  const remove = async (p) => {
    const t = teams.find((x) => x.id === p.teamId)
    if (await confirm(`Remove ${p.name} from ${t ? `Team ${t.name}` : 'the session'}?`, { title: 'Remove player?', confirmLabel: 'Remove', danger: true })) {
      run(() => removePlayer(sid, p, { session, teams, players, scores }), `${p.name} removed`)
    }
  }

  const newTeam = () => run(
    async () => { await addTeam(sid, teams, started) },
    started ? `Opened new team level with lowest score (${teams.length + 1} teams)` : `Opened new team (${teams.length + 1} teams)`,
  )

  return (
    <div className="flex flex-col gap-4">
      {mode === 'mixed' && players.length > 0 && <AutoAssign sid={sid} teams={teams} players={players} toast={toast} />}

      {waiting.length > 0 && (
        <section className="uno-panel-yellow rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-white/18 pb-3">
            <div>
              <span className="uno-stamp border-uno-yellow/50 bg-uno-yellow/15 text-uno-yellow">
                QUEUE · {waiting.length} WAITING
              </span>
              <h3 className="mt-1.5 font-display text-lg font-extrabold text-white">
                Waiting for a Team
              </h3>
            </div>
          </div>
          <ul className="divide-y divide-dashed divide-white/15">
            {waiting.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                <InlineName value={p.name} onSave={rename(p)} />
                <Select
                  label={`Assign ${p.name}`}
                  value=""
                  placeholder="Assign team…"
                  align="right"
                  className="w-40"
                  onChange={(to) => move(p, to)}
                  options={teams.filter((x) => count(x) < 4).map((x) => ({ value: x.id, label: `${x.name} (${count(x)}/4)` }))}
                />
                <button
                  type="button"
                  aria-label={`Remove ${p.name}`}
                  onClick={() => remove(p)}
                  className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-uno-black text-ink-muted transition hover:border-uno-red hover:bg-uno-red/15 hover:text-[#FF8A8E]"
                >
                  <XIcon className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Quick Walk-In Bar + Add Team */}
      <form onSubmit={add} className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/20 bg-uno-black p-3">
        <div className="relative min-w-[12rem] flex-1">
          <UserPlusIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Walk-in player name"
            placeholder="Quick-add walk-in player (no phone)"
            className="h-10 w-full rounded-xl border border-white/25 bg-uno-elevated pl-9 pr-3 text-sm font-semibold text-white placeholder:text-ink-subtle focus:border-uno-yellow focus:outline-none"
          />
        </div>
        <Select
          label="Target team"
          value={target?.id ?? ''}
          onChange={setTeamId}
          className="w-40"
          options={teams.map((t) => ({ value: t.id, label: `${t.name} (${count(t)}/4)` }))}
        />
        <Button type="submit" variant="primary" size="md" disabled={!name.trim() || !target}>
          Add Player
        </Button>
        {canAddTeam && (
          <Button type="button" variant="secondary" size="md" onClick={newTeam}>
            <PlusIcon className="size-4" />
            New Team
          </Button>
        )}
      </form>

      <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted">
        Tip: Tap any team or player name to rename inline (Enter saves · Esc cancels · UNO team colors stay locked)
      </p>

      {/* Team Roster Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((t) => {
          const c = resolveTeamColor(t)
          const roster = players.filter((p) => p.teamId === t.id)
          const isPromoted = promotedSet.has(t.id)
          return (
            <motion.section
              key={t.id}
              animate={
                isPromoted
                  ? { scale: [1, 1.025, 0.995, 1.015, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.7, ease: EDITORIAL_EASE }}
              className={`relative overflow-hidden rounded-2xl border bg-uno-black p-4 pl-5 ${
                isPromoted
                  ? 'border-2 border-uno-yellow shadow-[4px_4px_0_0_#FFDE00]'
                  : 'border-white/20 shadow-[3px_3px_0_0_rgba(255,255,255,0.1)]'
              }`}
            >
              <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-1.5 rounded-r-full ${c.bar}`} />

              <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-dashed border-white/15 pb-2.5">
                <InlineTeamName sid={sid} team={t} teams={teams} toast={toast} />
                <div className="mt-1 flex shrink-0 items-center gap-2">
                  <span className="font-mono text-xs font-extrabold tabular-nums text-ink-muted">{roster.length}/4</span>
                  <span className="flex gap-0.5" aria-hidden="true">
                    {[0, 1, 2, 3].map((dot) => (
                      <span key={dot} className={`size-2 rounded-full ${dot < roster.length ? c.bar : 'bg-white/15'}`} />
                    ))}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-dashed divide-white/12">
                {roster.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 py-1.5">
                    <InlineName value={p.name} onSave={rename(p)} />
                    <Select
                      label={`Move ${p.name}`}
                      value=""
                      placeholder="Move…"
                      align="right"
                      className="w-28"
                      onChange={(to) => move(p, to)}
                      options={teams.filter((x) => x.id !== t.id).map((x) => ({ value: x.id, label: `${x.name} (${count(x)})` }))}
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => remove(p)}
                      className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-uno-elevated text-ink-muted transition hover:border-uno-red hover:bg-uno-red/15 hover:text-[#FF8A8E]"
                    >
                      <XIcon className="size-4" />
                    </button>
                  </li>
                ))}
                {!roster.length && <li className="py-2.5 text-xs text-ink-subtle">No players assigned yet</li>}
              </ul>

              <TeamAdd team={t} full={roster.length >= 4} onAdd={addTo} />
            </motion.section>
          )
        })}
      </div>
    </div>
  )
}

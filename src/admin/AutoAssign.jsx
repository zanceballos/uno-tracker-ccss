import { useState } from 'react'
import Button from '../components/Button'
import { ShuffleIcon } from '../components/Icons'
import TeamBadge from '../components/TeamBadge'
import { useConfirm } from '../context'
import { autoAssign } from '../logic/teams'
import { applyGroups } from './actions'

export default function AutoAssign({ sid, teams, players, toast }) {
  const confirm = useConfirm()
  const hasUnassigned = players.some((p) => !p.teamId)
  const [all, setAll] = useState(!hasUnassigned)
  const [plan, setPlan] = useState(null)

  const scope = all ? players : players.filter((p) => !p.teamId)
  const teamIds = (all ? teams : teams.filter((t) => !players.some((p) => p.teamId === t.id))).map((t) => t.id)
  const byId = Object.fromEntries(players.map((p) => [p.id, p.name]))
  const teamFor = (i) => teams.find((t) => t.id === teamIds[i])

  const shuffle = () => setPlan(autoAssign(scope.map((p) => p.id), teamIds))
  const lock = async () => {
    if (all && players.some((p) => p.teamId) && !(await confirm('All players will be reshuffled, replacing current team assignments.', { title: 'Replace current teams?', confirmLabel: 'Replace Teams', danger: true }))) return
    try {
      await applyGroups(sid, teams, players, plan.groups, teamIds)
      setPlan(null)
      toast('Teams locked in')
    } catch {
      toast('Could not save team assignment. Try again.')
    }
  }

  return (
    <div className="uno-panel-blue overflow-hidden rounded-2xl">
      <div aria-hidden="true" className="uno-strip-blue h-1.5 w-full border-b border-white/15" />
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="uno-stamp">MIXED DRAW · AUTO-ASSIGN</span>
            <p className="mt-2 flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white">
              <ShuffleIcon className="size-4 text-uno-blue" />
              Auto-Assign Mixed Teams
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">Groups of 3 players, with teams of 4 for leftovers (max 4).</p>
          </div>
          {plan && (
            <span className="rounded-md bg-uno-yellow px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase tracking-[0.1em] text-uno-black">
              PREVIEW · NOT SAVED
            </span>
          )}
        </div>

        {!plan ? (
          <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-white/15 pt-4">
            {hasUnassigned && (
              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-white">
                <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="size-4 accent-uno-green" />
                Reshuffle everyone (including players already assigned)
              </label>
            )}
            <div>
              <Button variant="primary" size="md" className="w-full sm:w-auto" disabled={!scope.length} onClick={shuffle}>
                <ShuffleIcon className="size-3.5" />
                {scope.length ? `Preview Teams (${scope.length}) →` : 'No players to assign'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4 border-t border-dashed border-white/15 pt-4">
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {plan.groups.map((g, i) => {
                const tm = teamFor(i)
                return (
                  <li key={i} className="rounded-xl border border-white/20 bg-uno-black p-3">
                    <div className="flex items-center justify-between gap-2">
                      {tm ? (
                        <TeamBadge color={tm.color} colorIndex={tm.colorIndex} name={tm.name} size="xs" pill />
                      ) : (
                        <span className="font-mono text-xs font-bold uppercase text-uno-yellow">New Team</span>
                      )}
                      <span className="font-mono text-[11px] font-bold uppercase tabular-nums text-ink-muted">
                        {g.length} PLAYERS
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-medium text-white/85">{g.map((id) => byId[id]).join(', ')}</p>
                  </li>
                )
              })}
            </ul>
            {plan.needTeams > 0 && (
              <p className="mt-3 font-mono text-xs font-bold text-uno-yellow">
                + {plan.needTeams} extra team{plan.needTeams > 1 ? 's' : ''} will be opened automatically.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button variant="success" size="md" onClick={lock}>Lock Teams →</Button>
              <Button variant="secondary" size="md" onClick={shuffle}>Shuffle Again</Button>
              <Button variant="ghost" size="md" onClick={() => setPlan(null)}>Cancel</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

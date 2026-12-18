import { useState } from 'react'
import Button from '../components/Button'
import TeamBadge from '../components/TeamBadge'
import { resolveTeamColor } from '../components/teamColors'
import { useConfirm } from '../context'
import { adjustPoints } from './actions'

function Row({ sid, team, toast }) {
  const confirm = useConfirm()
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const c = resolveTeamColor(team)
  const target = v === '' ? null : Number(v)

  const save = async () => {
    if (busy) return
    if (target == null || Number.isNaN(target) || target < 0) return toast('Enter a valid non-negative points total')
    if (!(await confirm(`Change ${team.name} from ${team.points} to ${target} points? This adjustment is logged.`, { title: 'Override team points?', confirmLabel: 'Update Points' }))) return
    setBusy(true)
    try {
      await adjustPoints(sid, team, target)
      toast(`${team.name} updated: ${team.points} → ${target} pts`)
      setV('')
    } catch {
      toast('Could not update points')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative flex flex-wrap items-center justify-between gap-3 py-3 pl-4">
      <span aria-hidden="true" className={`absolute bottom-2 left-0 top-2 w-1.5 rounded-r-full ${c.bar}`} />
      <div className="min-w-0 flex-1">
        <TeamBadge color={team.color} colorIndex={team.colorIndex} name={team.name} size="sm" pill />
      </div>
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-xs uppercase tracking-[0.08em] tabular-nums text-ink-muted">
          NOW: <b className="text-sm font-extrabold text-white">{team.points ?? 0}</b>
        </span>
        <input
          type="number"
          min="0"
          inputMode="numeric"
          aria-label={`New points total for ${team.name}`}
          placeholder="New"
          value={v}
          onChange={(e) => setV(e.target.value)}
          className="h-10 w-20 rounded-xl border border-white/25 bg-uno-black px-2 text-center font-mono text-base font-extrabold tabular-nums text-white focus:border-uno-yellow focus:outline-none"
        />
        <Button variant="secondary" size="md" onClick={save} disabled={busy || target == null}>
          {busy ? '…' : 'Set'}
        </Button>
      </div>
    </div>
  )
}

export default function PointsEditor({ sid, teams, toast }) {
  return (
    <div>
      <p className="mb-3 text-xs text-ink-muted">
        Override a team&apos;s total directly to fix mistakes or break a blocked tie. Every adjustment is logged to Firestore.
      </p>
      <div className="divide-y divide-dashed divide-white/15 border-t border-dashed border-white/15">
        {teams.map((t) => <Row key={t.id} sid={sid} team={t} toast={toast} />)}
      </div>
    </div>
  )
}

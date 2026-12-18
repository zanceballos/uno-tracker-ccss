import { useState } from 'react'
import Button from '../components/Button'
import DateTimePicker from '../components/DateTimePicker'
import Select from '../components/Select'
import { useConfirm } from '../context'
import { toLocalInputValue } from '../fmtDate'
import { MODES } from '../logic/modes'
import { createSession, deleteSession, updateSession } from './actions'

const toLocal = (ts) => toLocalInputValue(ts?.toDate?.() ?? new Date())

export default function SessionTools({ session, teams, others, toast }) {
  const confirm = useConfirm()
  const [f, setF] = useState({ name: session.name, date: toLocal(session.date), mode: session.mode ?? 'choose' })
  const input = 'mt-1.5 h-10 w-full rounded-xl border border-white/25 bg-uno-black px-3 text-sm font-semibold text-white focus:border-uno-yellow focus:outline-none'
  const canMode = ['upcoming', 'registration'].includes(session.status)
  const run = async (fn, msg) => { try { await fn(); toast(msg) } catch { toast('Something went wrong. Try again.') } }

  const save = (e) => { e.preventDefault(); run(() => updateSession(session.id, f), 'Session settings saved') }
  const duplicate = async () => {
    if (!(await confirm('Creates a fresh empty session with the same name, date, mode, and team count, and makes it active.', { title: 'Duplicate session?', confirmLabel: 'Duplicate' }))) return
    run(() => createSession({ name: `${session.name} (copy)`, date: session.date?.toDate?.() ?? new Date(), teamCount: Math.max(2, teams.length), mode: session.mode ?? 'choose' }), 'Session duplicated')
  }
  const remove = async () => {
    if (!(await confirm(`"${session.name}" will be hidden and removed from Hall of Fame, Past Leaderboards, and Overall Player points. This cannot be undone.`, { title: 'Delete session?', confirmLabel: 'Delete Session', danger: true }))) return
    run(() => deleteSession(session.id, { wasActive: true, nextId: others[0]?.id }), 'Session deleted')
  }

  return (
    <div className="flex flex-col gap-4 border-t border-dashed border-white/15 pt-4">
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
          Session Name
          <input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} />
        </label>
        <div>
          <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
            Date &amp; Time
          </span>
          <DateTimePicker value={f.date} onChange={(date) => setF({ ...f, date })} />
        </div>
        <div className="sm:col-span-2">
          <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">Team Mode</span>
          <Select label="Team mode" value={f.mode} disabled={!canMode} onChange={(mode) => canMode && setF({ ...f, mode })} options={MODES} className="w-full" />
          {!canMode && <p className="mt-1.5 text-xs text-ink-subtle">Mode can only change before registration closes.</p>}
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" variant="primary" size="md">Save Changes →</Button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2.5 border-t border-dashed border-white/15 pt-4">
        <Button variant="secondary" size="md" onClick={duplicate}>Duplicate Session</Button>
        <Button variant="danger" size="md" onClick={remove}>Delete Session</Button>
      </div>
    </div>
  )
}

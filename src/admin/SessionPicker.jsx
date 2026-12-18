import { useEffect, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import Select from '../components/Select'
import { STATUS_META } from '../config/tournament'
import { useConfirm } from '../context'
import { db } from '../firebase'
import { fmtDate } from '../fmtDate'
import { setActive } from './actions'
import SessionTools from './SessionTools'

export default function SessionPicker({ active, session, teams, toast, compact = false }) {
  const confirm = useConfirm()
  const [list, setList] = useState([])

  useEffect(() => onSnapshot(
    collection(db, 'sessions'),
    (q) => setList(q.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => !s.deleted).sort((a, b) => (b.date?.seconds ?? 0) - (a.date?.seconds ?? 0))),
    () => {},
  ), [])

  const change = async (id) => {
    if (id === active) return
    if (!(await confirm('All players and projector screens will immediately switch to the selected session.', { title: 'Switch active session?', confirmLabel: 'Switch Session' }))) return
    return setActive(id)
      .then(() => toast('Active session updated for all screens'))
      .catch(() => toast('Could not switch session'))
  }

  const options = list.map((s) => ({
    value: s.id,
    label: `${s.name} · ${STATUS_META[s.status]?.short ?? s.status}${compact ? '' : ` · ${fmtDate(s.date)}`}`,
  }))

  if (compact) {
    if (!list.length) return null
    return (
      <Select
        label="Active session"
        value={active}
        onChange={change}
        options={options}
        placeholder="Select session…"
        className="w-48 sm:w-60"
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {list.length > 0 && (
        <div>
          <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
            Active Session
          </span>
          <Select label="Active session" value={active} onChange={change} options={options} className="w-full" />
        </div>
      )}
      {session && (
        <SessionTools
          key={session.id}
          session={session}
          teams={teams}
          others={list.filter((s) => s.id !== session.id)}
          toast={toast}
        />
      )}
    </div>
  )
}

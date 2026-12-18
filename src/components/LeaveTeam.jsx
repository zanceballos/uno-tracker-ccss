import { useState } from 'react'
import { useApp, useConfirm } from '../context'
import { leaveTeam } from '../leaveTeam'
import Button from './Button'

export default function LeaveTeam({ className = '' }) {
  const { session, user, myTeam } = useApp()
  const confirm = useConfirm()
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (session?.status !== 'registration' || !myTeam) return null

  const leave = async () => {
    if (busy) return
    const ok = await confirm(`You will leave Team ${myTeam.name}. You can pick another team while registration is open.`, {
      title: 'Leave team?',
      confirmLabel: 'Leave team',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    try {
      await leaveTeam(session.id, user.uid, myTeam.id)
    } catch {
      setErr('Could not leave the team. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={className}>
      <Button variant="danger" size="sm" className="w-full" disabled={busy} onClick={leave}>
        {busy ? 'Leaving…' : 'Leave team'}
      </Button>
      {err && <p role="alert" className="mt-2 text-xs font-semibold text-uno-yellow">{err}</p>}
    </div>
  )
}

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Link, Navigate } from 'react-router-dom'
import { doc, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore'
import Button from '../components/Button'
import { CheckIcon, ClockIcon } from '../components/Icons'
import LeaveTeam from '../components/LeaveTeam'
import TeamBadge from '../components/TeamBadge'
import { CardFlipLoader } from '../components/motion/Loaders'
import { resolveTeamColor } from '../components/teamColors'
import { useApp, useConfirm } from '../context'
import { db } from '../firebase'
import useOnline from '../hooks/useOnline'
import { leaveTeam } from '../leaveTeam'
import { INVALID_SHAKE } from '../lib/motion'
import { findTeamByCodeOrName, formatTeamHeading } from '../logic/teamName'

export default function Join() {
  const { session, teams, user, myTeam, myName, registered, loading } = useApp()
  const confirm = useConfirm()
  const mixed = session?.mode === 'mixed'
  const [name, setName] = useState('')
  const [selectedTeamId, setSelectedTeamId] = useState('')
  const [code, setCode] = useState('')
  const [showCodeInput, setShowCodeInput] = useState(false)
  const [err, setErr] = useState('')
  const [shakeCount, setShakeCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const online = useOnline()

  const fail = (message) => {
    setErr(message)
    setShakeCount((n) => n + 1)
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-white/15">
        <CardFlipLoader caption="OPENING REGISTRATION…" compact />
      </div>
    )
  }

  if (myTeam) {
    const c = resolveTeamColor(myTeam)
    return (
      <div className="mx-auto max-w-lg py-6">
        <div className="uno-wild-frame rounded-3xl">
          <div className="rounded-[21px] bg-uno-black p-6 text-center sm:p-7">
            <span className="uno-stamp border-uno-green/50 bg-uno-green/20 text-uno-green">
              <CheckIcon className="size-3.5" />
              PASS · CONFIRMED
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {formatTeamHeading(myTeam.name)}
            </h1>
            <div className="mt-3 flex justify-center">
              <TeamBadge color={myTeam.color} colorIndex={myTeam.colorIndex} name={myTeam.name} size="lg" pill />
            </div>

            <div className="mt-6 border-t border-dashed border-white/18 pt-5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                YOUR TEAMMATES ({myTeam.members.length})
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {myTeam.members.map((m, i) => (
                  <span key={`${m}${i}`} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-uno-card px-3.5 py-1.5 text-sm font-bold text-white">
                    <span className="font-mono text-[10px] font-bold text-uno-yellow">{String(i + 1).padStart(2, '0')}</span>
                    {m}
                  </span>
                ))}
              </div>
            </div>

            <p className="mt-5 text-sm text-ink-muted">
              Keep this page open. You will automatically move to your table when Round 1 starts.
            </p>
            <div className={`mx-auto mt-4 h-1.5 w-24 rounded-full ${c.bar}`} />

            <div className="mt-6 flex flex-col items-center gap-2.5 border-t border-dashed border-white/18 pt-5">
              <LeaveTeam />
              <Link to="/" className="inline-flex h-10 items-center justify-center font-mono text-xs font-bold uppercase tracking-[0.1em] text-ink-muted hover:text-white">
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (mixed && registered) {
    const leave = async () => {
      if (session.status !== 'registration') return
      const ok = await confirm('You will be taken off the list. You can join again while registration is open.', {
        title: 'Leave registration?',
        confirmLabel: 'Leave',
        danger: true,
      })
      if (!ok) return
      try {
        await leaveTeam(session.id, user.uid, null)
      } catch {
        setErr('Could not leave. Please try again.')
      }
    }

    return (
      <div className="mx-auto max-w-lg py-6">
        <div className="uno-panel-yellow overflow-hidden rounded-2xl text-center">
          <div aria-hidden="true" className="uno-strip-yellow h-2 w-full border-b border-white/15" />
          <div className="p-6 sm:p-7">
            <span className="uno-stamp">QUEUE · MIXED DRAW</span>
            <div className="mt-4 flex justify-center">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl border-2 border-white bg-uno-yellow text-uno-black shadow-[3px_3px_0_0_rgba(255,255,255,0.22)]">
                <ClockIcon className="size-6" />
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white">
              You&apos;re in, {myName}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
              Waiting for the organiser to assign mixed teams. Your team color and teammates will show up here automatically.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 border-t border-dashed border-white/18 pt-5">
              {session.status === 'registration' && (
                <Button variant="danger" size="md" className="w-full" onClick={leave}>
                  Leave list
                </Button>
              )}
              {err && <p role="alert" className="text-xs font-semibold text-uno-yellow">{err}</p>}
              <Link to="/" className="inline-flex h-10 items-center justify-center font-mono text-xs font-bold uppercase tracking-[0.1em] text-ink-muted hover:text-white">
                ← Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (session?.status !== 'registration') return <Navigate to="/" replace />

  const pickedTeam =
    (selectedTeamId && teams.find((t) => t.id === selectedTeamId)) ||
    findTeamByCodeOrName(teams, code)

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!user) return fail('Could not connect. Refresh the page and try again.')
    if (!name.trim()) return fail('Please enter your first name or nickname.')

    if (mixed) {
      setBusy(true)
      try {
        await setDoc(doc(db, 'sessions', session.id, 'players', user.uid), {
          name: name.trim(),
          teamId: null,
          points: 0,
          createdAt: serverTimestamp(),
        })
        localStorage.setItem('uno-reg', JSON.stringify({ sessionId: session.id, teamId: null, name: name.trim() }))
      } catch {
        setErr('Could not join. Check your connection and try again.')
      } finally {
        setBusy(false)
      }
      return
    }

    const team = pickedTeam
    if (!team) return fail('Pick a team below or enter a team name or code like "Yellow 2".')
    if ((team.size ?? 0) >= 4) return fail(`${formatTeamHeading(team.name)} is full (4 players). Pick another team.`)

    setBusy(true)
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, 'sessions', session.id, 'teams', team.id)
        const snap = await tx.get(ref)
        if (!snap.exists()) throw new Error('missing')
        const size = snap.data()?.size ?? 0
        if (size >= 4) throw new Error('full')
        tx.set(doc(db, 'sessions', session.id, 'players', user.uid), {
          name: name.trim(),
          teamId: team.id,
          points: 0,
          createdAt: serverTimestamp(),
        })
        tx.update(ref, { size: size + 1 })
      })
      localStorage.setItem('uno-reg', JSON.stringify({ sessionId: session.id, teamId: team.id, name: name.trim() }))
    } catch (ex) {
      setErr(
        ex.message === 'full'
          ? `${formatTeamHeading(team.name)} just filled up. Try another team.`
          : ex.message === 'missing'
            ? 'That team is no longer available. Please pick another team.'
            : 'Could not join. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl">
      <div className="mb-6">
        <span className="uno-stamp border-uno-green/50 bg-uno-green/15 text-uno-green">
          <span className="size-2 rounded-full bg-uno-green animate-live-pulse" />
          REGISTRATION OPEN
        </span>
        <h1 className="mt-2.5 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Join {session.name}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {mixed
            ? 'Mixed teams mode — enter your first name and the organiser will draw the teams.'
            : 'Enter your first name and tap an open team below (3 players ideal, 4 max).'}
        </p>
      </div>

      {/* 01 / First Name */}
      <section className="uno-panel overflow-hidden rounded-2xl">
        <div aria-hidden="true" className="uno-strip-green h-1.5 w-full border-b border-white/15" />
        <div className="p-5 sm:p-6">
          <label htmlFor="player-name" className="uno-stamp">
            01 / YOUR FIRST NAME
          </label>
          <p className="mt-2 text-xs text-ink-muted">Just one word, no surnames. Shown on live tables.</p>
          <input
            id="player-name"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            autoComplete="given-name"
            placeholder="e.g. Alex"
            className="mt-3 h-12 w-full rounded-xl border-2 border-white/25 bg-uno-black px-4 text-lg font-bold text-white placeholder:text-ink-subtle focus:border-uno-yellow focus:outline-none"
          />
        </div>
      </section>

      {/* 02 / Pick a Team */}
      {!mixed && (
        <section className="uno-panel mt-5 overflow-hidden rounded-2xl">
          <div aria-hidden="true" className="uno-strip-yellow h-1.5 w-full border-b border-white/15" />
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-white/18 pb-4">
              <div>
                <span className="uno-stamp">02 / PICK A TEAM</span>
                <p className="mt-2 text-xs text-ink-muted">Tap any open team to join your friends</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCodeInput((v) => !v)}
                className="cursor-pointer font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-uno-yellow underline-offset-4 hover:underline"
              >
                {showCodeInput ? 'Hide code input' : 'Type team code'}
              </button>
            </div>

            {showCodeInput && (
              <div className="mt-4">
                <label htmlFor="team-code" className="sr-only">Team name or code</label>
                <input
                  id="team-code"
                  value={code}
                  onChange={(e) => {
                    const v = e.target.value
                    setCode(v)
                    const match = findTeamByCodeOrName(teams, v)
                    setSelectedTeamId(match?.id ?? '')
                  }}
                  placeholder='e.g. "The Wild Cards" or "Yellow 2"'
                  className="h-11 w-full rounded-xl border-2 border-white/25 bg-uno-black px-3.5 text-base font-bold text-white placeholder:text-ink-subtle focus:border-uno-yellow focus:outline-none"
                />
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {teams.map((t) => {
                const c = resolveTeamColor(t)
                const n = t.members.length
                const full = n >= 4
                const sel = pickedTeam?.id === t.id

                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={full}
                    aria-pressed={sel}
                    onClick={() => {
                      setSelectedTeamId(t.id)
                      setCode(t.name)
                    }}
                    className={`relative flex cursor-pointer items-stretch overflow-hidden rounded-2xl text-left transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 ${
                      sel
                        ? 'border-2 border-white bg-uno-elevated shadow-[4px_4px_0_0_#FFDE00]'
                        : 'border border-white/20 bg-uno-black hover:border-white/50'
                    }`}
                  >
                    <span aria-hidden="true" className={`w-2 shrink-0 ${c.bar}`} />
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <TeamBadge color={t.color} colorIndex={t.colorIndex} name={t.name} size="md" pill />
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className={`font-mono text-xs font-extrabold tabular-nums ${full ? 'text-uno-red' : 'text-ink-muted'}`}>
                            {full ? 'FULL' : `${n}/4`}
                          </span>
                          <span className="flex gap-0.5" aria-hidden="true">
                            {[0, 1, 2, 3].map((dot) => (
                              <span key={dot} className={`size-2 rounded-full ${dot < n ? c.bar : 'bg-white/15'}`} />
                            ))}
                          </span>
                        </div>
                      </div>
                      <p className="truncate text-sm font-medium text-ink-muted">
                        {n ? t.members.join(', ') : 'Open — be the first to join'}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {!online && (
        <p role="alert" className="mt-4 rounded-2xl border-2 border-uno-yellow bg-uno-yellow/15 px-4 py-3 text-sm font-bold text-uno-yellow">
          You are offline. Reconnect to join the tournament.
        </p>
      )}
      {err && (
        <motion.p
          key={`join-err-${shakeCount}`}
          animate={INVALID_SHAKE}
          role="alert"
          className="mt-4 rounded-2xl border-2 border-uno-red bg-uno-red/15 px-4 py-3 text-sm font-bold text-[#FF8A8E]"
        >
          {err}
        </motion.p>
      )}

      <Button type="submit" variant="yellow" size="lg" disabled={busy || !online} className="mt-5 w-full">
        {busy ? 'Joining…' : mixed ? 'Join Tournament →' : pickedTeam ? `Join ${formatTeamHeading(pickedTeam.name)} →` : 'Join Team →'}
      </Button>
    </form>
  )
}

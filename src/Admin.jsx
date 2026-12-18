import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import AdminLogin from './admin/AdminLogin'
import InlineTeamName from './admin/InlineTeamName'
import NextStep from './admin/NextStep'
import PointsEditor from './admin/PointsEditor'
import RoundGuide from './admin/RoundGuide'
import SessionPicker from './admin/SessionPicker'
import TeamEditor from './admin/TeamEditor'
import Tracking from './admin/Tracking'
import { ROUND_SECONDS, advance, createSession, endRound, finish, goBack, resetAll, saveScore, seatTeam, setPlayersPerTeam, setRounds, setSeating, startTimer, undoScore } from './admin/actions'
import { Alert, Section, Stepper } from './admin/ui'
import Backdrop from './components/Backdrop'
import Button from './components/Button'
import DateTimePicker from './components/DateTimePicker'
import Footer from './components/Footer'
import { LogOutIcon, PlusIcon, TvIcon, UnoMark, UsersIcon } from './components/Icons'
import Modal from './components/Modal'
import RoundEndedModal from './components/RoundEndedModal'
import RulesButton from './components/RulesButton'
import Select from './components/Select'
import StandingsTable from './components/StandingsTable'
import TableCard from './components/TableCard'
import TimerBar from './components/TimerBar'
import Toast from './components/Toast'
import TournamentBracket from './components/TournamentBracket'
import { resolveTeamColor } from './components/teamColors'
import { TOURNAMENT_CONFIG } from './config/tournament'
import { useApp, useConfirm } from './context'
import { auth } from './firebase'
import { defaultSessionDateTime } from './fmtDate'
import useCountdownTo from './hooks/useCountdownTo'
import useOnline from './hooks/useOnline'
import useScores from './hooks/useScores'
import { DEFAULT_ROUNDS, MAX_ROUNDS, nextAfterLeague } from './logic/flow'
import { prereqs, previousStatus, ready } from './logic/guard'
import { pickSeat } from './logic/late'
import { MODES } from './logic/modes'
import { DEFAULT_PER_TEAM } from './logic/participants'
import { finalistNote, finalistPlan, nextInLine } from './logic/ranking'
import { setRole } from './role'

const ACTIONS = [
  { label: 'Open Registration', ok: (s) => s === 'upcoming', to: () => 'registration' },
  { label: 'Close Registration', ok: (s) => s === 'registration', to: () => 'closed' },
  { label: 'Start Round 1', ok: (s) => s === 'closed', to: () => 'round1' },
  { label: 'Start Grand Final', ok: (s, r, p) => s === 'playoff' && p.state === 'resolved', to: () => 'final' },
  { label: 'Finish Tournament', ok: (s) => s === 'final', to: () => 'done' },
]
const DESC = {
  'Open Registration': 'Players can scan the QR code and join teams on their phones.',
  'Close Registration': 'Locks player self-registration. You can still edit teams in the Teams tab.',
  'Start Round 1': 'Seats active teams at tables and updates all screens.',
  'Start Grand Final': 'Seats the Top 3 finalists together for the championship game.',
  'Finish Tournament': 'Saves final podium and player scores to the Hall of Fame.',
}
const STEPS = [
  { key: 'upcoming', label: 'Setup' },
  { key: 'registration', label: 'Register' },
  { key: 'closed', label: 'Teams' },
  { key: 'round1', label: 'Round 1' },
  { key: 'round2', label: 'Round 2' },
  { key: 'round3', label: 'Round 3' },
  { key: 'playoff', label: 'Play-Off' },
  { key: 'final', label: 'Final' },
  { key: 'done', label: 'Done' },
]
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const KEY = { round1: '1', round2: '2', round3: '3', playoff: 'playoff', final: 'final' }

function NewSession({ toast, onDone }) {
  const [f, setF] = useState(() => ({ name: '', date: defaultSessionDateTime(), teamCount: 5, mode: 'choose' }))
  const [busy, setBusy] = useState(false)
  const input = 'mt-1.5 h-10 w-full rounded-xl border border-white/25 bg-uno-black px-3 text-sm font-semibold text-white focus:border-uno-yellow focus:outline-none'
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (!f.date) return toast('Please choose a date & time')
    setBusy(true)
    try {
      await createSession({ ...f, teamCount: Number(f.teamCount) })
      toast('New session created and set live')
      onDone()
    } catch {
      toast('Could not create session')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3.5">
      <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
        Session Name
        <input required placeholder="e.g. Friday UNO Night" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={input} />
      </label>
      <div>
        <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
          Date &amp; Time
        </span>
        <DateTimePicker value={f.date} onChange={(date) => setF({ ...f, date })} />
      </div>
      <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
        Number of Teams (2–12)
        <input required type="number" min="2" max="12" value={f.teamCount} onChange={(e) => setF({ ...f, teamCount: e.target.value })} className={input} />
      </label>
      <div>
        <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
          How Do Players Get Teams?
        </span>
        <Select label="Team mode" value={f.mode} onChange={(mode) => setF({ ...f, mode })} options={MODES} className="w-full" />
      </div>
      <Button type="submit" variant="yellow" size="lg" disabled={busy} className="mt-2 w-full">
        {busy ? 'Creating…' : 'Create Session →'}
      </Button>
    </form>
  )
}

export default function Admin() {
  const { user, isAdmin, loading, session, teams, players } = useApp()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const online = useOnline()
  const [toast, setToast] = useState('')
  const [newOpen, setNewOpen] = useState(false)
  const [tab, setTab] = useState('run')
  const [busy, setBusy] = useState(false)
  const scores = useScores(isAdmin ? session?.id : null)
  const left = useCountdownTo(session?.roundEndsAt)
  const sid = session?.id
  const rounds = session?.rounds ?? DEFAULT_ROUNDS

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-uno-black text-sm font-semibold text-ink-muted">
        Loading Organiser Dashboard…
      </div>
    )
  }
  if (!user || user.isAnonymous) return <AdminLogin />
  if (!isAdmin) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center bg-uno-black p-6 text-center text-white">
        <div className="uno-panel-red max-w-sm rounded-2xl p-6 sm:p-7">
          <span className="uno-stamp border-uno-red/50 bg-uno-red/20 text-[#FF8A8E]">ACCESS · DENIED</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight">Not an Organiser Account</h1>
          <p className="mt-2 text-sm text-ink-muted">
            This Firebase user does not have an <code>admins/&lt;UID&gt;</code> document. Ask the maintainer to grant organiser access.
          </p>
          <Button variant="secondary" className="mt-5 w-full" onClick={() => signOut(auth).catch(() => setToast('Could not sign out'))}>
            Sign Out
          </Button>
        </div>
      </div>
    )
  }

  const status = session?.status
  const round = KEY[status]
  const tables = (round && session.seating?.[round]) ?? []
  const byId = Object.fromEntries(teams.map((t) => [t.id, t]))
  const seated = new Set(tables.flatMap((t) => t.teams))
  const late = round && round !== 'final' && round !== 'playoff' ? teams.filter((t) => t.members.length && !seated.has(t.id)) : []
  const empty = teams.filter((t) => !t.members.length)
  const inPlay = round && round !== 'final'
  const dropped = round ? empty.filter((t) => seated.has(t.id)) : []
  const scoredAt = tables.map((_, j) => scores[`${round}_${j}`])
  const lonely = inPlay ? tables.map((t, i) => ({ i, t })).filter(({ t }) => t.teams.length === 1 && !dropped.some((d) => d.id === t.teams[0])) : []
  const perTeam = session?.format?.playersPerTeam ?? DEFAULT_PER_TEAM
  const unscored = tables.filter((t, i) => t.teams.length && !scores[`${round}_${i}`]).length
  const unassignedCount = players.filter((p) => !p.teamId).length

  const plan = finalistPlan(session, teams, scores)
  const lastRound = status === `round${rounds}`
  const action = ACTIONS.find((a) => a.ok(status, rounds, plan))
  const hint = status === 'done'
    ? 'Tournament saved to Hall of fame. Switch sessions in Settings or create a new one.'
    : plan.state === 'blocked' && (lastRound || status === 'playoff')
      ? `${plan.tie.teams.length} teams are tied for ${plan.tie.spots} finalist spot(s) and a play-off cannot break it. Open Settings → Fix Team Points.`
      : status === 'playoff' ? 'Score the play-off table to continue to the Grand Final.' : ''

  const timerPending = round && left == null
  const info = prereqs({ status, left, teams, players, tables, scores, round, dropped })
  const n = Number(round)
  const isLeagueRound = /^\d$/.test(round ?? '')
  const to = isLeagueRound ? nextAfterLeague({ ...session, rounds: n }, teams, scores) : null

  const run = async (a) => {
    if (busy) return
    if (!ready(info)) return setToast('Finish the checklist first')
    const next = a.to(status)
    if (next.startsWith('round') && teams.length - empty.length < 2) return setToast('Need at least 2 teams with players')
    const skip = next.startsWith('round') && empty.length ? `\n\n${empty.map((t) => t.name).join(', ')} have no players and will be ${next === 'round1' ? 'removed' : 'skipped'}.` : ''
    const warn = skip + (round && next !== 'done'
      ? `${unscored ? `\n\n${unscored} table(s) have no score yet.` : ''}${late.length ? `\n\n${late.map((t) => t.name).join(', ')} not seated this round.` : ''}`
      : '')
    if (!(await confirm(`All player phones and projector displays will update.${warn}`, { title: `${a.label}?`, confirmLabel: a.label }))) return
    setBusy(true)
    try {
      const w = next === 'done' ? await finish(session, teams, players, scores) : await advance(session, teams, next, scores)
      setToast(w || `${a.label} complete`)
    } catch {
      setToast('Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const back = async () => {
    if (busy) return
    const prev = previousStatus(status, session, scores)
    if (!prev) return
    if (!(await confirm('Everyone will return to the previous step. Saved scores remain safe.', { title: 'Go back one step?', confirmLabel: 'Go Back' }))) return
    setBusy(true)
    goBack(sid, prev)
      .then(() => setToast('Returned one step'))
      .catch(() => setToast('Could not go back'))
      .finally(() => setBusy(false))
  }

  const undo = (i) => async () => {
    if (!(await confirm('Points from this table will be reverted so you can re-enter them.', { title: `Undo Table ${i + 1} score?`, confirmLabel: 'Undo Score', danger: true }))) return
    return undoScore(sid, `${round}_${i}`, scores[`${round}_${i}`]).then(() => setToast(`Table ${i + 1} score removed`)).catch(() => setToast('Could not undo score'))
  }

  const startT = () => {
    if (busy) return
    setBusy(true)
    startTimer(sid)
      .then(() => setToast('15-minute timer started'))
      .catch(() => setToast('Could not start timer'))
      .finally(() => setBusy(false))
  }
  const restartT = async () => {
    if (busy) return
    if (!(await confirm('Restarts the 15-minute countdown for every player and projector.', { title: 'Restart timer?', confirmLabel: 'Restart' }))) return
    setBusy(true)
    startTimer(sid)
      .then(() => setToast('Timer restarted'))
      .catch(() => setToast('Could not restart timer'))
      .finally(() => setBusy(false))
  }
  const endT = async () => {
    if (busy) return
    if (!(await confirm('Ends the clock now so tables can count remaining cards.', { title: 'End round early?', confirmLabel: 'End Round' }))) return
    setBusy(true)
    endRound(sid)
      .then(() => setToast('Round ended — enter table scores'))
      .catch(() => setToast('Could not end round'))
      .finally(() => setBusy(false))
  }
  const wipeAll = async () => {
    const ok = await confirm('Permanently deletes ALL sessions, teams, players, scores, and past leaderboards.', {
      title: 'Delete everything?', confirmLabel: 'Delete All', danger: true, confirmText: 'DELETE',
    })
    if (!ok) return
    try { await resetAll(); setToast('All sessions and standings deleted') } catch { setToast('Could not delete everything') }
  }

  const save = (i) => (entries, winnerId, participants) =>
    saveScore(sid, `${round}_${i}`, entries, winnerId, scores[`${round}_${i}`], participants)
      .then(() => setToast(`Table ${i + 1} scored`))
      .catch((e) => setToast(e.message.length < 90 ? e.message : 'Could not save score'))

  const goRound = async () => {
    if (busy) return
    if (!(await confirm(`Teams will rotate to fresh tables for Round ${n + 1}.`, { title: `Start Round ${n + 1}?`, confirmLabel: `Start Round ${n + 1}` }))) return
    setBusy(true)
    try {
      const nextRounds = n + 1 > rounds ? n + 1 : undefined
      setToast((await advance(session, teams, `round${n + 1}`, scores, { rounds: nextRounds })) || `Round ${n + 1} tables ready`)
    } catch {
      setToast('Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const goFinals = async () => {
    if (busy || !to) return
    const skipping = n < rounds
    if (!(await confirm(
      skipping ? `Only ${n} round${n > 1 ? 's' : ''} will count. Remaining league rounds will be skipped.` : 'All screens will advance to the next stage.',
      { title: skipping ? 'Skip to Finals?' : to === 'playoff' ? 'Start Tie-Break Play-Off?' : 'Start Grand Final?', confirmLabel: skipping ? 'Skip to Finals' : 'Continue' },
    ))) return
    setBusy(true)
    try {
      await advance(session, teams, to, scores, { rounds: n })
      setToast(to === 'playoff' ? 'Play-Off table ready' : 'Grand Final table ready')
    } catch {
      setToast('Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const secondary = []
  let main = null
  if (['upcoming', 'registration', 'closed'].includes(status)) main = action && { label: action.label, desc: DESC[action.label], onClick: () => run(action) }
  else if (timerPending) main = { label: `Start Timer (${mmss(ROUND_SECONDS)})`, desc: 'Once all teams are seated with 7 cards each, start the 15-minute clock.', onClick: startT }
  else if (left > 0) secondary.push({ label: 'End Round Early', always: true, onClick: endT })
  else if (left === 0 && isLeagueRound) {
    const fin = { label: to === 'playoff' ? 'Start Tie-Break Play-Off' : n < rounds ? 'Skip to Finals' : 'Start Grand Final', onClick: goFinals, disabled: !to }
    const more = n < MAX_ROUNDS && { label: n < rounds ? `Start Round ${n + 1}` : `Play Extra Round (Round ${n + 1})`, onClick: goRound }
    main = n < rounds ? more : fin
    secondary.push(...[n < rounds ? fin : more].filter(Boolean))
  } else if (left === 0) main = action && { label: action.label, desc: DESC[action.label], onClick: () => run(action) }

  const prev = previousStatus(status, session, scores)
  const canBack = status !== 'upcoming' && status !== 'done' && !(left > 0)
  const phase = status === 'closed' || left == null ? 'setup' : left > 0 ? 'play' : 'score'
  const guideTitle = status === 'closed' ? 'Before Round 1 Checklist' : status === 'final' ? 'Grand Final Checklist' : status === 'playoff' ? 'Play-Off Checklist' : `Round ${round} Facilitator Checklist`
  const preRound = ['upcoming', 'registration', 'closed'].includes(status)
  const tieNotes = ((lastRound && left === 0) || status === 'playoff' || status === 'final') ? finalistNote(session, teams, scores) : null
  const activeTeamCount = teams.filter((t) => t.members.length).length || teams.length
  const stageShort = round ? (round === 'final' ? 'Final' : round === 'playoff' ? 'Play-Off' : `Round ${round}/${rounds}`) : status === 'done' ? 'Finished' : 'Setup'

  const WORKSPACE_TABS = [
    { id: 'run', label: 'Run Game' },
    { id: 'teams', label: unassignedCount > 0 ? `Teams (${unassignedCount}!)` : 'Teams' },
    { id: 'standings', label: 'Standings' },
    { id: 'settings', label: 'Settings' },
  ]

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-clip bg-uno-black text-white">
      <Backdrop />

      {/* Clean Single-Row Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/12 bg-uno-black/95">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" className="flex shrink-0 items-center gap-2">
              <UnoMark className="size-7" />
              <span className="font-display text-xl font-extrabold text-white">
                {TOURNAMENT_CONFIG.appName}
              </span>
            </Link>

            {session && (
              <nav
                role="tablist"
                aria-label="Organiser sections"
                className="hidden items-center gap-1 rounded-full border border-white/20 bg-uno-card p-1 md:flex"
              >
                {WORKSPACE_TABS.map((t) => {
                  const active = tab === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(t.id)}
                      className={`inline-flex h-8 cursor-pointer items-center rounded-full px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition lg:px-3.5 ${
                        active ? 'bg-white text-uno-black' : 'text-ink-muted hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/display"
              target="_blank"
              rel="noreferrer"
              title="Open Projector Mode"
              className="hidden min-h-9 items-center gap-1.5 rounded-full border border-white/30 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white shadow-[2px_2px_0_0_rgba(255,255,255,0.2)] transition hover:-translate-x-[1px] hover:-translate-y-[1px] hover:border-white sm:inline-flex"
            >
              <TvIcon className="size-3.5 text-uno-blue" />
              <span className="hidden lg:inline">Projector</span>
            </Link>
            <RulesButton />
            <Button variant="yellow" size="sm" onClick={() => setNewOpen(true)}>
              <PlusIcon className="size-3.5" />
              <span>New</span>
            </Button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await signOut(auth)
                  setRole(null)
                  navigate('/')
                } catch {
                  setToast('Could not sign out. Try again.')
                }
              }}
              title="Log out"
              aria-label="Log out"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 text-ink-muted transition hover:border-white hover:text-white"
            >
              <LogOutIcon className="size-4" />
            </button>
          </div>
        </div>
      </header>

      {!online && (
        <div role="alert" className="relative mx-auto mt-3 max-w-5xl px-4">
          <div className="rounded-2xl border border-uno-yellow bg-uno-yellow/15 px-4 py-2 text-center text-xs font-bold text-uno-yellow">
            You are offline. Keep this tab open — changes will sync automatically when you reconnect.
          </div>
        </div>
      )}

      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pb-8 pt-6">
        {!session ? (
          <div className="uno-wild-frame mx-auto my-12 w-full max-w-lg rounded-3xl">
            <section className="rounded-[21px] bg-uno-black p-8 text-center">
              <UnoMark className="mx-auto size-12" />
              <h1 className="mt-4 font-display text-3xl font-extrabold text-white">No active session yet</h1>
              <p className="mt-2 text-sm text-ink-muted">
                Create your first UNO tournament session to generate teams, open QR registration, and launch Projector Mode.
              </p>
              <Button variant="yellow" size="lg" className="mt-6" onClick={() => setNewOpen(true)}>
                <PlusIcon className="size-4" />
                Create First Session
              </Button>
            </section>
          </div>
        ) : (
          <>
            {/* Compact Session Header + Inline Metadata + Flat Timeline */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                  {session.name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-ink-muted">
                  <span><b className="text-white tabular-nums">{activeTeamCount}</b> teams</span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span><b className="text-white tabular-nums">{players.length}</b> players</span>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="text-uno-yellow">{stageShort}</span>
                  {left != null && (
                    <>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className={`tabular-nums ${left <= 60 ? 'text-uno-red' : 'text-white'}`}>
                        {mmss(left)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <Stepper
                steps={STEPS.filter((s) => (rounds === 3 || s.key !== 'round3') && (s.key !== 'playoff' || status === 'playoff' || session.seating?.playoff))}
                current={status}
              />

              {/* Mobile Segmented Tabs */}
              <div role="tablist" aria-label="Organiser sections" className="grid grid-cols-4 gap-1 rounded-full border-2 border-white/25 bg-uno-card p-1 md:hidden">
                {WORKSPACE_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`min-h-8 cursor-pointer rounded-full px-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition ${
                      tab === t.id ? 'bg-white text-uno-black' : 'text-ink-muted hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* TAB 1: RUN GAME — Single-Focus Guided Flow */}
            {tab === 'run' && (
              <div className="flex flex-col gap-5">
                {/* 1. Unmistakable Top "Do This Now" Command Card */}
                {status === 'done' ? (
                  <div className="uno-wild-frame rounded-3xl">
                    <section className="flex flex-wrap items-center justify-between gap-4 rounded-[21px] bg-uno-black p-6">
                      <div>
                        <span className="uno-stamp border-uno-green/50 bg-uno-green/20 text-uno-green">
                          00 / COMPLETED
                        </span>
                        <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
                          Tournament finished!
                        </h2>
                        <p className="mt-1 text-sm text-ink-muted">{hint}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to="/display"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border-2 border-white bg-white px-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-uno-black shadow-[3px_3px_0_0_#FFDE00] transition hover:-translate-x-[1px] hover:-translate-y-[1px]"
                        >
                          <TvIcon className="size-4" />
                          Show Champion ↗
                        </Link>
                        <Button variant="yellow" size="md" onClick={() => setNewOpen(true)}>
                          + Start Next Session
                        </Button>
                      </div>
                    </section>
                  </div>
                ) : (
                  <>
                    <NextStep
                      info={info}
                      desc={main?.desc}
                      primary={main && { ...main, disabled: busy || main.disabled }}
                      secondary={secondary.map((b) => ({ ...b, disabled: busy || b.disabled }))}
                      onBack={canBack ? back : null}
                      backBlocked={!prev || busy}
                    />
                    {hint && status !== 'playoff' && (
                      <Alert tone="warn">{hint}</Alert>
                    )}
                  </>
                )}

                {/* 2. Live Round Clock Bar (only when running or ended) */}
                {round && left != null && (
                  <section className="uno-panel flex flex-wrap items-center gap-4 rounded-2xl p-4 sm:px-6">
                    <div className="min-w-[14rem] flex-1">
                      <TimerBar secondsLeft={left} totalSeconds={ROUND_SECONDS} compact />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" onClick={restartT}>Restart 15:00</Button>
                      {left > 0 && <Button variant="danger" size="sm" onClick={endT}>End Early</Button>}
                    </div>
                  </section>
                )}

                {/* 3. Contextual Alerts (only when an issue needs attention) */}
                {tieNotes && (
                  <Alert tone="warn">
                    <span className="block font-display text-lg font-extrabold text-uno-yellow">Tie at the Finalist Cut</span>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-white/90">
                      {tieNotes.map((l, idx) => <li key={`${idx}-${l}`}>{l}</li>)}
                    </ul>
                  </Alert>
                )}
                {players.length > 20 && <Alert>{players.length} players registered: consider opening a casual volunteer-led table.</Alert>}
                {teams.length > 9 && <Alert>{teams.length} teams: only 9 teams fit across 3 scored tables — add a casual table for extra teams.</Alert>}
                {empty.length > 0 && ['round1', 'round2', 'round3'].includes(status) && (
                  <Alert>{empty.map((t) => t.name).join(', ')} have 0 players and will be skipped next round.</Alert>
                )}

                {dropped.map((t) => {
                  const at = tables.findIndex((x) => x.teams.includes(t.id))
                  const sub = round === 'final' ? nextInLine(session, teams, scores, seated) : late[0]
                  const apply = (next, msg) => setSeating(session, round, next).then(() => setToast(msg)).catch(() => setToast('Could not update table'))
                  return (
                    <Alert
                      key={t.id}
                      tone="danger"
                      action={sub ? (
                        <Button size="sm" variant="primary" onClick={() => apply(tables.map((x, k) => (k === at ? { teams: x.teams.map((id) => (id === t.id ? sub.id : id)) } : x)), `${sub.name} seated at Table ${at + 1}`)}>
                          Replace with {sub.name}
                        </Button>
                      ) : (
                        <Button size="sm" variant="danger" onClick={() => apply(tables.map((x, k) => (k === at ? { teams: x.teams.filter((id) => id !== t.id) } : x)), `${t.name} removed from Table ${at + 1}`)}>
                          Remove from Table {at + 1}
                        </Button>
                      )}
                    >
                      Team {t.name} at Table {at + 1} now has 0 players. {sub ? `${sub.name} is next in line.` : 'No waiting team available.'}
                    </Alert>
                  )
                })}

                {lonely.map(({ i, t }) => {
                  const dest = pickSeat(tables.map((x, k) => (k === i ? { teams: ['-', '-', '-'] } : x)), scoredAt)
                  const team = byId[t.teams[0]]
                  return (
                    <Alert
                      key={`lone${i}`}
                      action={dest && (
                        <Button size="sm" variant="primary" onClick={() => setSeating(session, round, tables.map((x, k) => (k === i ? { teams: [] } : k === dest.i ? { teams: [...x.teams, t.teams[0]] } : x))).then(() => setToast(`${team?.name} moved to Table ${dest.i + 1}`)).catch(() => setToast('Could not move team'))}>
                          Move to Table {dest.i + 1}
                        </Button>
                      )}
                    >
                      Table {i + 1} has only Team {team?.name}. {dest ? 'Move them to an open table.' : 'All other tables are full.'}
                    </Alert>
                  )
                })}

                {late.map((t) => {
                  const spot = pickSeat(tables, tables.map((_, j) => scores[`${round}_${j}`]))
                  return (
                    <Alert
                      key={t.id}
                      action={spot && (
                        <Button size="sm" variant="primary" onClick={() => seatTeam(session, round, tables, spot.i, t.id).then(() => setToast(`${t.name} seated at Table ${spot.i + 1}`)).catch(() => setToast('Could not seat team'))}>
                          Seat at Table {spot.i + 1}
                        </Button>
                      )}
                    >
                      {spot ? `Team ${t.name} is not seated in this round yet.` : `Team ${t.name} cannot be seated (all tables full) — they will join next round.`}
                    </Alert>
                  )
                })}

                {/* 4. Focused Stage Workspace (ONE clear task below the command bar) */}
                {round ? (
                  <>
                    <Section
                      id="round"
                      title={round === 'final' ? 'Grand Final Score Sheet' : round === 'playoff' ? 'Tie-Break Play-Off Score Sheet' : `Round ${round} Table Scores`}
                      hint="Pick who went out first (if anyone), enter remaining cards, then save."
                      action={
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-muted">Players/team</span>
                          <Select
                            label="Players per team"
                            value={perTeam}
                            className="w-20"
                            onChange={(v) => setPlayersPerTeam(sid, v).catch(() => setToast('Could not update players per team'))}
                            options={[1, 2, 3, 4].map((v) => ({ value: v, label: String(v) }))}
                          />
                        </div>
                      }
                    >
                      <div className="grid gap-4 md:grid-cols-2">
                        {tables.map((t, i) => (!t.teams.length ? null : (
                          <TableCard
                            key={`${round}_${i}_${perTeam}_${t.teams.join(',')}_${scores[`${round}_${i}`] ? 1 : 0}`}
                            players={players}
                            perTeam={perTeam}
                            history={Object.entries(scores).filter(([k]) => k !== `${round}_${i}`).map(([, v]) => v.participants).filter(Boolean)}
                            index={i}
                            teams={t.teams.map((id) => byId[id]).filter(Boolean)}
                            saved={scores[`${round}_${i}`]}
                            onSave={save(i)}
                            onUndo={undo(i)}
                          />
                        )))}
                      </div>
                    </Section>
                    <RoundGuide key={status} phase={phase} title={guideTitle} />
                  </>
                ) : status === 'done' ? (
                  <StandingsTable session={session} teams={teams} scores={scores} finalMode />
                ) : (
                  /* Pre-Round Quick Shortcuts + Inline Team Naming */
                  <div className="flex flex-col gap-5">
                    <div className="grid gap-5 md:grid-cols-2">
                      <section className="uno-panel flex flex-col justify-between gap-4 overflow-hidden rounded-2xl">
                        <div aria-hidden="true" className="uno-strip-blue h-2 w-full border-b border-white/15" />
                        <div className="flex flex-1 flex-col justify-between gap-4 px-5 pb-5">
                          <div>
                            <span className="uno-stamp">02 / BIG SCREEN</span>
                            <h3 className="mt-2 font-display text-2xl font-bold text-white">Show QR on Projector</h3>
                            <p className="mt-1 text-sm text-ink-muted">
                              Opens the full-screen QR code and live team roster so kids can scan and join right away.
                            </p>
                          </div>
                          <div className="border-t border-dashed border-white/15 pt-4">
                            <Link
                              to="/display"
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-white bg-white px-4 font-mono text-xs font-bold uppercase tracking-[0.1em] text-uno-black shadow-[3px_3px_0_0_#FFDE00] transition hover:-translate-x-[1px] hover:-translate-y-[1px]"
                            >
                              <TvIcon className="size-4" />
                              Launch Projector ↗
                            </Link>
                          </div>
                        </div>
                      </section>

                      <section className="uno-panel flex flex-col justify-between gap-4 overflow-hidden rounded-2xl">
                        <div aria-hidden="true" className="uno-strip-yellow h-2 w-full border-b border-white/15" />
                        <div className="flex flex-1 flex-col justify-between gap-4 px-5 pb-5">
                          <div>
                            <span className="uno-stamp">03 / ROSTER</span>
                            <h3 className="mt-2 font-display text-2xl font-bold text-white">
                              {players.length} Players · {activeTeamCount} Teams
                            </h3>
                            <p className="mt-1 text-sm text-ink-muted">
                              {unassignedCount > 0
                                ? `${unassignedCount} player(s) are waiting for a team. Open Teams to auto-assign or place them.`
                                : 'Add walk-ins without phones, rename players, or rebalance teams anytime.'}
                            </p>
                          </div>
                          <div className="border-t border-dashed border-white/15 pt-4">
                            <Button variant={unassignedCount > 0 ? 'yellow' : 'secondary'} className="w-full" onClick={() => setTab('teams')}>
                              <UsersIcon className="size-4" />
                              {unassignedCount > 0 ? `Assign ${unassignedCount} Waiting →` : 'Open Teams & Walk-Ins →'}
                            </Button>
                          </div>
                        </div>
                      </section>
                    </div>

                    {teams.length > 0 && (
                      <Section
                        title="Team Names & Locked UNO Colors"
                        hint="Tap any team name to give them a fun custom name (1–24 chars). Their UNO color stays permanently locked."
                      >
                        <div className="grid gap-3 sm:grid-cols-2">
                          {teams.map((t) => {
                            const c = resolveTeamColor(t)
                            return (
                              <div
                                key={t.id}
                                className="relative flex items-start justify-between gap-2 overflow-hidden rounded-xl border border-white/18 bg-uno-black px-3.5 py-2.5 pl-4"
                              >
                                <span aria-hidden="true" className={`absolute bottom-1.5 left-0 top-1.5 w-1.5 rounded-r-full ${c.bar}`} />
                                <InlineTeamName sid={sid} team={t} teams={teams} toast={setToast} compact />
                                <span className="mt-1.5 shrink-0 font-mono text-[11px] font-bold tabular-nums text-ink-muted">
                                  {t.members.length}/4
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </Section>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: TEAMS — Dedicated Clean Roster Workspace */}
            {tab === 'teams' && (
              <Section title="Teams & Walk-Ins" hint="Auto-assign mixed teams, add kids without phones, move players, or rename inline.">
                {teams.length ? (
                  <TeamEditor
                    sid={sid}
                    session={session}
                    scores={scores}
                    mode={session.mode}
                    teams={teams}
                    players={players}
                    toast={setToast}
                    canAddTeam={['upcoming', 'registration', 'closed', 'round1', 'round2', 'round3'].includes(status)}
                    started={status.startsWith('round')}
                  />
                ) : (
                  <p className="text-sm text-ink-muted">No teams configured yet.</p>
                )}
              </Section>
            )}

            {/* TAB 3: STANDINGS — Table, Bracket & Fair Play */}
            {tab === 'standings' && (
              <div className="flex flex-col gap-6">
                <StandingsTable session={session} teams={teams} scores={scores} finalMode={status === 'done'} />
                <TournamentBracket session={session} teams={teams} scores={scores} />
                <Tracking scores={scores} teams={teams} players={players} />
              </div>
            )}

            {/* TAB 4: SETTINGS — Switch Session, Rounds & Point Overrides */}
            {tab === 'settings' && (
              <div className="flex flex-col gap-5">
                <Section title="Session Settings" hint="Switch active session, edit details, duplicate, or delete.">
                  <SessionPicker active={sid} session={session} teams={teams} toast={setToast} />
                  {preRound && (
                    <div className="mt-4 border-t border-dashed border-white/15 pt-4">
                      <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                        League Rounds Before Final
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <Select
                          label="Rounds"
                          value={rounds}
                          className="w-32"
                          onChange={(v) => setRounds(sid, v).then(() => setToast(`Set to ${v} league rounds + final`)).catch(() => setToast('Could not update rounds'))}
                          options={[{ value: 2, label: '2 rounds' }, { value: 3, label: '3 rounds' }]}
                        />
                        <p className="text-xs text-ink-muted">Use 2 rounds for 9 or fewer players.</p>
                      </div>
                    </div>
                  )}
                </Section>

                {!['upcoming', 'registration'].includes(status) && (
                  <Section title="Fix Team Points" hint="Manual override for mistakes or blocked ties.">
                    <PointsEditor sid={sid} teams={teams} toast={setToast} />
                  </Section>
                )}

                {import.meta.env.DEV && (
                  <Section title="Developer Tools" hint="Visible in local dev builds only." danger>
                    <p className="mb-3 text-xs text-ink-muted">
                      Permanently deletes every session, team, player, score, and past leaderboard in Firestore.
                    </p>
                    <Button variant="danger" size="sm" onClick={wipeAll}>
                      Delete All Sessions &amp; Standings
                    </Button>
                  </Section>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <Footer compactBottom />

      {newOpen && (
        <Modal title="New Session" onClose={() => setNewOpen(false)}>
          <NewSession toast={setToast} onDone={() => setNewOpen(false)} />
        </Modal>
      )}
      {session && round && <RoundEndedModal session={session} left={left} admin nextLabel={main?.label ?? action?.label} />}
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  )
}

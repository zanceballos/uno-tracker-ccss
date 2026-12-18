import { useState } from 'react'
import { Link } from 'react-router-dom'
import { signInWithEmailAndPassword } from 'firebase/auth'
import Backdrop from '../components/Backdrop'
import Button from '../components/Button'
import { UnoMark } from '../components/Icons'
import { auth } from '../firebase'

export default function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setErr('')
    setBusy(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch {
      setErr('Wrong email or password. Check with the tournament lead if you need a reset.')
    } finally {
      setBusy(false)
    }
  }

  const input = 'mt-1.5 h-11 w-full rounded-xl border border-white/20 bg-uno-black px-3.5 text-sm font-semibold text-white placeholder:text-ink-subtle focus:border-white focus:outline-none'

  return (
    <div className="relative min-h-svh overflow-x-clip bg-uno-black text-white">
      <Backdrop />
      <div className="relative mx-auto flex min-h-svh max-w-sm flex-col justify-center px-4 py-10">
        <div className="uno-wild-frame rounded-3xl">
          <form onSubmit={submit} className="rounded-[21px] bg-uno-card p-7">
            <div className="flex items-center gap-2.5">
              <UnoMark className="size-8" />
              <span className="uno-stamp">01 / VOLUNTEER ACCESS</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold text-white">
              Organiser login
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Sign in to run rounds, manage teams, and enter scores.
            </p>

            <div className="my-5 border-t border-dashed border-white/18" />

            <label htmlFor="email" className="block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              Email
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="organiser@example.com"
                className={input}
                required
              />
            </label>

            <label htmlFor="pw" className="mt-4 block font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              Password
              <input
                id="pw"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
                required
              />
            </label>

            {err && (
              <p role="alert" className="mt-4 rounded-xl border border-uno-red bg-uno-red/15 px-3.5 py-2.5 text-xs font-bold text-[#FF8A8E]">
                {err}
              </p>
            )}

            <Button type="submit" variant="yellow" size="lg" disabled={busy} className="mt-6 w-full">
              {busy ? 'Signing in…' : 'Enter Control Center →'}
            </Button>
          </form>
        </div>

        <Link
          to="/"
          className="mt-5 inline-flex min-h-10 items-center justify-center text-sm font-bold text-ink-muted hover:text-white"
        >
          ← Back to public site
        </Link>
      </div>
    </div>
  )
}

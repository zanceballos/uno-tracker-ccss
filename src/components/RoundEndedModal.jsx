import { useState } from 'react'
import { DEFAULT_ROUNDS } from '../logic/flow'
import Button from './Button'
import { ClockIcon } from './Icons'
import Modal from './Modal'

export default function RoundEndedModal({ session, left, admin, nextLabel }) {
  const [seen, setSeen] = useState(null)
  const st = session.status
  const key = `${session.id}:${st}:${session.roundEndsAt?.seconds}`
  if (left !== 0 || seen === key) return null

  const last = st === `round${session.rounds ?? DEFAULT_ROUNDS}`
  const label = st === 'final' ? 'The Grand Final' : st === 'playoff' ? 'The Play-Off' : `Round ${st.replace('round', '')}`
  const next = st === 'final'
    ? 'Next: the tournament winner and final podium will be announced.'
    : st === 'playoff'
      ? 'Next: the Top 3 finalists will be confirmed.'
      : last
        ? 'Next: Top 3 finalists are decided (with a play-off if tied).'
        : 'Next: new table assignments will appear on screen. Stay seated until volunteers call the move.'

  return (
    <Modal title="Time's up!" onClose={() => setSeen(key)}>
      <div className="mb-4 rounded-2xl border-2 border-uno-red bg-uno-red/15 p-4 shadow-[3px_3px_0_0_rgba(237,28,36,0.4)]">
        <span className="uno-stamp mb-2 border-uno-red/50 bg-uno-red text-white">00 / TIME&apos;S UP</span>
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-uno-red text-white">
            <ClockIcon className="size-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight text-white">{label} has ended</p>
            <p className="text-xs font-semibold text-white/85">Stop playing immediately and count remaining cards</p>
          </div>
        </div>
      </div>

      {admin ? (
        <ol className="space-y-2.5 border-y border-dashed border-white/15 py-3.5 text-sm leading-relaxed text-white/90">
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-mono text-xs font-extrabold text-uno-yellow">01</span>
            <span>Ask all tables to stop playing and count cards remaining.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-mono text-xs font-extrabold text-uno-yellow">02</span>
            <span>Enter each table&apos;s result (who went out + cards left) and save.</span>
          </li>
          <li className="flex items-start gap-2.5">
            <span className="mt-0.5 font-mono text-xs font-extrabold text-uno-yellow">03</span>
            <span>
              Once every table shows <span className="font-mono font-bold text-uno-green">SCORED</span>, press{' '}
              <span className="font-bold text-uno-yellow">{nextLabel ? `"${nextLabel}"` : 'the next step'}</span>.
            </span>
          </li>
        </ol>
      ) : (
        <div className="space-y-3 text-sm leading-relaxed text-white/90">
          <p>Put your cards down, count how many cards your team has left, and tell your table facilitator.</p>
          <p className="rounded-xl border border-dashed border-uno-yellow/50 bg-uno-black p-3 font-semibold text-uno-yellow">{next}</p>
        </div>
      )}

      <Button variant="yellow" className="mt-5 w-full" onClick={() => setSeen(key)}>
        Got it →
      </Button>
    </Modal>
  )
}

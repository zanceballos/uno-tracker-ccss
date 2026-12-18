import { useState } from 'react'
import { CrownIcon } from '../Icons'
import { resolveTeamColor } from '../teamColors'

// Pure CSS 3D authentic vibrant UNO cards (Red #ED1C24, Blue #0072BC, Green #00A651, Yellow #FFDE00).
export default function UnoCardFallback({ mode = 'hero', champion = null, className = '' }) {
  const [flipped, setFlipped] = useState(mode === 'champion')
  const c = champion ? resolveTeamColor(champion) : null

  if (mode === 'champion' && champion) {
    return (
      <div className={`flex flex-col items-center ${className}`}>
        <button
          type="button"
          onClick={() => setFlipped((v) => !v)}
          aria-label="Flip champion UNO card"
          className="card-3d-scene group h-64 w-44 cursor-pointer select-none sm:h-72 sm:w-48"
        >
          <div className={`card-3d-body relative h-full w-full ${flipped ? '' : 'is-flipped'}`}>
            <div
              className="card-3d-face absolute inset-0 flex flex-col justify-between rounded-[22px] border-[6px] border-white p-3.5"
              style={{ background: c?.hex ?? '#FFDE00' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-extrabold text-white drop-shadow">★</span>
                <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  Winner
                </span>
              </div>
              <div className="flex flex-col items-center justify-center rounded-[50%] bg-white px-3 py-5 text-center">
                <CrownIcon className="size-6 text-amber-500" />
                <span className="mt-1 line-clamp-2 font-display text-xl font-extrabold leading-tight text-uno-black">
                  {champion.name}
                </span>
                <span className="mt-0.5 text-xs font-extrabold tabular-nums text-slate-600">
                  {champion.points ?? 0} pts
                </span>
              </div>
              <div className="flex justify-end">
                <span className="font-display text-lg font-extrabold text-white drop-shadow">★</span>
              </div>
            </div>

            <div className="card-3d-face card-3d-back absolute inset-0 flex items-center justify-center rounded-[22px] border-[6px] border-white bg-uno-black p-4">
              <div className="flex h-24 w-full -rotate-16 items-center justify-center rounded-[50%] bg-uno-red">
                <span className="font-display text-4xl font-extrabold tracking-wide text-uno-yellow">
                  UNO
                </span>
              </div>
            </div>
          </div>
        </button>
        <span className="mt-2 text-[11px] font-semibold text-ink-muted">Tap card to flip</span>
      </div>
    )
  }

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={() => setFlipped((v) => !v)}
        aria-label="Flip UNO card"
        className="relative flex h-52 w-60 cursor-pointer items-center justify-center select-none sm:h-60 sm:w-64"
      >
        <span
          aria-hidden="true"
          className="absolute left-4 top-6 h-44 w-28 -rotate-14 rounded-2xl border-4 border-white bg-uno-blue sm:h-48 sm:w-32"
        >
          <span className="absolute left-2 top-1.5 font-display text-lg font-extrabold text-white">+2</span>
        </span>
        <span
          aria-hidden="true"
          className="absolute right-4 top-6 h-44 w-28 rotate-14 rounded-2xl border-4 border-white bg-uno-green sm:h-48 sm:w-32"
        >
          <span className="absolute right-2 top-1.5 font-display text-lg font-extrabold text-white">⇄</span>
        </span>

        <span className="card-3d-scene relative z-10 h-48 w-32 sm:h-52 sm:w-36">
          <span className={`card-3d-body relative block h-full w-full ${flipped ? 'is-flipped' : ''}`}>
            <span className="card-3d-face absolute inset-0 flex flex-col justify-between rounded-2xl border-[5px] border-white bg-uno-red p-2.5">
              <span className="text-left font-display text-xl font-extrabold leading-none text-white">7</span>
              <span className="mx-auto flex h-24 w-20 -rotate-12 items-center justify-center rounded-[50%] bg-white font-display text-5xl font-extrabold text-uno-red">
                7
              </span>
              <span className="text-right font-display text-xl font-extrabold leading-none text-white">7</span>
            </span>
            <span className="card-3d-face card-3d-back absolute inset-0 flex items-center justify-center rounded-2xl border-[5px] border-white bg-uno-black p-3">
              <span className="flex h-16 w-full -rotate-16 items-center justify-center rounded-[50%] bg-uno-red">
                <span className="font-display text-3xl font-extrabold text-uno-yellow">UNO</span>
              </span>
            </span>
          </span>
        </span>
      </button>
      <span className="text-[11px] font-semibold text-ink-muted">Tap card to flip</span>
    </div>
  )
}

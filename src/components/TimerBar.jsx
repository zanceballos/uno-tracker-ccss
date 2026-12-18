const p2 = (n) => String(n).padStart(2, '0')

// Boarding-pass inspired tactile countdown timer (Image 2): crisp monospace MIN / SEC boxes + progress bar.
export default function TimerBar({ secondsLeft, totalSeconds, size = 'md', compact = false }) {
  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const urgent = secondsLeft > 0 && secondsLeft <= 60
  const warn = secondsLeft > 60 && secondsLeft <= 120
  const ended = secondsLeft === 0
  const barColor = ended || urgent ? 'bg-uno-red' : warn ? 'bg-uno-yellow' : 'bg-uno-green'
  const numColor = ended || urgent ? 'text-uno-red' : warn ? 'text-uno-yellow' : 'text-white'
  const pct = Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100))

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <span className={`font-mono text-2xl font-extrabold tabular-nums leading-none ${numColor}`}>
          {p2(mins)}:{p2(secs)}
        </span>
        <div
          role="progressbar"
          aria-label="Time left"
          aria-valuemin={0}
          aria-valuemax={totalSeconds}
          aria-valuenow={secondsLeft}
          className="h-2.5 flex-1 overflow-hidden rounded-full border border-white/25 bg-uno-black"
        >
          <div className={`h-full rounded-full transition-all duration-1000 ease-linear ${barColor}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="uno-stamp">
            {ended ? "00 / TIME'S UP" : urgent ? '!! / FINAL MINUTE' : '⏱ / ROUND CLOCK'}
          </span>
          <p className="mt-1.5 text-xs text-ink-muted">
            {ended ? 'Stop playing and count remaining cards.' : '15-minute limit · 10 seconds per turn'}
          </p>
        </div>

        {/* Crisp Monospace Digit Tiles (inspired by reference boarding-pass clock) */}
        <div className="flex items-center gap-2">
          <div className={`rounded-xl border-2 border-white/25 bg-uno-black text-center ${size === 'projector' ? 'min-w-28 px-4 py-2.5' : 'min-w-20 px-3 py-2'}`}>
            <span className={`block font-mono font-extrabold tabular-nums leading-none ${size === 'projector' ? 'text-5xl xl:text-6xl' : 'text-3xl sm:text-4xl'} ${numColor}`}>
              {p2(mins)}
            </span>
            <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              Minutes
            </span>
          </div>
          <span className={`font-mono font-extrabold ${size === 'projector' ? 'text-4xl' : 'text-2xl'} text-white/40`}>:</span>
          <div className={`rounded-xl border-2 border-white/25 bg-uno-black text-center ${size === 'projector' ? 'min-w-28 px-4 py-2.5' : 'min-w-20 px-3 py-2'}`}>
            <span className={`block font-mono font-extrabold tabular-nums leading-none ${size === 'projector' ? 'text-5xl xl:text-6xl' : 'text-3xl sm:text-4xl'} ${numColor}`}>
              {p2(secs)}
            </span>
            <span className="mt-1 block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              Seconds
            </span>
          </div>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label="Time left"
        aria-valuemin={0}
        aria-valuemax={totalSeconds}
        aria-valuenow={secondsLeft}
        className={`mt-4 overflow-hidden rounded-full border border-white/25 bg-uno-black ${size === 'projector' ? 'h-3.5' : 'h-2.5'}`}
      >
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

import { motion } from 'framer-motion'
import { AlertIcon, ChevronDownIcon } from '../components/Icons'
import { EDITORIAL_EASE, cardSnap, volunteerSnappy } from '../lib/motion'

export function Section({ id, title, hint, collapsible, defaultOpen, danger, action, className = '', children }) {
  const panelClass = danger ? 'uno-panel-red' : 'uno-panel'
  const head = (
    <div className="min-w-0">
      <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
    </div>
  )

  if (collapsible) {
    return (
      <details id={id} open={defaultOpen} className={`group scroll-mt-24 rounded-2xl p-5 ${panelClass} ${className}`}>
        <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-3">
          {head}
          <ChevronDownIcon className="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-4 border-t border-dashed border-white/15 pt-4">{children}</div>
      </details>
    )
  }

  return (
    <section id={id} className={`scroll-mt-24 rounded-2xl p-5 ${panelClass} ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-white/15 pb-3.5">
          {head}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Alert({ children, action, tone = 'warn' }) {
  const styles = tone === 'danger'
    ? 'border-2 border-uno-red bg-uno-red/12 text-white shadow-[3px_3px_0_0_rgba(237,28,36,0.45)]'
    : 'border-2 border-uno-yellow bg-uno-yellow/10 text-white shadow-[3px_3px_0_0_rgba(255,222,0,0.35)]'
  const iconTone = tone === 'danger' ? 'text-uno-red' : 'text-uno-yellow'

  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={volunteerSnappy}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm ${styles}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <AlertIcon className={`mt-0.5 size-4 shrink-0 ${iconTone}`} />
        <p className="font-semibold leading-snug">{children}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </motion.div>
  )
}

/**
 * Animated Stage Timeline Stepper:
 * - Active pill indicator (`layoutId="stepper-active-pill"`)
 * - Hairline progress track growing cleanly via `scaleX` (`transformOrigin: "left"`)
 * - Crisp SVG checkmark `pathLength` draw-ins on completed steps
 */
export function Stepper({ steps, current }) {
  const idx = Math.max(0, steps.findIndex((s) => s.key === current))
  const progress = steps.length > 1 ? idx / (steps.length - 1) : 1

  return (
    <nav aria-label="Session progress" className="relative pb-3.5">
      <ol className="flex items-center gap-2 overflow-x-auto pb-1 sm:gap-2.5">
        {steps.map((s, i) => {
          const done = i < idx
          const active = i === idx
          return (
            <li
              key={s.key}
              aria-current={active ? 'step' : undefined}
              className="relative flex shrink-0 items-center"
            >
              <span
                className={`relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                  active
                    ? 'font-extrabold text-uno-black'
                    : done
                      ? 'font-semibold text-white/85'
                      : 'font-semibold text-ink-subtle'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="stepper-active-pill"
                    transition={cardSnap}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-uno-yellow shadow-[2px_2px_0_0_rgba(255,255,255,0.28)]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {done && (
                    <svg
                      viewBox="0 0 14 14"
                      className="size-3.5 shrink-0 text-uno-green"
                      fill="none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M2.5 7.5L5.6 10.5L11.5 3.5"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
                      />
                    </svg>
                  )}
                  {active && (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-uno-black" />
                  )}
                  <span>{s.label}</span>
                </span>
              </span>
            </li>
          )
        })}
      </ol>

      {/* Hairline Progress Track growing smoothly via scaleX (GPU-composited) */}
      <div aria-hidden="true" className="relative mt-2 h-[2px] w-full overflow-hidden rounded-full bg-white/15">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.max(0.06, progress) }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          style={{ transformOrigin: 'left' }}
          className="h-full w-full bg-uno-yellow"
        />
      </div>
    </nav>
  )
}

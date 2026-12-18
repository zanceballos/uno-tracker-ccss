import { AlertIcon, CheckIcon, ChevronDownIcon } from '../components/Icons'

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
    <div role="status" className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm ${styles}`}>
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <AlertIcon className={`mt-0.5 size-4 shrink-0 ${iconTone}`} />
        <p className="font-semibold leading-snug">{children}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

// Clean Monospace Horizontal Progress Timeline
export function Stepper({ steps, current }) {
  const idx = Math.max(0, steps.findIndex((s) => s.key === current))
  return (
    <nav aria-label="Session progress" className="border-b border-dashed border-white/18 pb-3">
      <ol className="flex items-center gap-4 overflow-x-auto pb-0.5 sm:gap-5">
        {steps.map((s, i) => {
          const done = i < idx
          const active = i === idx
          return (
            <li
              key={s.key}
              aria-current={active ? 'step' : undefined}
              className="relative flex shrink-0 items-center gap-1.5 pb-1"
            >
              {done && <CheckIcon className="size-3.5 text-uno-green" />}
              {active && <span className="size-2 rounded-full bg-uno-yellow" />}
              <span
                className={`font-mono text-[11px] uppercase tracking-[0.08em] ${
                  active
                    ? 'font-extrabold text-uno-yellow'
                    : done
                      ? 'font-semibold text-white/80'
                      : 'font-semibold text-ink-subtle'
                }`}
              >
                {s.label}
              </span>
              {active && (
                <span aria-hidden="true" className="absolute -bottom-[13px] inset-x-0 h-[2px] bg-uno-yellow" />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

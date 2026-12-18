import Button from '../components/Button'
import { CheckIcon, UndoIcon } from '../components/Icons'
import { ready } from '../logic/guard'

export default function NextStep({ info, desc, primary, secondary = [], onBack, backBlocked }) {
  const ok = ready(info)
  const missing = info.checks.filter((c) => !c.ok)

  return (
    <section
      className={`relative overflow-hidden rounded-2xl bg-uno-card p-5 pl-6 sm:p-6 sm:pl-7 ${
        ok ? 'uno-panel-green' : 'uno-panel-yellow'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute bottom-3 left-0 top-3 w-1.5 rounded-r-full ${ok ? 'bg-uno-green' : 'bg-uno-yellow'}`}
      />

      <div className="grid gap-5 md:grid-cols-[1fr_17rem] lg:grid-cols-[1fr_18.5rem] md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="uno-stamp">01 / DO THIS NOW</span>
            <span className={`rounded-md px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider ${
              ok ? 'bg-uno-green text-white' : 'bg-uno-yellow text-uno-black'
            }`}>
              {ok ? 'Ready' : 'Action Needed'}
            </span>
          </div>

          {info.headline && (
            <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
              {info.headline}
            </h2>
          )}
          {desc && ok && <p className="mt-1 text-sm text-white/80">{desc}</p>}

          {info.checks.length > 0 && (
            <ul className="mt-3.5 flex flex-wrap gap-x-5 gap-y-2 border-t border-dashed border-white/15 pt-3.5">
              {info.checks.map((c) => (
                <li key={c.text} className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden="true"
                    className={`inline-grid size-4 shrink-0 place-items-center rounded border ${
                      c.ok
                        ? 'border-uno-green bg-uno-green text-white'
                        : 'border-uno-yellow bg-uno-black'
                    }`}
                  >
                    {c.ok && <CheckIcon className="size-3" />}
                  </span>
                  <span className={c.ok ? 'text-ink-muted' : 'font-bold text-white'}>
                    {c.text}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!ok && (
            <p className="mt-3 font-mono text-xs font-bold text-uno-yellow">
              {info.block ?? `Complete first: ${missing[0]?.text.toLowerCase()}.`}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          {primary && (
            <Button variant="yellow" size="lg" className="w-full" disabled={!ok || primary.disabled} onClick={primary.onClick}>
              {primary.label} →
            </Button>
          )}

          {secondary.map((b) => (
            <Button
              key={b.label}
              variant="secondary"
              size="md"
              className="w-full"
              disabled={!b.always && (!ok || b.disabled)}
              onClick={b.onClick}
            >
              {b.label}
            </Button>
          ))}

          {onBack && (
            <Button variant="ghost" size="sm" className="w-full" disabled={backBlocked} onClick={onBack}>
              <UndoIcon className="size-3.5" />
              {backBlocked ? 'Undo scores first to go back' : 'Go back one step'}
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

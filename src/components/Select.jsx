import { useEffect, useRef, useState } from 'react'
import { CheckIcon, ChevronDownIcon } from './Icons'

export default function Select({
  value,
  onChange,
  options,
  label,
  placeholder = 'Select…',
  align = 'left',
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (e.type === 'keydown') {
        if (e.key === 'Escape') setOpen(false)
      } else if (!ref.current?.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const current = options.find((o) => o.value === value)

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => !disabled && setOpen((v) => !v)}
        className="flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/25 bg-uno-elevated px-3 text-left text-sm font-semibold text-white transition hover:border-white/60 focus-visible:border-uno-yellow focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45"
      >
        <span className={`truncate ${current ? 'text-white' : 'text-ink-muted'}`}>
          {current?.label ?? placeholder}
        </span>
        <ChevronDownIcon className={`size-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className={`absolute z-50 mt-1.5 max-h-64 min-w-full w-max max-w-[min(22rem,90vw)] overflow-y-auto rounded-xl border-2 border-white bg-uno-black p-1 shadow-[4px_4px_0_0_#FFDE00] ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((o) => {
            const active = o.value === value
            return (
              <li key={String(o.value)} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => { onChange(o.value); setOpen(false) }}
                  className={`flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm font-semibold transition ${
                    active ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center text-uno-yellow">
                    {active && <CheckIcon className="size-3.5" />}
                  </span>
                  <span className="truncate">{o.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

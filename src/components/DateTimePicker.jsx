import { useMemo, useState } from 'react'
import { defaultSessionDateTime, toLocalInputValue } from '../fmtDate'
import { CalendarIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from './Icons'

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTES = [0, 15, 30, 45]

const pad2 = (n) => String(n).padStart(2, '0')

function parseLocal(val) {
  if (!val) return null
  const m = String(val).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/)
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]))
}

function formatDisplay(d) {
  if (!d) return ''
  const day = d.toLocaleDateString('en-SG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  const h24 = d.getHours()
  const ampm = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 || 12
  return `${day} · ${h12}:${pad2(d.getMinutes())} ${ampm}`
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function nextWeekday(targetDay) {
  const d = new Date()
  const diff = (targetDay - d.getDay() + 7) % 7 || 7
  d.setDate(d.getDate() + diff)
  return d
}

export default function DateTimePicker({ value, onChange, label = 'Date & Time', placeholder = 'Select date & time…' }) {
  const selected = useMemo(() => parseLocal(value), [value])
  const fallback = useMemo(() => selected ?? parseLocal(defaultSessionDateTime()), [selected])
  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(() => fallback.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => fallback.getMonth())

  const today = useMemo(() => new Date(), [])
  const current = selected ?? fallback
  const h24 = current.getHours()
  const isPM = h24 >= 12
  const hour12 = h24 % 12 || 12
  const minute = current.getMinutes()

  const toggleOpen = () => {
    if (!open) {
      setViewYear(current.getFullYear())
      setViewMonth(current.getMonth())
    }
    setOpen((v) => !v)
  }

  const commit = (nextDate) => {
    onChange(toLocalInputValue(nextDate))
  }

  const pickDay = (d) => {
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), current.getHours(), current.getMinutes())
    commit(next)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const setHour = (h12) => {
    const nextH24 = isPM ? (h12 === 12 ? 12 : h12 + 12) : (h12 === 12 ? 0 : h12)
    commit(new Date(current.getFullYear(), current.getMonth(), current.getDate(), nextH24, minute))
  }

  const setMin = (m) => {
    commit(new Date(current.getFullYear(), current.getMonth(), current.getDate(), h24, m))
  }

  const nudgeMin = (delta) => {
    const next = new Date(current.getTime() + delta * 60_000)
    commit(next)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const setPeriod = (pm) => {
    if (pm === isPM) return
    const nextH24 = (h24 + 12) % 24
    commit(new Date(current.getFullYear(), current.getMonth(), current.getDate(), nextH24, minute))
  }

  const shiftMonth = (delta) => {
    const d = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  // Build 42-day Monday-start calendar grid
  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1)
    const startOffset = (first.getDay() + 6) % 7 // Mon=0 .. Sun=6
    const start = new Date(viewYear, viewMonth, 1 - startOffset)
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return { date: d, inMonth: d.getMonth() === viewMonth }
    })
  }, [viewYear, viewMonth])

  const presets = [
    { label: 'Today', date: today },
    { label: 'Tomorrow', date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1) },
    { label: 'Next Fri', date: nextWeekday(5) },
    { label: 'Next Sat', date: nextWeekday(6) },
  ]

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={toggleOpen}
        className={`flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-uno-black px-3 text-left text-sm font-semibold transition focus:outline-none ${
          open
            ? 'border-uno-yellow text-white'
            : 'border-white/25 text-white hover:border-white/55 focus-visible:border-uno-yellow'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <CalendarIcon className="size-4 shrink-0 text-uno-yellow" />
          <span className={`truncate font-mono text-xs font-bold sm:text-sm ${selected ? 'text-white' : 'text-ink-subtle'}`}>
            {selected ? formatDisplay(selected) : placeholder}
          </span>
        </span>
        <ChevronDownIcon className={`size-4 shrink-0 text-ink-muted transition-transform ${open ? 'rotate-180 text-uno-yellow' : ''}`} />
      </button>

      {open && (
        <div className="mt-2 rounded-2xl border-2 border-white bg-uno-elevated p-3.5 shadow-[4px_4px_0_0_#FFDE00]">
          {/* Quick Date Presets */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active = selected && isSameDay(selected, p.date)
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => pickDay(p.date)}
                  className={`h-7 cursor-pointer rounded-full border px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] transition ${
                    active
                      ? 'border-uno-yellow bg-uno-yellow text-uno-black'
                      : 'border-white/20 bg-uno-black text-ink-muted hover:border-white hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>

          {/* Month Header */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-uno-black text-white transition hover:border-white"
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            <span className="font-display text-sm font-extrabold tracking-tight text-white">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-uno-black text-white transition hover:border-white"
            >
              <ChevronRightIcon className="size-4" />
            </button>
          </div>

          {/* Weekday Labels */}
          <div className="mb-1 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="font-mono text-[10px] font-bold uppercase text-ink-muted">
                {w}
              </span>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map(({ date, inMonth }) => {
              const isSel = selected && isSameDay(selected, date)
              const isToday = isSameDay(today, date)
              return (
                <button
                  key={date.toISOString()}
                  type="button"
                  onClick={() => pickDay(date)}
                  className={`h-8 cursor-pointer rounded-lg font-mono text-xs font-bold tabular-nums transition ${
                    isSel
                      ? 'bg-uno-yellow text-uno-black font-extrabold shadow-[2px_2px_0_0_#FFFFFF]'
                      : isToday
                        ? 'border border-white/45 bg-uno-black text-white hover:border-uno-yellow'
                        : inMonth
                          ? 'text-white/90 hover:bg-white/12'
                          : 'text-ink-subtle/50 hover:bg-white/8 hover:text-ink-muted'
                  }`}
                >
                  {date.getDate()}
                </button>
              )
            })}
          </div>

          {/* Time Selector */}
          <div className="mt-3.5 border-t border-dashed border-white/18 pt-3.5">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                TIME · <b className="text-white">{hour12}:{pad2(minute)} {isPM ? 'PM' : 'AM'}</b>
              </span>

              {/* AM / PM Segmented Pill */}
              <div className="inline-flex rounded-full border border-white/20 bg-uno-black p-0.5">
                {['AM', 'PM'].map((p) => {
                  const active = (p === 'PM') === isPM
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p === 'PM')}
                      className={`h-6 cursor-pointer rounded-full px-2.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.08em] transition ${
                        active ? 'bg-uno-yellow text-uno-black' : 'text-ink-muted hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Hours 6×2 Grid */}
            <div className="grid grid-cols-6 gap-1">
              {HOURS.map((h) => {
                const active = hour12 === h
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHour(h)}
                    className={`h-8 cursor-pointer rounded-lg border font-mono text-xs font-bold tabular-nums transition ${
                      active
                        ? 'border-uno-yellow bg-uno-yellow text-uno-black font-extrabold'
                        : 'border-white/15 bg-uno-black text-white/85 hover:border-white/45'
                    }`}
                  >
                    {h}
                  </button>
                )
              })}
            </div>

            {/* Minutes Quick Row + 5-min Fine Stepper */}
            <div className="mt-2 flex items-center gap-1.5">
              <div className="grid flex-1 grid-cols-4 gap-1">
                {MINUTES.map((m) => {
                  const active = minute === m
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMin(m)}
                      className={`h-8 cursor-pointer rounded-lg border font-mono text-xs font-bold tabular-nums transition ${
                        active
                          ? 'border-white bg-white text-uno-black font-extrabold'
                          : 'border-white/15 bg-uno-black text-ink-muted hover:border-white/45 hover:text-white'
                      }`}
                    >
                      :{pad2(m)}
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                aria-label="Subtract 5 minutes"
                onClick={() => nudgeMin(-5)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-uno-black font-mono text-xs font-bold text-ink-muted hover:border-white hover:text-white"
              >
                -5
              </button>
              <button
                type="button"
                aria-label="Add 5 minutes"
                onClick={() => nudgeMin(5)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-uno-black font-mono text-xs font-bold text-ink-muted hover:border-white hover:text-white"
              >
                +5
              </button>
            </div>
          </div>

          {/* Done Bar */}
          <div className="mt-3.5 flex justify-end border-t border-dashed border-white/18 pt-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex h-8 cursor-pointer items-center rounded-full border-2 border-white bg-uno-yellow px-4 font-mono text-[11px] font-extrabold uppercase tracking-[0.1em] text-uno-black shadow-[2px_2px_0_0_rgba(255,255,255,0.28)] transition hover:-translate-x-[1px] hover:-translate-y-[1px]"
            >
              Done ✓
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

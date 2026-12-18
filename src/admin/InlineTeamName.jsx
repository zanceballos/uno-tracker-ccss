import { useEffect, useRef, useState } from 'react'
import { CheckIcon, PencilIcon, XIcon } from '../components/Icons'
import { resolveTeamColor } from '../components/teamColors'
import { TEAM_NAME_MAX_LENGTH, defaultTeamName, validateTeamName } from '../logic/teamName'
import { renameTeam } from './actions'

/**
 * Clean inline team name editor placed right beside the team's permanently locked UNO color badge.
 * Supports Enter to save, Escape to cancel, live 1–24 char validation, empty-to-default fallback,
 * duplicate prevention, and inline saved/error feedback.
 */
export default function InlineTeamName({
  sid,
  team,
  teams = [],
  toast = null,
  compact = false,
}) {
  const c = resolveTeamColor(team)
  const fallbackName = defaultTeamName(team)
  const currentName = team.name || fallbackName

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(currentName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [savedNotice, setSavedNotice] = useState('')
  const inputRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
  }, [])

  const flashSaved = (label = 'Saved') => {
    setSavedNotice(label)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setSavedNotice(''), 2200)
  }

  const startEdit = () => {
    setDraft(currentName)
    setError('')
    setSavedNotice('')
    setEditing(true)
    window.requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
  }

  const cancelEdit = () => {
    if (busy) return
    setEditing(false)
    setError('')
    setDraft(currentName)
  }

  const commit = async () => {
    if (busy) return
    const check = validateTeamName(draft, team, teams)
    if (!check.ok) {
      setError(check.error)
      inputRef.current?.focus()
      return
    }

    if (check.name === currentName) {
      setEditing(false)
      setError('')
      return
    }

    setBusy(true)
    setError('')
    try {
      const res = await renameTeam(sid, team.id, draft)
      setEditing(false)
      setDraft(res.name)
      flashSaved(res.fellBackToDefault ? 'Reset' : 'Saved')
      if (toast) {
        toast(
          res.fellBackToDefault
            ? `Reset to default name "${res.name}" (${c.name} color locked)`
            : `Renamed to "${res.name}" (${c.name} color locked)`,
        )
      }
    } catch (ex) {
      setError(ex?.message || 'Could not rename team. Try again.')
      inputRef.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  const lockedColorTitle = `Locked UNO color: ${c.name} (cannot change)`

  if (!editing) {
    return (
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span
          title={lockedColorTitle}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-uno-elevated py-0.5 pl-1 pr-2.5 ${compact ? 'text-[10px]' : 'text-[11px]'}`}
        >
          <span
            aria-hidden="true"
            className={`inline-grid size-5 shrink-0 place-items-center rounded-full font-display text-[11px] font-extrabold ${c.bg} ${c.text}`}
          >
            {c.letter}
          </span>
          <span className="font-mono font-bold uppercase tracking-[0.08em] text-ink-muted">
            {c.name}
          </span>
        </span>

        <button
          type="button"
          onClick={startEdit}
          aria-label={`Rename ${currentName}`}
          title="Click to set a custom team name"
          className="group inline-flex min-h-8 min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2 py-1 text-left transition hover:border-white/25 hover:bg-white/8 focus:border-uno-yellow focus:outline-none"
        >
          <span className={`truncate font-display font-bold text-white ${compact ? 'text-sm' : 'text-base'}`}>
            {currentName}
          </span>
          <PencilIcon className="size-3.5 shrink-0 text-ink-subtle transition group-hover:text-uno-yellow" />
        </button>

        {savedNotice && (
          <span
            role="status"
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-uno-green/45 bg-uno-green/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-uno-green"
          >
            <CheckIcon className="size-3" />
            {savedNotice}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          title={lockedColorTitle}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/25 bg-uno-elevated py-0.5 pl-1 pr-2"
        >
          <span
            aria-hidden="true"
            className={`inline-grid size-5 shrink-0 place-items-center rounded-full font-display text-[11px] font-extrabold ${c.bg} ${c.text}`}
          >
            {c.letter}
          </span>
          <span className="hidden font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted sm:inline">
            {c.name}
          </span>
        </span>

        <div className="relative flex min-w-0 flex-1 items-center">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            maxLength={TEAM_NAME_MAX_LENGTH}
            disabled={busy}
            aria-label={`Custom team name for ${c.name} team`}
            aria-invalid={Boolean(error)}
            placeholder={fallbackName}
            onChange={(e) => {
              setDraft(e.target.value)
              if (error) setError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commit()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                cancelEdit()
              }
            }}
            className={`h-8 w-full min-w-0 rounded-lg border bg-[#FAF8F4] px-2.5 pr-11 text-sm font-bold text-[#18181B] placeholder:text-[#71717A] focus:outline-none disabled:opacity-60 ${
              error
                ? 'border-uno-red ring-1 ring-uno-red'
                : 'border-[#18181B] ring-1 ring-white/40 focus:border-uno-yellow focus:ring-uno-yellow'
            }`}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 font-mono text-[10px] font-bold tabular-nums text-[#52525B]"
          >
            {draft.length}/{TEAM_NAME_MAX_LENGTH}
          </span>
        </div>

        <button
          type="button"
          onClick={commit}
          disabled={busy}
          aria-label="Save team name"
          title="Save (Enter)"
          className="inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-uno-green bg-uno-green text-white transition hover:brightness-110 disabled:opacity-50"
        >
          <CheckIcon className="size-3.5" />
        </button>

        <button
          type="button"
          onClick={cancelEdit}
          disabled={busy}
          aria-label="Cancel team rename"
          title="Cancel (Esc)"
          className="inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-white/25 bg-uno-elevated text-ink-muted transition hover:border-white hover:text-white disabled:opacity-50"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>

      {error ? (
        <p role="alert" className="font-mono text-[11px] font-bold text-[#FF8A8E]">
          {error}
        </p>
      ) : (
        <p className="font-mono text-[10px] text-ink-subtle">
          Enter saves · Esc cancels · Clear to reset to &ldquo;{fallbackName}&rdquo; · {c.name} color stays locked
        </p>
      )}
    </div>
  )
}

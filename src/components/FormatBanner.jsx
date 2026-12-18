import { useState } from 'react'
import { motion } from 'framer-motion'
import { cardDeal } from '../lib/motion'
import { InfoIcon, SparkleIcon } from './Icons'
import Modal from './Modal'
import NameList from './NameList'
import TeamBadge from './TeamBadge'
import { resolveTeamColor } from './teamColors'

const TONE_CLASSES = {
  green: 'border-uno-green/60 bg-uno-green/15 text-uno-green',
  yellow: 'border-uno-yellow/60 bg-uno-yellow/15 text-uno-yellow',
  blue: 'border-uno-blue/60 bg-uno-blue/18 text-[#7CC4FF]',
}

const FORMAT_GUIDES = {
  'round-robin-bye': {
    id: 'round-robin-bye',
    tab: 'Cheering Squad',
    title: '1v1 + Cheering Squad',
    tone: 'yellow',
    when: '3 teams · under 4 players/team',
    summary: '2 teams play 1v1 while the 3rd team cheers (not eliminated!). Every team plays 2 games before the 3-team Grand Final.',
    rows: [
      ['Round 1', 'A vs B', 'C cheers'],
      ['Round 2', 'B vs C', 'A cheers'],
      ['Round 3', 'C vs A', 'B cheers'],
    ],
    tip: 'Uses 3 rounds automatically so every team gets equal games.',
  },
  'split-squad': {
    id: 'split-squad',
    tab: 'Split-Squad',
    title: 'Split-Squad Rotation',
    tone: 'green',
    when: '3 teams · 4+ players/team',
    summary: 'Each team splits into two pairs of 2 so 3 tables run at once. Everyone plays every round with zero sitting out.',
    rows: [
      ['Table 1', 'A (2) vs B (2)', 'Pair 1'],
      ['Table 2', 'B (2) vs C (2)', 'Pair 2'],
      ['Table 3', 'C (2) vs A (2)', 'Pair 2'],
    ],
    tip: 'Pairs rotate each round so nobody plays the same opposing pair twice.',
  },
  'three-way': {
    id: 'three-way',
    tab: '3-Way Table',
    title: 'Classic 3-Way Table',
    tone: 'blue',
    when: '3 teams · optional override',
    summary: 'All 3 teams share 1 table every round. Best if you only have 1 physical table or want a shorter 2-round session.',
    rows: [
      ['Round 1–2', 'A vs B vs C', '1 table'],
      ['Final', 'A vs B vs C', 'Title game'],
    ],
    tip: 'Seats rotate each round so kids sit beside fresh opponents.',
  },
  standard: {
    id: 'standard',
    tab: '4+ Teams',
    title: 'Anti-Repeat Rotation',
    tone: 'blue',
    when: '2 teams or 4+ teams',
    summary: 'Spreads teams across up to 3 tables and prioritizes opponents you haven’t played yet.',
    rows: [
      ['League', '2–3 teams/table', 'Fresh rivals'],
      ['Final', 'Top 3 teams', 'Title game'],
    ],
    tip: 'With 10+ teams, any resting team plays first next round.',
  },
}

const GUIDE_ORDER = ['round-robin-bye', 'split-squad', 'three-way', 'standard']

function FormatGuideContent({ activeId, onPick }) {
  const cur = FORMAT_GUIDES[activeId] ?? FORMAT_GUIDES['round-robin-bye']

  return (
    <div className="flex flex-col gap-3.5">
      <div role="tablist" aria-label="Matchmaking formats" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {GUIDE_ORDER.map((id) => {
          const item = FORMAT_GUIDES[id]
          const selected = cur.id === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onPick(id)}
              className={`min-h-8 cursor-pointer rounded-full border px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] transition ${
                selected
                  ? 'border-white bg-white text-uno-black'
                  : 'border-white/20 bg-uno-black text-ink-muted hover:border-white/55 hover:text-white'
              }`}
            >
              {item.tab}
            </button>
          )
        })}
      </div>

      <div className="space-y-3 rounded-2xl border border-white/18 bg-uno-black p-4">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-uno-yellow">
            {cur.when}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-white">
            {cur.summary}
          </p>
        </div>

        <ul className="divide-y divide-white/10 overflow-hidden rounded-xl border border-white/12 bg-uno-card">
          {cur.rows.map(([left, mid, right]) => (
            <li key={left} className="grid grid-cols-[5.25rem_1fr_auto] items-center gap-2 px-3 py-2 text-xs">
              <span className="font-mono font-bold text-uno-yellow">{left}</span>
              <span className="font-bold text-white">{mid}</span>
              <span className="font-mono text-[10px] text-ink-muted">{right}</span>
            </li>
          ))}
        </ul>

        <p className="text-xs text-ink-muted">{cur.tip}</p>
      </div>
    </div>
  )
}

/**
 * Tactile volunteer info button ("i") that opens a concise guide to matchmaking formats.
 */
export function FormatInfoButton({
  initialFormat = 'round-robin-bye',
  label = 'How formats work',
  compact = false,
  inline = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState(
    FORMAT_GUIDES[initialFormat] ? initialFormat : 'round-robin-bye',
  )

  const openGuide = () => {
    setActiveId(FORMAT_GUIDES[initialFormat] ? initialFormat : 'round-robin-bye')
    setOpen((v) => !v)
  }

  return (
    <>
      <button
        type="button"
        onClick={openGuide}
        aria-label={label}
        aria-expanded={inline ? open : undefined}
        title={label}
        className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-full border border-white/30 bg-uno-elevated font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted transition hover:border-uno-yellow hover:text-uno-yellow focus-visible:border-uno-yellow focus-visible:outline-none ${
          compact ? 'size-6' : 'h-6 px-2.5'
        } ${className}`}
      >
        <InfoIcon className="size-3.5 shrink-0" />
        {!compact && <span>{label}</span>}
      </button>

      {open && inline && (
        <div className="mt-2 w-full rounded-2xl border border-white/25 bg-uno-card p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-[0.12em] text-uno-yellow">
              Format Guide
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer font-mono text-[10px] font-bold uppercase tracking-wider text-ink-muted hover:text-white"
            >
              Hide
            </button>
          </div>
          <FormatGuideContent activeId={activeId} onPick={setActiveId} />
        </div>
      )}

      {open && !inline && (
        <Modal title="How Matchmaking Works" maxWidth="max-w-md" onClose={() => setOpen(false)}>
          <FormatGuideContent activeId={activeId} onPick={setActiveId} />
        </Modal>
      )}
    </>
  )
}

/**
 * Clean, flat Black UNO editorial badge indicating the active league matchmaking format.
 * Clickable outside Projector mode so volunteers can tap it for a quick visual guide.
 */
export function FormatBadge({
  format,
  label,
  tone = null,
  size = 'sm',
  interactive = null,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [activeId, setActiveId] = useState(FORMAT_GUIDES[format] ? format : 'round-robin-bye')

  if (!label) return null
  const resolvedTone =
    tone ??
    (format === 'split-squad' ? 'green' : format === 'round-robin-bye' ? 'yellow' : 'blue')
  const palette = TONE_CLASSES[resolvedTone] ?? TONE_CLASSES.blue
  const isInteractive = interactive ?? size !== 'projector'

  if (!isInteractive) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-bold uppercase tracking-[0.09em] ${palette} ${
          size === 'projector' ? 'px-3.5 py-1 text-xs' : 'px-2.5 py-0.5 text-[10px]'
        } ${className}`}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        <span>{label}</span>
      </span>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActiveId(FORMAT_GUIDES[format] ? format : 'round-robin-bye')
          setOpen(true)
        }}
        title={`Tap to learn how "${label}" works`}
        aria-label={`Explain ${label}`}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.09em] transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uno-yellow ${palette} ${className}`}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        <span>{label}</span>
        <InfoIcon className="size-3 shrink-0 opacity-85" />
      </button>

      {open && (
        <Modal title="How Matchmaking Works" maxWidth="max-w-md" onClose={() => setOpen(false)}>
          <FormatGuideContent activeId={activeId} onPick={setActiveId} />
        </Modal>
      )}
    </>
  )
}

/**
 * Small reusable contextual info modal trigger for volunteer explanations.
 */
export function InfoModalButton({ title, ariaLabel, children, className = '' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        aria-label={ariaLabel || title}
        title={ariaLabel || title}
        className={`inline-flex size-5 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-uno-elevated text-ink-muted transition hover:border-uno-yellow hover:text-uno-yellow ${className}`}
      >
        <InfoIcon className="size-3" />
      </button>
      {open && (
        <Modal title={title} maxWidth="max-w-sm" onClose={() => setOpen(false)}>
          <div className="space-y-2.5 text-sm leading-relaxed text-white/90">{children}</div>
        </Modal>
      )}
    </>
  )
}

/**
 * Positive, fun Black UNO card displaying the resting team(s) as the Cheering Squad
 * so players and spectators immediately know they are not eliminated.
 */
export function CheeringSquadCard({
  teams = [],
  myTeamId = null,
  projector = false,
  className = '',
}) {
  if (!Array.isArray(teams) || teams.length === 0) return null
  const isMyTeamResting = Boolean(myTeamId && teams.some((t) => t.id === myTeamId))

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={cardDeal}
      aria-label="Cheering Squad"
      className={`relative overflow-hidden rounded-2xl bg-uno-card ${
        isMyTeamResting ? 'uno-panel-yellow' : 'uno-panel'
      } ${className}`}
    >
      <div aria-hidden="true" className="uno-strip-yellow h-2 w-full border-b border-white/15" />
      <div className={projector ? 'p-5 sm:p-6' : 'p-4 sm:p-5'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-md border border-uno-yellow/55 bg-uno-yellow/15 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.12em] text-uno-yellow">
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.4, 1], opacity: [0.55, 1, 0.55] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="size-2 rounded-full bg-uno-yellow"
              />
              <SparkleIcon className="size-3.5" />
              Cheering Squad
            </span>
            {!projector && (
              <FormatInfoButton initialFormat="round-robin-bye" label="What is Cheering Squad?" compact />
            )}
          </div>
          <span className={`font-mono font-bold uppercase tracking-[0.08em] text-ink-muted ${projector ? 'text-xs' : 'text-[10px]'}`}>
            Back on table next round · Not eliminated
          </span>
        </div>

        <div className="mt-3.5 flex flex-col gap-2.5">
          {teams.map((tm) => {
            const c = resolveTeamColor(tm)
            const mine = tm.id === myTeamId
            return (
              <div
                key={tm.id}
                className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/18 bg-uno-black px-4 py-3 pl-5"
              >
                <span aria-hidden="true" className={`absolute bottom-1.5 left-0 top-1.5 w-1.5 rounded-r-full ${c.bar}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <TeamBadge
                      color={tm.color}
                      colorIndex={tm.colorIndex}
                      name={tm.name}
                      size={projector ? 'projector' : 'md'}
                      pill
                    />
                    {mine && (
                      <span className="rounded-md bg-uno-yellow px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-uno-black">
                        ★ Your Team
                      </span>
                    )}
                  </div>
                  <NameList
                    team={tm}
                    inline
                    className={`mt-1.5 text-ink-muted ${projector ? 'text-lg' : 'text-xs'}`}
                  />
                </div>
                <p className={`max-w-xs font-medium text-white/85 ${projector ? 'text-base' : 'text-xs sm:text-sm'}`}>
                  {mine
                    ? 'Take a breather and cheer on the tables — you rotate right back in next round!'
                    : 'Cheering from the sidelines this round — rotating back in next round.'}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </motion.section>
  )
}

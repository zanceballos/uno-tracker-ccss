import { AnimatePresence, motion } from 'framer-motion'
import { EDITORIAL_EASE, cardDeal, editorialWipe } from '../../lib/motion'
import { ChevronLeftIcon, ChevronRightIcon, CrownIcon, SparkleIcon, UsersIcon, XIcon } from '../Icons'
import { RollingNumber } from '../motion/TactilePrimitives'
import { getEditorialPalette } from './textures'

/**
 * Right-side Framer Motion detail drawer for the 3D Hall of Fame:
 *   - Sharp slide-in drawer (`x: "100%" -> 0`, `editorialWipe`)
 *   - Paired with `AnimatePresence mode="wait"` content choreography inside so gliding from
 *     Champion #1 -> #2 smoothly swaps the title, staggered roster tickets, and rolling stats.
 */
export default function HallOfFameModal({
  exhibit,
  index,
  total,
  onClose,
  onPrev,
  onNext,
}) {
  const palette = exhibit ? getEditorialPalette(exhibit.color) : null

  return (
    <AnimatePresence>
      {exhibit && (
        <motion.aside
          key="hall-of-fame-modal"
          role="dialog"
          aria-modal="false"
          aria-label={`${exhibit.teamName} — ${exhibit.sessionName} champion details`}
          initial={{ x: '104%' }}
          animate={{ x: 0 }}
          exit={{ x: '104%' }}
          transition={editorialWipe}
          className="pointer-events-auto absolute bottom-20 right-3 top-3 z-30 flex w-[calc(100%-1.5rem)] max-w-[400px] flex-col overflow-hidden rounded-2xl border-2 border-white/85 bg-uno-card text-white shadow-[6px_6px_0_0_rgba(255,255,255,0.16)] sm:bottom-20 sm:right-5 sm:top-5"
        >
          {/* Vibrant UNO team color top accent bar */}
          <motion.div
            aria-hidden="true"
            animate={{ backgroundColor: palette.primary }}
            transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
            className="h-2 w-full shrink-0 border-b border-white/20"
          />

          {/* Top Bar: Session stamp + Team Color Badge + Close */}
          <div className="flex items-center justify-between gap-2 border-b border-dashed border-white/18 px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-white/25 bg-uno-black px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                {exhibit.sessionBadge}
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white"
                style={{ backgroundColor: palette.soft }}
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full border border-white/40"
                  style={{ backgroundColor: palette.primary }}
                />
                {exhibit.color?.name ?? 'Team'} Team
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close exhibit details"
              className="inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-white/25 bg-uno-elevated text-white/80 transition hover:border-white hover:bg-white hover:text-uno-black"
            >
              <XIcon className="size-4" />
            </button>
          </div>

          {/* Scrollable Body with AnimatePresence mode="wait" exhibit transitions */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={exhibit.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
              >
                {/* Session Name & Date */}
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                  <span className="truncate">{exhibit.sessionName}</span>
                  <span className="shrink-0 tabular-nums">{exhibit.dateLabel}</span>
                </div>

                {/* Champion Team Title (masked editorial entrance) */}
                <div className="mt-2.5 flex items-center gap-3">
                  <span
                    className="inline-grid size-10 shrink-0 place-items-center rounded-xl border-2 border-white shadow-[2px_2px_0_0_rgba(255,255,255,0.2)]"
                    style={{ backgroundColor: palette.primary, color: palette.inkOnPrimary }}
                  >
                    <CrownIcon className="size-5" />
                  </span>
                  <div className="min-w-0 overflow-hidden">
                    <motion.h3
                      initial={{ y: '100%' }}
                      animate={{ y: '0%' }}
                      transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
                      className="min-w-0 break-words font-display text-3xl font-bold leading-tight tracking-tight text-white"
                    >
                      {exhibit.teamName}
                    </motion.h3>
                  </div>
                </div>

                {/* Tournament Stats Grid with Rolling Odometer Numbers */}
                <div className="mt-5">
                  <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    Tournament Stats
                  </p>
                  <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-white/20 bg-uno-black">
                    <div className="border-b border-r border-dashed border-white/15 px-3.5 py-2.5">
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        Rounds Played
                      </dt>
                      <dd className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums text-white">
                        <RollingNumber value={exhibit.roundsPlayed} />
                      </dd>
                    </div>
                    <div className="border-b border-dashed border-white/15 px-3.5 py-2.5">
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        1st-Place Finishes
                      </dt>
                      <dd className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums text-white">
                        <RollingNumber value={exhibit.firstPlaceFinishes} />
                      </dd>
                    </div>
                    <div className="border-r border-dashed border-white/15 px-3.5 py-2.5">
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        Grand Final Pts
                      </dt>
                      <dd className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums text-uno-yellow">
                        {exhibit.grandFinalPoints != null
                          ? <RollingNumber value={exhibit.grandFinalPoints} prefix="+" />
                          : '—'}
                      </dd>
                    </div>
                    <div className="bg-uno-elevated/80 px-3.5 py-2.5">
                      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        Total Points
                      </dt>
                      <dd
                        className="mt-0.5 font-mono text-2xl font-extrabold tabular-nums"
                        style={{ color: palette.primary }}
                      >
                        <RollingNumber value={exhibit.totalPoints} />
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Staggered Player Roster Tickets */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                      <UsersIcon className="size-3.5" />
                      Player Roster
                    </p>
                    <span className="font-mono text-[10px] font-semibold tabular-nums text-ink-subtle">
                      {exhibit.members.length} {exhibit.members.length === 1 ? 'player' : 'players'}
                    </span>
                  </div>

                  {exhibit.members.length > 0 ? (
                    <motion.ul
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: { transition: { staggerChildren: 0.045 } },
                      }}
                      className="grid grid-cols-2 gap-1.5"
                    >
                      {exhibit.members.map((member, idx) => (
                        <motion.li
                          key={`${exhibit.id}-${member}-${idx}`}
                          variants={{
                            hidden: { opacity: 0, y: 8 },
                            visible: { opacity: 1, y: 0, transition: cardDeal },
                          }}
                          className="flex items-center gap-2 rounded-xl border border-white/18 bg-uno-black px-2.5 py-2 text-xs font-bold text-white"
                        >
                          <span className="font-mono text-[10px] font-bold tabular-nums text-uno-yellow">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate">{member}</span>
                        </motion.li>
                      ))}
                    </motion.ul>
                  ) : (
                    <p className="rounded-xl border border-dashed border-white/20 bg-uno-black px-3 py-2 text-xs text-ink-muted">
                      Player names were not archived for this session.
                    </p>
                  )}
                </div>

                {/* Fair Play / Highlights */}
                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    <SparkleIcon className="size-3.5 text-uno-yellow" />
                    Fair Play &amp; Highlights
                  </p>
                  <ul className="space-y-1.5 rounded-xl border border-white/15 bg-uno-black p-3">
                    {exhibit.highlights.map((note) => (
                      <li key={`${exhibit.id}-${note}`} className="flex items-start gap-2 text-xs leading-relaxed text-white/85">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 size-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: palette.primary }}
                        />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Modal Footer: Step between exhibits cleanly while inspecting */}
          {total > 1 && (
            <div className="flex items-center justify-between gap-2 border-t border-dashed border-white/18 bg-uno-black/90 px-4 py-2.5">
              <button
                type="button"
                onClick={onPrev}
                disabled={index <= 0}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white transition hover:border-white hover:bg-white hover:text-uno-black disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeftIcon className="size-3.5" />
                Prev
              </button>
              <span className="font-mono text-[11px] font-bold tabular-nums text-ink-muted">
                EXHIBIT {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={onNext}
                disabled={index >= total - 1}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white transition hover:border-white hover:bg-white hover:text-uno-black disabled:cursor-not-allowed disabled:opacity-35"
              >
                Next
                <ChevronRightIcon className="size-3.5" />
              </button>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

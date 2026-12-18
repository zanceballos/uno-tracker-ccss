import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EDITORIAL_EASE, cardSnap, editorialWipe } from '../lib/motion'
import Button from './Button'
import FullRules from './FullRules'
import { BookIcon, ChevronDownIcon, XIcon } from './Icons'

const SECTIONS = [
  { color: 'bg-uno-red', title: 'The goal', items: ['Win points in every round.', 'The best teams play the final.', 'Nobody is knocked out early!'] },
  { color: 'bg-uno-blue', title: 'Each round', items: ['Sit at your table. Check your phone or projector for the number.', 'Everyone gets 7 cards. Standard UNO rules apply.', 'The round ends immediately when someone clears all cards, or at 15 minutes.'] },
  { color: 'bg-uno-yellow', title: 'Turn rules', items: ['Each turn lasts 10 seconds. Too slow = draw 1 card and skip turn.', 'Wrong card placed out of turn = draw 1 penalty card, then play continues.'] },
  { color: 'bg-uno-green', title: 'Points', items: ['Team that goes out first: 3 points', 'Fewest cards left (among the others): 2 points', 'Everyone else: 1 point', 'Time ran out and nobody went out? Fewest cards gets 2 points, others get 1.'] },
  { color: 'bg-uno-purple', title: 'The final', items: ['The top 3 teams play one last Grand Final game.', 'Tied on points? Fewest cards left in the last round breaks it, or a quick play-off decides.', 'The Grand Final winner takes the title!'] },
  { color: 'bg-uno-orange', title: '3-team formats (Split-Squad & Cheering Squad)', items: ['1v1 + Cheering Squad (< 4 players/team): 2 teams play 1v1 each round (R1: A vs B, R2: B vs C, R3: C vs A) while the 3rd team cheers — not eliminated!', 'Split-Squad (4+ players/team): Each team splits into two pairs of 2 so 3 tables run at once (A vs B, B vs C, C vs A) and everyone plays every round!'] },
  { color: 'bg-uno-teal', title: 'Team changes & fair play', items: ['Walk-ins join the smallest team (max 4).', 'Ask your table facilitator if unsure; the floater makes the final call.'] },
]

export default function RulesButton({ variant = 'inline', className = '' }) {
  const [open, setOpen] = useState(false)
  const [sec, setSec] = useState(0)
  const [full, setFull] = useState(false)

  useEffect(() => {
    if (!open) return
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  return (
    <>
      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ y: 1, scale: 0.985 }}
        transition={cardSnap}
        onClick={() => setOpen(true)}
        className={
          variant === 'floating'
            ? `fixed bottom-20 right-4 z-30 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-white bg-uno-black px-4 font-mono text-xs font-bold uppercase tracking-[0.08em] text-white shadow-[3px_3px_0_0_#FFDE00] md:bottom-5 ${className}`
            : `inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-uno-elevated px-3 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-white shadow-[2px_2px_0_0_rgba(255,255,255,0.2)] hover:border-white ${className}`
        }
      >
        <BookIcon className="size-3.5 text-uno-yellow" />
        <span>Rules</span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="rules-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-black/75"
            onClick={() => setOpen(false)}
          >
            <motion.aside
              key="rules-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Game rules"
              onClick={(e) => e.stopPropagation()}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={editorialWipe}
              className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l-2 border-white bg-uno-card text-white"
            >
              <div className="flex items-start justify-between gap-3 border-b border-dashed border-white/18 px-5 py-4">
                <div>
                  <span className="uno-stamp mb-1.5">{full ? 'FULL · HANDBOOK' : 'GUIDE · RULES'}</span>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {full ? 'Full rules' : 'How to play'}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">Tap any section to expand.</p>
                </div>
                <button
                  type="button"
                  aria-label="Close rules"
                  onClick={() => setOpen(false)}
                  className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-uno-elevated text-ink-muted transition hover:border-white hover:text-white"
                >
                  <XIcon className="size-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                <AnimatePresence mode="wait">
                  {full ? (
                    <motion.div
                      key="full-rules"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                    >
                      <FullRules />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="quick-rules"
                      initial="hidden"
                      animate="visible"
                      exit={{ opacity: 0, x: -12 }}
                      variants={{
                        hidden: {},
                        visible: { transition: { staggerChildren: 0.04 } },
                      }}
                      className="flex flex-col gap-2.5"
                    >
                      {SECTIONS.map((x, i) => {
                        const expanded = sec === i
                        return (
                          <motion.div
                            key={x.title}
                            variants={{
                              hidden: { opacity: 0, x: 16 },
                              visible: { opacity: 1, x: 0, transition: { duration: 0.28, ease: EDITORIAL_EASE } },
                            }}
                            className={`overflow-hidden rounded-2xl border bg-uno-black transition-colors ${
                              expanded
                                ? 'border-white/55 shadow-[3px_3px_0_0_rgba(255,255,255,0.18)]'
                                : 'border-white/20 hover:border-white/35'
                            }`}
                          >
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={`rules-${i}`}
                              onClick={() => setSec(expanded ? -1 : i)}
                              className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 text-left hover:bg-white/5"
                            >
                              <span aria-hidden="true" className={`h-5 w-1.5 shrink-0 rounded-full ${x.color}`} />
                              <span className="font-mono text-xs font-bold tabular-nums text-ink-muted">
                                {String(i + 1).padStart(2, '0')}
                              </span>
                              <span className="flex-1 font-display text-lg font-extrabold tracking-tight text-white">{x.title}</span>
                              <ChevronDownIcon className={`size-4 text-ink-muted transition-transform ${expanded ? 'rotate-180 text-uno-yellow' : ''}`} />
                            </button>
                            <AnimatePresence initial={false}>
                              {expanded && (
                                <motion.ul
                                  id={`rules-${i}`}
                                  initial={{ opacity: 0, y: -6 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
                                  className="space-y-2 border-t border-dashed border-white/15 bg-uno-elevated/40 px-4 py-3.5 text-sm leading-relaxed font-medium text-white/95"
                                >
                                  {x.items.map((t) => (
                                    <li key={t} className="flex gap-2.5">
                                      <span aria-hidden="true" className="font-mono font-bold text-uno-yellow">•</span>
                                      <span>{t}</span>
                                    </li>
                                  ))}
                                </motion.ul>
                              )}
                            </AnimatePresence>
                          </motion.div>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex gap-2.5 border-t border-dashed border-white/18 p-4">
                <Button variant="ghost" className="flex-1" onClick={() => setFull((v) => !v)}>
                  {full ? 'Quick guide' : 'Full rules'}
                </Button>
                <Button variant="primary" className="flex-1" onClick={() => setOpen(false)}>
                  Got it →
                </Button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

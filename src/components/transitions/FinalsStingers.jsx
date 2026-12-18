import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { playCardSnapTick } from '../../lib/broadcastAudio'
import {
  CEREMONY_EASE,
  EDITORIAL_EASE,
  UNO_MOTION_CARDS,
  cardDeal,
  cardSnap,
  editorialWipe,
} from '../../lib/motion'
import { RollingNumber } from '../motion/TactilePrimitives'
import { resolveTeamColor } from '../teamColors'
import UnoCard from '../uno/UnoCard'
import WildCardEmblem from '../uno/WildCardEmblem'
import CountdownRule from './CountdownRule'

/**
 * 7. FINALISTS_LOCKED (`Round 3 End -> Grand Final` Qualification Reveal)
 * Matte forest-green (#0D4F3C) showcase band with bold geometric display title
 * ("ROAD TO THE FINAL · TOP 3 LOCKED") and real 5:7 vertical `<UnoCard>` finalist cards
 * flipping sequentially from Seed #3 -> Seed #1, plus SVG `pathLength` connector underneath.
 */
export function FinalistsLockedStinger({ event, durationMs, reduced = false, sfxEnabled = false }) {
  const seeds = Array.isArray(event.meta?.seeds) ? event.meta.seeds : []
  const seedCount = seeds.length
  const [revealedCount, setRevealedCount] = useState(() => (reduced ? seedCount : 0))
  const sfxRef = useRef(sfxEnabled)
  useEffect(() => {
    sfxRef.current = sfxEnabled
  }, [sfxEnabled])

  useEffect(() => {
    if (reduced || seedCount === 0) return undefined
    const timers = Array.from({ length: seedCount }, (_, stepIdx) =>
      window.setTimeout(() => {
        setRevealedCount(stepIdx + 1)
        if (sfxRef.current) playCardSnapTick()
      }, 320 + stepIdx * 480),
    )
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [event.id, seedCount, reduced])

  return (
    <motion.div
      initial={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.7 }}
      animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
      exit={{ clipPath: 'inset(100% 0% 0% 0%)', opacity: 0 }}
      transition={{ duration: 0.5, ease: CEREMONY_EASE }}
      className="w-full max-w-5xl overflow-hidden rounded-3xl border-2 border-[#18181B] bg-[#0D4F3C] text-[#FAF8F2] shadow-[10px_10px_0_0_#18181B]"
    >
      <div className="px-6 py-8 text-center sm:px-10 sm:py-9">
        <div className="flex items-center justify-center gap-2">
          <WildCardEmblem className="size-7" />
          <span className="rounded-md border border-[#18181B] bg-[#F5C400] px-3.5 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.16em] text-[#18181B] shadow-[2px_2px_0_0_#18181B]">
            QUALIFICATION LOCKED
          </span>
        </div>

        <div className="mt-3 overflow-hidden">
          <motion.h2
            initial={{ y: '108%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.48, delay: 0.08, ease: EDITORIAL_EASE }}
            className="font-card text-4xl uppercase leading-[1.02] tracking-tight text-[#FAF8F2] sm:text-5xl xl:text-6xl"
            style={{ textShadow: '3px 3px 0 #18181B' }}
          >
            ROAD TO THE FINAL · TOP {seedCount || 3}
          </motion.h2>
        </div>

        {/* Qualifying Vertical 5:7 UNO Cards flipping sequentially from Seed #3 -> Seed #1 */}
        <div
          className="mt-7 flex flex-wrap items-center justify-center gap-5 sm:gap-7"
          style={{ perspective: 1100 }}
        >
          {seeds.map((entry, idx) => {
            const tm = entry.team
            const seedNum = entry.seed ?? idx + 1
            const revealOrder = seedCount - idx
            const isFlipped = revealedCount >= revealOrder
            const c = resolveTeamColor(tm)

            return (
              <div key={tm?.id ?? `seed-${seedNum}`} className="relative aspect-[5/7] w-40 sm:w-44">
                <motion.div
                  initial={{ rotateY: 180, y: 18 }}
                  animate={{ rotateY: isFlipped ? 0 : 180, y: 0 }}
                  transition={{ duration: 0.6, ease: CEREMONY_EASE }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="relative h-full w-full"
                >
                  {/* Authentic Face-Down UNO Card Back */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className="absolute inset-0"
                  >
                    <UnoCard faceDown caption={`SEED #${seedNum}`} size="lg" className="w-full" />
                  </div>

                  {/* Revealed Seed UNO Card */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                    }}
                    className="absolute inset-0"
                  >
                    <UnoCard
                      color={c.token}
                      hex={c.hex}
                      corner={`#${seedNum}`}
                      size="lg"
                      className="w-full"
                    >
                      <div className="flex aspect-[3/4] w-[86%] -rotate-[14deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] bg-[#FAF8F2] px-2 text-center shadow-[2px_2px_0_0_rgba(24,24,27,0.35)]">
                        <span className="rotate-[14deg] font-mono text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#0D4F3C]">
                          SEED #{seedNum}
                        </span>
                        <span className="mt-0.5 rotate-[14deg] line-clamp-2 font-display text-base font-extrabold leading-tight text-[#18181B]">
                          {tm?.name}
                        </span>
                        <span className="mt-1 rotate-[14deg] font-card text-lg leading-none tabular-nums text-[#18181B]">
                          {tm?.points ?? 0}
                          <span className="ml-0.5 font-mono text-[9px] font-extrabold text-[#52525B]">PTS</span>
                        </span>
                      </div>
                    </UnoCard>
                  </div>
                </motion.div>
              </div>
            )
          })}
        </div>

        {/* Road to the Final SVG Connector Line Draw */}
        <div className="mx-auto mt-6 flex max-w-xl items-center gap-3" aria-hidden="true">
          <span className="font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#FAF8F2]/80">
            LEAGUE
          </span>
          <svg viewBox="0 0 300 20" className="h-5 flex-1 overflow-visible">
            <path
              d="M0 10 H290"
              stroke="rgba(250,248,242,0.22)"
              strokeWidth="2.2"
              strokeDasharray="5 4"
              fill="none"
            />
            <motion.path
              d="M0 10 H290"
              stroke="#F5C400"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.25, delay: 0.35, ease: EDITORIAL_EASE }}
            />
            <motion.circle
              cx="290"
              cy="10"
              r="5"
              fill="#F5C400"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.4, ...cardSnap }}
            />
          </svg>
          <span className="font-mono text-xs font-extrabold uppercase tracking-[0.14em] text-[#F5C400]">
            GRAND FINAL
          </span>
        </div>
      </div>

      <CountdownRule durationMs={durationMs} tone="cream" />
    </motion.div>
  )
}

/**
 * 8. GRAND_FINAL_STARTING (`Final` Start — Theatrical Build-Up)
 * Matte charcoal (#141413) split-panel curtain with punchy uppercase typography ("THE GRAND FINAL"),
 * drifting bold watermark, fanned vertical `<UnoCard>` Finalist Matchup cards, and unmistakable
 * prompt: "FINALISTS, TAKE YOUR SEATS".
 */
export function GrandFinalStartingStinger({ event, durationMs, reduced = false }) {
  const finalists = Array.isArray(event.meta?.finalists) ? event.meta.finalists : []
  const perTeam = Number(event.meta?.perTeam) || 2

  return (
    <motion.div
      initial={{ clipPath: 'inset(0% 50% 0% 50%)' }}
      animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={{ clipPath: 'inset(50% 0% 50% 0%)', opacity: 0 }}
      transition={{ duration: 0.54, ease: CEREMONY_EASE }}
      className="relative w-full max-w-5xl overflow-hidden rounded-3xl border-2 border-[#FAF8F2]/80 bg-[#141413] text-[#FAF8F2] shadow-[10px_10px_0_0_#18181B]"
    >
      {/* Drifting Bold Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden whitespace-nowrap select-none"
      >
        <motion.div
          animate={reduced ? { x: 0 } : { x: ['0%', '-50%'] }}
          transition={reduced ? { duration: 0 } : { duration: 18, repeat: Infinity, ease: 'linear' }}
          className="inline-flex gap-12 font-card text-[10vw] uppercase leading-none text-[#FAF8F2]/[0.05] sm:text-[7.5vw]"
        >
          <span>FINAL TABLE · WINNER TAKES ALL</span>
          <span>FINAL TABLE · WINNER TAKES ALL</span>
        </motion.div>
      </div>

      <div className="relative z-10 px-6 py-8 text-center sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <WildCardEmblem className="size-8" />
          <span className="rounded-md border-2 border-[#18181B] bg-[#F5C400] px-3.5 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.16em] text-[#18181B]">
            CHAMPIONSHIP TABLE · {perTeam} PLAYERS / TEAM ALTERNATING
          </span>
        </div>

        <div className="mt-3 overflow-hidden">
          <motion.h2
            initial={{ y: '108%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.52, delay: 0.1, ease: CEREMONY_EASE }}
            className="font-card text-5xl uppercase leading-none tracking-tight text-[#FAF8F2] sm:text-6xl xl:text-7xl"
            style={{ textShadow: '4px 4px 0 #000000' }}
          >
            {event.title || 'THE GRAND FINAL'}
          </motion.h2>
        </div>

        {/* Fanned Vertical 5:7 Finalist UNO Cards */}
        {finalists.length > 0 && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.08, delayChildren: 0.18 } },
            }}
            className="mt-7 flex flex-wrap items-center justify-center gap-4 sm:gap-6"
          >
            {finalists.map((tm, idx) => {
              const c = resolveTeamColor(tm)
              const tilt = (idx - (finalists.length - 1) / 2) * 5
              return (
                <motion.div
                  key={tm.id ?? `fin-${idx}`}
                  variants={{
                    hidden: { y: 24, opacity: 0, scale: 0.9, rotate: tilt * 2 },
                    visible: { y: 0, opacity: 1, scale: 1, rotate: tilt, transition: cardDeal },
                  }}
                >
                  <UnoCard color={c.token} hex={c.hex} corner="GF" size="md">
                    <div className="flex aspect-[3/4] w-[86%] -rotate-[14deg] flex-col items-center justify-center rounded-[50%] border-2 border-[#18181B] bg-[#FAF8F2] px-2 text-center shadow-[2px_2px_0_0_rgba(24,24,27,0.35)]">
                      <span className="rotate-[14deg] font-mono text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#52525B]">
                        SEED #{idx + 1}
                      </span>
                      <span className="mt-0.5 rotate-[14deg] line-clamp-2 font-display text-sm font-extrabold leading-tight text-[#18181B]">
                        {tm.name}
                      </span>
                      <span className="mt-1 rotate-[14deg] font-mono text-xs font-extrabold tabular-nums text-[#18181B]">
                        {tm.points ?? 0} PTS
                      </span>
                    </div>
                  </UnoCard>
                </motion.div>
              )
            })}
          </motion.div>
        )}

        {/* Unmistakable Prompt for the Kids */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38, duration: 0.36, ease: EDITORIAL_EASE }}
          className="mt-7 inline-block rounded-full border-2 border-[#18181B] bg-[#FAF8F2] px-7 py-2.5 font-card text-base uppercase tracking-[0.06em] text-[#18181B] shadow-[4px_4px_0_0_#F5C400] sm:text-xl"
        >
          {event.subtitle || 'FINALISTS, TAKE YOUR SEATS'}
        </motion.p>
      </div>

      <CountdownRule durationMs={durationMs} tone="cream" />
    </motion.div>
  )
}

/**
 * 9. FINAL_ENDED_TALLYING (Bridge Between Final Submission & 4-Act Champion Ceremony)
 * Short suspense beat (~1.85s): shuffling 4 real mini `<UnoCard>` cards + bold
 * "FINAL CARDS DOWN · COUNTING SCORES…" + tumbling odometer strip.
 */
export function FinalTallyBridgeStinger({ event, durationMs, reduced = false }) {
  const [tick, setTick] = useState(18)

  useEffect(() => {
    if (reduced) return undefined
    const id = window.setInterval(() => {
      setTick((n) => (n + 7) % 99)
    }, 140)
    return () => window.clearInterval(id)
  }, [reduced])

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={editorialWipe}
      className="w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[8px_8px_0_0_#18181B]"
    >
      <div className="flex flex-col items-center px-6 py-9 text-center sm:px-10">
        {/* Rapid Shuffling Fan of 4 Real Mini UNO Cards */}
        <div className="relative flex h-24 w-44 items-center justify-center" aria-hidden="true">
          {UNO_MOTION_CARDS.map((card, i) => (
            <motion.div
              key={card.id}
              animate={
                reduced
                  ? { x: (i - 1.5) * 18, rotate: (i - 1.5) * 7 }
                  : {
                      x: [(i - 1.5) * 20, -(i - 1.5) * 24, (i - 1.5) * 20],
                      rotate: [(i - 1.5) * 9, -(i - 1.5) * 11, (i - 1.5) * 9],
                    }
              }
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.65, repeat: Infinity, delay: i * 0.06, ease: 'easeInOut' }
              }
              className="absolute"
            >
              <UnoCard color={card.id} corner={card.symbol} center={card.symbol} size="xs" />
            </motion.div>
          ))}
        </div>

        <p className="mt-4 font-mono text-xs font-extrabold uppercase tracking-[0.18em] text-[#52525B]">
          VERIFYING CHAMPIONSHIP STANDINGS
        </p>
        <h2 className="mt-1.5 font-card text-3xl uppercase leading-tight tracking-tight text-[#18181B] sm:text-4xl">
          {event.title || 'FINAL CARDS DOWN · COUNTING SCORES…'}
        </h2>

        {/* Tumbling Odometer Tally Strip */}
        <div className="mt-5 inline-flex items-center gap-3 rounded-xl border-2 border-[#18181B] bg-[#F2EFE9] px-5 py-2.5 font-mono text-base font-extrabold tabular-nums text-[#18181B] shadow-[3px_3px_0_0_#18181B]">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#52525B]">TALLY</span>
          <RollingNumber value={String(tick).padStart(2, '0')} />
          <span className="text-[#18181B]/30">·</span>
          <span className="text-xs uppercase tracking-[0.12em] text-[#15803D]">LOCKING PODIUM</span>
        </div>
      </div>

      <CountdownRule durationMs={durationMs} tone="ink" />
    </motion.div>
  )
}

/**
 * 10. SESSION_ARCHIVED (Optional Closing Stamp Card)
 * Calm warm-paper stamp card with `<WildCardEmblem>` + "SAVED TO 3D HALL OF FAME" + "View Gallery ->".
 */
export function SessionArchivedStamp({ event, durationMs, onSkip }) {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ y: 28, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: 24, opacity: 0 }}
      transition={cardDeal}
      className="pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F2] text-[#18181B] shadow-[5px_5px_0_0_#18181B]"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <WildCardEmblem className="size-9 shrink-0" />
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#15803D]">
              <span className="size-2 rounded-full bg-[#15803D]" />
              ARCHIVED
            </span>
            <p className="mt-0.5 truncate font-display text-lg font-extrabold leading-tight text-[#18181B]">
              {event.title || 'Saved to 3D Hall of Fame'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/hall-of-fame"
            onClick={onSkip}
            className="inline-flex h-8 items-center rounded-full border-2 border-[#18181B] bg-[#F5C400] px-3.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#18181B] shadow-[2px_2px_0_0_#18181B] transition hover:-translate-y-[1px]"
          >
            View Gallery →
          </Link>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Dismiss"
            className="cursor-pointer rounded-full border border-[#18181B]/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
          >
            ×
          </button>
        </div>
      </div>

      <CountdownRule durationMs={durationMs} tone="ink" />
    </motion.div>
  )
}

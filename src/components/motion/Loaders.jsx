import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TOURNAMENT_CONFIG } from '../../config/tournament'
import {
  CEREMONY_EASE,
  EDITORIAL_EASE,
  EDITORIAL_TOKENS,
  TIMINGS,
  UNO_MOTION_CARDS,
  cardDeal,
  cardSnap,
} from '../../lib/motion'
import UnoCard from '../uno/UnoCard'
import WildCardEmblem from '../uno/WildCardEmblem'
import { useMotionPref } from './motionContext'

const BOOT_SEEN_KEY = 'uno-boot-splash-seen'

/**
 * 1. App Boot Splash — "The Dealer's Riffle & Fan"
 *
 * 4 matte UNO-colored cards (Red, Yellow, Green, Blue, crisp ink borders, corner editorial serif numerals)
 * rapidly riffle-shuffle into a crisp fan, pause briefly on the brand title, then part outward via
 * an opposing split-curtain clipPath wipe to reveal the app.
 *
 * Returning visits in the same browser session skip automatically (and first visits have an instant
 * Skip button + Escape/click fast-exit so busy volunteers are never slowed down).
 */
export function BootSplash({ forceShow = false, onComplete = null }) {
  const { reduced } = useMotionPref()
  const [visible, setVisible] = useState(() => {
    if (forceShow) return true
    if (typeof window === 'undefined') return false
    try {
      return sessionStorage.getItem(BOOT_SEEN_KEY) !== '1'
    } catch {
      return true
    }
  })
  const [phase, setPhase] = useState('riffle') // 'riffle' -> 'fan' -> 'part'
  const timersRef = useRef([])
  const dismissedRef = useRef(false)

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return
    dismissedRef.current = true
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    try {
      sessionStorage.setItem(BOOT_SEEN_KEY, '1')
    } catch {
      /* ignore */
    }
    setPhase('part')
    const hideId = window.setTimeout(() => {
      setVisible(false)
      onComplete?.()
    }, reduced ? 60 : 480)
    timersRef.current.push(hideId)
  }, [onComplete, reduced])

  useEffect(() => {
    if (!visible) return undefined
    if (reduced) {
      const id = window.setTimeout(() => dismiss(), 80)
      timersRef.current.push(id)
      return () => timersRef.current.forEach((t) => window.clearTimeout(t))
    }

    const fanTimer = window.setTimeout(() => setPhase('fan'), 460)
    const partTimer = window.setTimeout(() => dismiss(), TIMINGS.projector.bootHoldMs)
    timersRef.current.push(fanTimer, partTimer)

    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') dismiss()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('keydown', onKey)
      timersRef.current.forEach((t) => window.clearTimeout(t))
      timersRef.current = []
    }
  }, [visible, reduced, dismiss])

  if (!visible) return null

  const fanTargets = [
    { x: -64, y: 12, rotate: -21 },
    { x: -22, y: -4, rotate: -7 },
    { x: 22, y: -4, rotate: 7 },
    { x: 64, y: 12, rotate: 21 },
  ]

  return (
    <div
      role="dialog"
      aria-label="Loading Uno Tracker"
      aria-modal="false"
      className={`fixed inset-0 z-[80] flex items-center justify-center overflow-hidden ${phase === 'part' ? 'pointer-events-none' : ''}`}
    >
      {/* Opposing Split-Curtain Panels (part outward via clipPath on exit) */}
      <motion.div
        aria-hidden="true"
        initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        animate={{
          clipPath: phase === 'part' ? 'inset(0% 100% 0% 0%)' : 'inset(0% 50% 0% 0%)',
        }}
        transition={{ duration: 0.46, ease: CEREMONY_EASE }}
        className="pointer-events-none absolute inset-0 border-r border-white/12"
        style={{ backgroundColor: EDITORIAL_TOKENS.charcoal }}
      />
      <motion.div
        aria-hidden="true"
        initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        animate={{
          clipPath: phase === 'part' ? 'inset(0% 0% 0% 100%)' : 'inset(0% 0% 0% 50%)',
        }}
        transition={{ duration: 0.46, ease: CEREMONY_EASE }}
        className="pointer-events-none absolute inset-0 border-l border-white/12"
        style={{ backgroundColor: EDITORIAL_TOKENS.charcoal }}
      />

      {/* Riffle Deck & Brand Title Centerpiece */}
      <motion.div
        initial={{ opacity: 1, scale: 1 }}
        animate={phase === 'part' ? { opacity: 0, scale: 0.94 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
        className="relative z-10 flex flex-col items-center px-6 text-center"
      >
        {/* 4 Matte 5:7 UNO Cards: Riffle Shuffle -> Crisp Fan */}
        <div className="relative flex h-44 w-64 items-center justify-center">
          {UNO_MOTION_CARDS.map((card, i) => {
            const isLeft = i % 2 === 0
            const fan = fanTargets[i]
            return (
              <motion.div
                key={card.id}
                initial={{
                  x: isLeft ? -120 : 120,
                  y: 26 - i * 4,
                  rotate: isLeft ? -28 : 28,
                  scale: 0.88,
                  opacity: 0,
                }}
                animate={
                  phase === 'riffle'
                    ? {
                        x: isLeft ? -14 + i * 3 : 14 - i * 3,
                        y: -i * 2,
                        rotate: isLeft ? -5 : 5,
                        scale: 1,
                        opacity: 1,
                      }
                    : {
                        x: fan.x,
                        y: fan.y,
                        rotate: fan.rotate,
                        scale: 1,
                        opacity: 1,
                      }
                }
                transition={{
                  ...cardDeal,
                  delay: phase === 'riffle' ? i * 0.055 : i * 0.03,
                }}
                style={{ zIndex: i + 1 }}
                className="absolute"
              >
                <UnoCard
                  color={card.id}
                  corner={card.numeral}
                  center={card.symbol}
                  size="sm"
                />
              </motion.div>
            )
          })}
        </div>

        {/* Brand Stamp with Wild Emblem */}
        <div className="mt-5 flex items-center gap-2 overflow-hidden">
          <WildCardEmblem className="size-5" />
          <motion.p
            initial={{ y: '105%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.45, delay: 0.2, ease: EDITORIAL_EASE }}
            className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-uno-yellow"
          >
            {TOURNAMENT_CONFIG.organisation}
          </motion.p>
        </div>

        <div className="mt-1 overflow-hidden">
          <motion.h1
            initial={{ y: '105%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.5, delay: 0.28, ease: EDITORIAL_EASE }}
            className="font-card text-4xl uppercase tracking-tight text-white sm:text-5xl"
          >
            {TOURNAMENT_CONFIG.appName}
          </motion.h1>
        </div>

        {/* Minimal Horizontal Ink Rule Progress */}
        <div className="mt-4 h-[2px] w-40 overflow-hidden rounded-full bg-white/15">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: TIMINGS.projector.bootHoldMs / 1000, ease: EDITORIAL_EASE }}
            style={{ transformOrigin: 'left' }}
            className="h-full w-full bg-uno-yellow"
          />
        </div>

        {/* Fast-Exit Option */}
        <motion.button
          type="button"
          onClick={dismiss}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.22, duration: 0.2 }}
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          className="mt-6 cursor-pointer rounded-full border border-white/25 bg-uno-card px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted transition-colors hover:border-white hover:text-white"
        >
          Skip Intro →
        </motion.button>
      </motion.div>
    </div>
  )
}

/**
 * 2. Lazy 3D Scene / Suspense Loader (`<CardFlipLoader>`)
 *
 * Crisp 3D-perspective matte card (`perspective: 900px`, `rotateY: [0, 180, 360]`) flipping
 * face-to-face inside a bordered frame, cycling cleanly between the 4 UNO colors with a
 * minimal horizontal ink/accent progress rule and tracking uppercase caption.
 */
export function CardFlipLoader({
  caption = 'SETTING THE TABLE…',
  subcaption = null,
  compact = false,
  className = '',
}) {
  const { reduced } = useMotionPref()
  const [colorIndex, setColorIndex] = useState(0)

  useEffect(() => {
    if (reduced) return undefined
    const id = window.setInterval(() => {
      setColorIndex((i) => (i + 1) % UNO_MOTION_CARDS.length)
    }, 950)
    return () => window.clearInterval(id)
  }, [reduced])

  const front = UNO_MOTION_CARDS[colorIndex]
  const back = UNO_MOTION_CARDS[(colorIndex + 1) % UNO_MOTION_CARDS.length]

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex h-full w-full flex-col items-center justify-center bg-uno-black px-6 text-center text-white ${
        compact ? 'py-8' : 'py-12'
      } ${className}`}
    >
      {/* Bordered Editorial Frame housing the 3D Flipping Matte Card */}
      <div
        className={`flex flex-col items-center rounded-2xl border-[1.5px] border-white/22 bg-uno-card shadow-[4px_4px_0_0_rgba(255,255,255,0.12)] ${
          compact ? 'px-6 py-5' : 'px-8 py-6'
        }`}
      >
        <div style={{ perspective: 900 }} className="relative flex items-center justify-center">
          <motion.div
            animate={reduced ? { rotateY: 0 } : { rotateY: [0, 180, 360] }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 1.9, repeat: Infinity, ease: EDITORIAL_EASE }
            }
            style={{ transformStyle: 'preserve-3d' }}
            className={`relative aspect-[5/7] ${compact ? 'w-14' : 'w-16'}`}
          >
            {/* Front Face */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              className="absolute inset-0"
            >
              <UnoCard color={front.id} corner={front.numeral} center={front.symbol} size="xs" className="h-full w-full" />
            </div>

            {/* Back Face */}
            <div
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
              className="absolute inset-0"
            >
              <UnoCard color={back.id} corner={back.numeral} center={back.symbol} size="xs" className="h-full w-full" />
            </div>
          </motion.div>
        </div>

        {/* Minimal Horizontal Progress Rule */}
        <div className="mt-4 h-[2px] w-36 overflow-hidden rounded-full bg-white/15">
          <motion.div
            animate={
              reduced
                ? { scaleX: 0.65, x: '0%' }
                : { scaleX: [0.15, 0.85, 0.2], x: ['-15%', '25%', '105%'] }
            }
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 1.45, repeat: Infinity, ease: EDITORIAL_EASE }
            }
            style={{ transformOrigin: 'left', backgroundColor: front.bg }}
            className="h-full w-full"
          />
        </div>

        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
          {caption}
        </p>
        {subcaption && (
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            {subcaption}
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * 3. Round Generation / Table Shuffle Transition (`<CardCutOverlay>`)
 *
 * Triggered when generating/regenerating rounds or switching between rounds/tables:
 * a brisk diagonal/horizontal "Card Cut" sweep card overlay (`x` + `scaleX` + subtle `-3deg` tilt)
 * cuts across the stage before the fresh seating drops in.
 */
export function CardCutOverlay({ triggerKey, label = 'DEALING TABLES' }) {
  const { reduced } = useMotionPref()
  const [state, setState] = useState(() => ({ seen: triggerKey, activeKey: null }))

  if (state.seen !== triggerKey) {
    setState({
      seen: triggerKey,
      activeKey: !reduced && triggerKey ? String(triggerKey) : null,
    })
  }

  useEffect(() => {
    if (!state.activeKey) return undefined
    const id = window.setTimeout(() => {
      setState((prev) => (prev.activeKey === state.activeKey ? { ...prev, activeKey: null } : prev))
    }, TIMINGS.projector.cardCutMs)
    return () => window.clearTimeout(id)
  }, [state.activeKey])

  const activeKey = state.activeKey

  return (
    <AnimatePresence>
      {activeKey && (
        <motion.div
          key={activeKey}
          aria-hidden="true"
          initial={{ x: '-115%', rotate: -3, scaleX: 1.08 }}
          animate={{ x: '115%', rotate: -3, scaleX: 1.08 }}
          exit={{ opacity: 0 }}
          transition={{ duration: TIMINGS.projector.cardCutMs / 1000, ease: EDITORIAL_EASE }}
          className="pointer-events-none absolute -inset-y-6 inset-x-0 z-30 flex items-center justify-center"
        >
          <div className="flex h-full w-[78%] flex-col justify-between overflow-hidden rounded-2xl border-2 border-white bg-uno-card shadow-[6px_6px_0_0_#FFDE00]">
            <div className="grid h-2.5 w-full grid-cols-4">
              <span className="bg-uno-red" />
              <span className="bg-uno-yellow" />
              <span className="bg-uno-green" />
              <span className="bg-uno-blue" />
            </div>
            <div className="flex flex-col items-center justify-center px-4 text-center">
              <motion.span
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={cardSnap}
                className="rounded-md border border-uno-black bg-uno-yellow px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-[0.16em] text-uno-black shadow-[3px_3px_0_0_#FFFFFF]"
              >
                {label}
              </motion.span>
            </div>
            <div className="grid h-2.5 w-full grid-cols-4">
              <span className="bg-uno-blue" />
              <span className="bg-uno-green" />
              <span className="bg-uno-yellow" />
              <span className="bg-uno-red" />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

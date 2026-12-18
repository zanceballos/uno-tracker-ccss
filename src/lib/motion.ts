/**
 * Centralized Framer Motion Design System for UNO Tournament Tracker.
 *
 * Physical Inspiration:
 *   - Tactile cardstock (playing-card flicks & weighted tabletop settles)
 *   - Mechanical print / letterpress (sharp editorial line-masks & hairline rules)
 *   - Crisp FotMob-style sports broadcast graphics (layout row overtakes & odometer ticks)
 *
 * Dual-Speed Ergonomics:
 *   - Volunteer / Organiser Mode: snappy 0.15s–0.35s transitions so controls never lag.
 *   - Projector / Landing / Champion Mode: theatrical 0.5s–3.7s+ choreography visible across a room.
 *
 * Performance Rule:
 *   Animate ONLY GPU-composited properties (`transform`, `opacity`, `clip-path`) and SVG `pathLength`.
 */

import type { Transition, Variants } from 'framer-motion'

/* -------------------------------------------------------------------------- */
/*  1. Core Easing Curves                                                     */
/* -------------------------------------------------------------------------- */

/** Sharp editorial wipe curve for sheets, drawers, line masks, and panel transitions. */
export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const

/** Weighted dramatic curve for Champion Ceremony reveals and curtains. */
export const CEREMONY_EASE = [0.16, 1, 0.3, 1] as const

/* -------------------------------------------------------------------------- */
/*  2. Named Physics Presets (Volunteer-Tunable)                              */
/* -------------------------------------------------------------------------- */

export const MOTION_SPRINGS = {
  /** Crisp playing-card flick — buttons, pill morphs, tactile snaps. */
  cardSnap: {
    type: 'spring',
    stiffness: 440,
    damping: 34,
    mass: 0.75,
  },
  /** Weighted tabletop settle — card deals, table drops, modal entrances. */
  cardDeal: {
    type: 'spring',
    stiffness: 300,
    damping: 24,
    mass: 0.9,
  },
  /** Taut spring for live standings rank swaps & odometer digit tumbles. */
  scoreboardTick: {
    type: 'spring',
    stiffness: 380,
    damping: 30,
  },
} as const satisfies Record<string, Transition>

export const MOTION_TRANSITIONS = {
  cardSnap: MOTION_SPRINGS.cardSnap,
  cardDeal: MOTION_SPRINGS.cardDeal,
  scoreboardTick: MOTION_SPRINGS.scoreboardTick,
  /** Sharp bezier reveal for drawers, curtains, masked headings, and tab sheets. */
  editorialWipe: {
    duration: 0.42,
    ease: EDITORIAL_EASE,
  },
  /** Fast volunteer-ergonomic variant of editorialWipe (0.24s) for Admin controls. */
  volunteerSnappy: {
    duration: 0.24,
    ease: EDITORIAL_EASE,
  },
  /** Weighted theatrical curve for Champion Ceremony acts. */
  ceremonySlow: {
    duration: 0.9,
    ease: CEREMONY_EASE,
  },
} as const satisfies Record<string, Transition>

/** Shorthand re-exports so components can import `{ cardSnap, cardDeal, editorialWipe, scoreboardTick, ceremonySlow }`. */
export const {
  cardSnap,
  cardDeal,
  editorialWipe,
  volunteerSnappy,
  scoreboardTick,
  ceremonySlow,
} = MOTION_TRANSITIONS

/* -------------------------------------------------------------------------- */
/*  3. Dual-Speed Timing Tables (Edit here to tune global pacing)             */
/* -------------------------------------------------------------------------- */

export const TIMINGS = {
  volunteer: {
    micro: 0.16,
    panel: 0.24,
    stagger: 0.03,
    toastMs: 3800,
    shake: 0.36,
  },
  projector: {
    bootHoldMs: 1450,
    bootFastHoldMs: 520,
    cardCutMs: 520,
    stageSweep: 0.44,
    stagger: 0.06,
    ceremonyAct1End: 0.8,
    ceremonyAct2End: 2.5,
    ceremonyAct3End: 3.7,
    confettiCount: 42,
  },
} as const

/* -------------------------------------------------------------------------- */
/*  4. Shared Motion Helpers & Variants                                       */
/* -------------------------------------------------------------------------- */

/** Safe scroll reveal viewport so elements never remain stuck hidden on short laptop screens. */
export const SAFE_VIEWPORT = { once: true, amount: 'some' as const }

/** Tactile cardstock button hover / press micro-physics (zero blurry shadows). */
export const TACTILE_PRESS = {
  whileHover: { y: -2 },
  whileTap: { y: 1, scale: 0.985 },
  transition: cardSnap,
} as const

/** Crisp invalid-input horizontal shake keyframes (e.g. duplicate name, blank score). */
export const INVALID_SHAKE = {
  x: [0, -6, 6, -4, 4, 0],
  transition: { duration: TIMINGS.volunteer.shake, ease: 'easeInOut' as const },
}

/** Directional printed-card sheet variants for stage & tab transitions. */
export const directionalSheetVariants: Variants = {
  enter: (direction: number = 1) => ({
    x: direction >= 0 ? 32 : -32,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: editorialWipe,
  },
  exit: (direction: number = 1) => ({
    x: direction >= 0 ? -28 : 28,
    opacity: 0,
    transition: { duration: 0.2, ease: EDITORIAL_EASE },
  }),
}

/** Snappier directional variant tuned specifically for Volunteer / Organiser screens. */
export const volunteerSheetVariants: Variants = {
  enter: (direction: number = 1) => ({
    x: direction >= 0 ? 18 : -18,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: volunteerSnappy,
  },
  exit: (direction: number = 1) => ({
    x: direction >= 0 ? -16 : 16,
    opacity: 0,
    transition: { duration: 0.15, ease: EDITORIAL_EASE },
  }),
}

/** Letterpress masked headline line reveal (must sit inside an `overflow-hidden` wrapper). */
export const maskedLineVariants: Variants = {
  hidden: { y: '108%' },
  visible: (delayIndex: number = 0) => ({
    y: '0%',
    transition: {
      duration: 0.56,
      delay: delayIndex * 0.08,
      ease: EDITORIAL_EASE,
    },
  }),
}

/** Rubber-stamp form badge reveal (points chip landing on a score sheet). */
export const rubberStampVariants: Variants = {
  hidden: (tilt: number = -6) => ({
    scale: 1.35,
    rotate: tilt,
    opacity: 0,
  }),
  visible: (delayIndex: number = 0) => ({
    scale: [1.35, 0.94, 1],
    rotate: 0,
    opacity: 1,
    transition: {
      duration: 0.34,
      delay: delayIndex * 0.045,
      ease: EDITORIAL_EASE,
    },
  }),
}

/* -------------------------------------------------------------------------- */
/*  5. Stage Ordering & Matte UNO Palette Tokens for Motion Pieces            */
/* -------------------------------------------------------------------------- */

export const STAGE_SEQUENCE = [
  'upcoming',
  'registration',
  'closed',
  'round1',
  'round2',
  'round3',
  'playoff',
  'final',
  'done',
] as const

export function getStageDirection(prevStatus: string | undefined, nextStatus: string | undefined): number {
  if (!prevStatus || !nextStatus || prevStatus === nextStatus) return 1
  const prevIdx = STAGE_SEQUENCE.indexOf(prevStatus as (typeof STAGE_SEQUENCE)[number])
  const nextIdx = STAGE_SEQUENCE.indexOf(nextStatus as (typeof STAGE_SEQUENCE)[number])
  if (prevIdx < 0 || nextIdx < 0) return 1
  return nextIdx >= prevIdx ? 1 : -1
}

export function getTabDirection(order: readonly string[], prevTab: string, nextTab: string): number {
  const prevIdx = order.indexOf(prevTab)
  const nextIdx = order.indexOf(nextTab)
  if (prevIdx < 0 || nextIdx < 0 || prevIdx === nextIdx) return 1
  return nextIdx > prevIdx ? 1 : -1
}

/** Four matte UNO playing-card colors for loaders, riffle splash, and geometric confetti. */
export const UNO_MOTION_CARDS = [
  { id: 'red', label: 'Red', symbol: '7', numeral: '01', bg: '#D93025', ink: '#FFFFFF' },
  { id: 'yellow', label: 'Yellow', symbol: '⇄', numeral: '02', bg: '#F5C400', ink: '#18181B' },
  { id: 'green', label: 'Green', symbol: '+2', numeral: '03', bg: '#15803D', ink: '#FFFFFF' },
  { id: 'blue', label: 'Blue', symbol: '⊘', numeral: '04', bg: '#1D4ED8', ink: '#FFFFFF' },
] as const

/** Warm paper + matte ink editorial tokens used inside playing cards, tickets & ceremony accents. */
export const EDITORIAL_TOKENS = {
  paper: '#FAF8F2',
  surface: '#F2EFE9',
  ink: '#18181B',
  charcoal: '#141413',
  confettiColors: ['#D93025', '#F5C400', '#15803D', '#1D4ED8', '#FAF8F2'],
} as const

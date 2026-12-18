import { AnimatePresence, motion } from 'framer-motion'
import {
  EDITORIAL_EASE,
  SAFE_VIEWPORT,
  cardDeal,
  cardSnap,
  editorialWipe,
  maskedLineVariants,
  scoreboardTick,
} from '../../lib/motion'

/**
 * Signature tactile playing-card button wrapper.
 * Lifts cleanly (`y: -2`) on hover and presses down (`y: 1, scale: 0.985`) on tap
 * with zero blurry CSS shadows — paired with crisp hard-offset border shadows.
 */
export function TactileButton({
  children,
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { y: 1, scale: 0.985 }}
      transition={cardSnap}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  )
}

/**
 * Reusable tactile cardstock panel frame (`<UnoCardFrame>`).
 * Optional `interactive` mode adds a crisp playing-card lift on hover and press snap on tap.
 */
export function UnoCardFrame({
  children,
  className = '',
  interactive = false,
  as = 'div',
  enter = false,
  delay = 0,
  ...props
}) {
  const Component = motion[as] ?? motion.div
  return (
    <Component
      initial={enter ? { opacity: 0, y: 12, scale: 0.985 } : false}
      whileInView={enter ? { opacity: 1, y: 0, scale: 1 } : undefined}
      viewport={enter ? SAFE_VIEWPORT : undefined}
      whileHover={interactive ? { y: -2 } : undefined}
      whileTap={interactive ? { y: 1, scale: 0.99 } : undefined}
      transition={enter ? { ...cardDeal, delay } : cardSnap}
      className={className}
      {...props}
    >
      {children}
    </Component>
  )
}

/**
 * Letterpress Masked Typography Reveal (`<MaskedHeadline>`).
 * Wraps each line in an `overflow-hidden` clip box so display text slides sharply upward
 * from the baseline like freshly inked letterpress — zero blurry fades.
 */
export function MaskedHeadline({
  lines,
  text,
  as = 'h1',
  className = '',
  lineClassName = '',
  inView = false,
  delayOffset = 0,
}) {
  const Tag = as
  const resolvedLines = Array.isArray(lines)
    ? lines.filter((l) => l !== null && l !== undefined && l !== '')
    : String(text ?? '')
        .split('\n')
        .filter((l) => l !== '')

  if (resolvedLines.length === 0) return null

  return (
    <Tag className={className}>
      {resolvedLines.map((line, idx) => (
        <span key={`${idx}-${typeof line === 'string' ? line : idx}`} className="block overflow-hidden">
          <motion.span
            className={`block ${lineClassName}`}
            variants={maskedLineVariants}
            custom={idx + delayOffset}
            initial="hidden"
            animate={inView ? undefined : 'visible'}
            whileInView={inView ? 'visible' : undefined}
            viewport={inView ? SAFE_VIEWPORT : undefined}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}

/**
 * Odometer / Rolling Number Tumbler (`<RollingNumber>`).
 * Vertically tumbles digits inside an `overflow-hidden` tabular-nums mask whenever values change.
 * Supports integers, decimals, `+` prefixes, and string formatting (e.g. `"+3"`, `"2.67"`, `"12"`).
 */
export function RollingNumber({
  value,
  prefix = '',
  suffix = '',
  className = '',
  digitClassName = '',
}) {
  const formatted = value == null ? '—' : `${prefix}${value}${suffix}`
  const chars = Array.from(String(formatted))

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`} aria-label={formatted}>
      {chars.map((char, idx) => {
        const isDigit = /\d/.test(char)
        if (!isDigit) {
          return (
            <span key={`sep-${idx}-${char}`} aria-hidden="true" className={digitClassName}>
              {char}
            </span>
          )
        }
        // Key by position from right so tens/ones columns stay aligned when digits grow (e.g. 9 -> 10)
        const colKey = `col-${chars.length - idx}`
        return (
          <span
            key={colKey}
            aria-hidden="true"
            className="relative inline-flex overflow-hidden align-baseline"
            style={{ height: '1.15em', lineHeight: '1.15em' }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${colKey}-${char}`}
                initial={{ y: '85%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-85%', opacity: 0 }}
                transition={scoreboardTick}
                className={`inline-block ${digitClassName}`}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        )
      })}
    </span>
  )
}

/**
 * Live Firestore Sync Status Pill (`<SyncStatusPill>`).
 * Compact `layout`-morphing indicator for the top nav bar:
 *   - `saving`: oscillating matte UNO diamond + `Saving…`
 *   - `saved`: crisp SVG `pathLength` checkmark draw + `Saved`
 *   - `synced`: settles quietly to crisp green dot + `Synced`
 *   - `offline`: amber warning dot + `Offline`
 */
export function SyncStatusPill({ status = 'synced', compact = false, className = '' }) {
  const isSaving = status === 'saving'
  const isSaved = status === 'saved'
  const isOffline = status === 'offline'

  const pillTone = isOffline
    ? 'border-uno-yellow/60 bg-uno-yellow/15 text-uno-yellow'
    : isSaving
      ? 'border-uno-blue/65 bg-uno-blue/18 text-[#8ED0FF]'
      : isSaved
        ? 'border-uno-green bg-uno-green/20 text-uno-green'
        : 'border-white/20 bg-uno-card text-ink-muted'

  const label = isOffline
    ? 'Offline'
    : isSaving
      ? 'Saving…'
      : isSaved
        ? 'Synced'
        : 'Synced'

  return (
    <motion.div
      layout
      role="status"
      aria-live="polite"
      transition={cardSnap}
      className={`inline-flex h-8 items-center gap-1.5 overflow-hidden rounded-full border px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.09em] ${pillTone} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isSaving ? (
          <motion.span
            key="saving-diamond"
            aria-hidden="true"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{
              scale: [0.85, 1.15, 0.85],
              rotate: [45, 135, 225],
              opacity: 1,
            }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{
              scale: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: 1.2, repeat: Infinity, ease: 'linear' },
              opacity: { duration: 0.15 },
            }}
            className="size-2 shrink-0 bg-uno-yellow"
          />
        ) : isSaved ? (
          <motion.svg
            key="saved-check"
            viewBox="0 0 14 14"
            className="size-3.5 shrink-0 text-uno-green"
            fill="none"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={cardSnap}
            aria-hidden="true"
          >
            <motion.path
              d="M2.5 7.5L5.6 10.5L11.5 3.5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
            />
          </motion.svg>
        ) : isOffline ? (
          <motion.span
            key="offline-dot"
            aria-hidden="true"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            className="size-2 shrink-0 rounded-full bg-uno-yellow"
          />
        ) : (
          <motion.span
            key="synced-dot"
            aria-hidden="true"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [1, 1.25, 1], opacity: [0.75, 1, 0.75] }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="size-1.5 shrink-0 rounded-full bg-uno-green"
          />
        )}
      </AnimatePresence>

      {!compact && (
        <motion.span layout="position" transition={editorialWipe} className="whitespace-nowrap">
          {label}
        </motion.span>
      )}
    </motion.div>
  )
}

/**
 * Editorial Hairline Underline Link (`<EditorialUnderlineLink>`).
 * Clean hover ink-transition paired with a hairline underline drawing cleanly left-to-right (`scaleX: 0 -> 1`).
 */
export function EditorialUnderlineLink({
  href,
  label,
  children,
  className = '',
  ...props
}) {
  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      initial="rest"
      whileHover="hover"
      whileFocus="hover"
      animate="rest"
      className={`group relative inline-flex min-w-0 items-center gap-2.5 pb-1.5 text-white/75 transition-colors duration-200 hover:text-white focus-visible:text-white focus-visible:outline-none ${className}`}
      {...props}
    >
      {children}
      <motion.span
        aria-hidden="true"
        variants={{
          rest: { scaleX: 0, opacity: 0.4 },
          hover: { scaleX: 1, opacity: 1 },
        }}
        transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
        style={{ transformOrigin: 'left' }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] bg-uno-yellow"
      />
    </motion.a>
  )
}

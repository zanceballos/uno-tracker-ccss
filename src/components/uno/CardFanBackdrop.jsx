import { motion } from 'framer-motion'
import { cardDeal } from '../../lib/motion'
import UnoCard from './UnoCard'

const DEFAULT_FAN = [
  { color: 'red', corner: '7', x: -110, y: 20, rotate: -16 },
  { color: 'yellow', corner: '⇄', x: -42, y: 6, rotate: -6 },
  { color: 'green', corner: '+2', x: 42, y: 6, rotate: 6 },
  { color: 'blue', corner: '⊘', x: 110, y: 20, rotate: 16 },
]

/**
 * Subtle fanned stack of 3-4 flat angled `<UnoCard>` cards (`-16°`, `-6°`, `+6°`, `+16°`)
 * peeking behind key headers, hero cards, and transition stingers.
 */
export default function CardFanBackdrop({
  cards = DEFAULT_FAN,
  size = 'md',
  muted = true,
  className = '',
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative flex items-center justify-center select-none ${className}`}
    >
      {cards.map((c, idx) => (
        <motion.div
          key={`${c.color}-${c.corner}-${idx}`}
          initial={{ x: 0, y: 28, rotate: 0, opacity: 0, scale: 0.9 }}
          animate={{ x: c.x, y: c.y, rotate: c.rotate, opacity: muted ? 0.9 : 1, scale: 1 }}
          transition={{ ...cardDeal, delay: idx * 0.045 }}
          className="absolute"
          style={{ zIndex: idx + 1 }}
        >
          <UnoCard
            color={c.color}
            corner={c.corner}
            center={c.center ?? c.corner}
            size={size}
            muted={muted}
            faceDown={Boolean(c.faceDown)}
          />
        </motion.div>
      ))}
    </div>
  )
}

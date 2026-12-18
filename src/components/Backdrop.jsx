import { motion, useScroll, useTransform } from 'framer-motion'
import { useMotionPref } from './motion/motionContext'

// Subtle rotated UNO playing cards peeking cleanly from the four corners of the matte black table,
// enhanced with GPU-composited scroll-linked vertical parallax & slight rotation drift.
const CORNER_CARDS = [
  { pos: '-left-10 -top-6', baseRotate: 12, driftY: -36, driftRot: -5, bg: 'bg-uno-red/22', symbol: '7', text: 'text-uno-red/50' },
  { pos: '-right-10 top-24', baseRotate: -12, driftY: 42, driftRot: 6, bg: 'bg-uno-yellow/20', symbol: '⇄', text: 'text-uno-yellow/50' },
  { pos: '-bottom-10 -left-8', baseRotate: -12, driftY: -28, driftRot: 5, bg: 'bg-uno-green/22', symbol: '+2', text: 'text-uno-green/50' },
  { pos: '-bottom-10 -right-8', baseRotate: 12, driftY: 32, driftRot: -6, bg: 'bg-uno-blue/24', symbol: '⊘', text: 'text-uno-blue/50' },
]

function ParallaxCornerCard({ card, scrollYProgress, reduced }) {
  const y = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : card.driftY])
  const rotate = useTransform(
    scrollYProgress,
    [0, 1],
    [card.baseRotate, reduced ? card.baseRotate : card.baseRotate + card.driftRot],
  )

  return (
    <motion.div
      style={{ y, rotate }}
      className={`absolute flex h-52 w-36 flex-col justify-between rounded-[22px] border-[3px] border-white/12 p-3 ${card.pos} ${card.bg}`}
    >
      <span className={`font-card text-xl leading-none ${card.text}`}>{card.symbol}</span>
      <span className="mx-auto flex h-24 w-20 -rotate-[18deg] items-center justify-center rounded-[50%] border-2 border-white/12">
        <span className={`rotate-[18deg] font-card text-3xl ${card.text}`}>{card.symbol}</span>
      </span>
      <span className={`rotate-180 self-end font-card text-xl leading-none ${card.text}`}>{card.symbol}</span>
    </motion.div>
  )
}

export default function Backdrop() {
  const { reduced } = useMotionPref()
  const { scrollYProgress } = useScroll()

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {CORNER_CARDS.map((card) => (
        <ParallaxCornerCard
          key={card.symbol}
          card={card}
          scrollYProgress={scrollYProgress}
          reduced={reduced}
        />
      ))}
    </div>
  )
}

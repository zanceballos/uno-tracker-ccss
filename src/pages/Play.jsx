import { AnimatePresence, motion } from 'framer-motion'
import { Navigate } from 'react-router-dom'
import { CardFlipLoader } from '../components/motion/Loaders'
import { useDirectionalValue } from '../components/motion/motionContext'
import { useApp } from '../context'
import useScores from '../hooks/useScores'
import { directionalSheetVariants, getStageDirection } from '../lib/motion'
import Live from './Live'
import Results from './Results'
import Waiting from './Waiting'

export default function Play() {
  const { session, loading } = useApp()
  const scores = useScores(session?.id)
  const s = session?.status
  const direction = useDirectionalValue(s, getStageDirection)

  if (loading) {
    return (
      <div className="min-h-[52svh] overflow-hidden rounded-3xl border border-white/15">
        <CardFlipLoader caption="DEALING SESSION…" subcaption="Syncing live tables & standings" />
      </div>
    )
  }

  const isPlayable = s === 'closed' || s === 'done' || ['round1', 'round2', 'round3', 'playoff', 'final'].includes(s)
  if (!isPlayable) return <Navigate to="/" replace />

  return (
    <AnimatePresence mode="wait" custom={direction}>
      <motion.div
        key={`${session?.id ?? 'session'}-${s}`}
        custom={direction}
        variants={directionalSheetVariants}
        initial="enter"
        animate="center"
        exit="exit"
      >
        {s === 'closed' && <Waiting />}
        {['round1', 'round2', 'round3', 'playoff', 'final'].includes(s) && <Live scores={scores} />}
        {s === 'done' && <Results scores={scores} />}
      </motion.div>
    </AnimatePresence>
  )
}

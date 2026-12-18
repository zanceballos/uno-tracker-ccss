import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { cardDeal, editorialWipe } from '../lib/motion'
import { XIcon } from './Icons'

export default function Modal({ title, onClose, maxWidth = 'max-w-md', children }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: 'none' }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 18, scale: 0.965 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.97 }}
        transition={cardDeal}
        className={`uno-panel-yellow relative max-h-[88svh] w-full ${maxWidth} overflow-y-auto rounded-2xl p-5 text-white sm:p-6`}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-dashed border-white/20 pb-3">
          {title && <h2 className="font-display text-2xl font-bold text-white">{title}</h2>}
          <motion.button
            type="button"
            aria-label="Close dialog"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.94 }}
            transition={editorialWipe}
            onClick={onClose}
            className="ml-auto inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-uno-elevated text-ink-muted hover:border-white hover:text-white"
          >
            <XIcon className="size-4" />
          </motion.button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  )
}

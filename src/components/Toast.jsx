import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cardSnap, editorialWipe } from '../lib/motion'
import { SparkleIcon, XIcon } from './Icons'

/**
 * Tactile notification toast & slide-down top-sheet alert banner.
 * Automatically elevates mid-game auto-promotion / finalist alerts into a crisp
 * slide-down top-sheet banner so busy volunteers never miss a promotion!
 */
export default function Toast({ message, onClose, duration = 4000 }) {
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    if (!message) return
    const isPromotion = /auto-promoted|promoted/i.test(message)
    const t = setTimeout(() => close.current(), isPromotion ? Math.max(duration, 5800) : duration)
    return () => clearTimeout(t)
  }, [message, duration])

  const isError = Boolean(message && /could not|wrong|error|full|need|first/i.test(message))
  const isPromotion = Boolean(message && /auto-promoted|promoted/i.test(message))

  return (
    <AnimatePresence>
      {message && isPromotion && (
        <motion.div
          key={`promo-${message}`}
          role="status"
          initial={{ y: -64, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -56, opacity: 0 }}
          transition={editorialWipe}
          className="fixed inset-x-4 top-20 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border-2 border-uno-black bg-uno-yellow px-4 py-3.5 text-sm font-bold text-uno-black shadow-[5px_5px_0_0_#FFFFFF]"
        >
          <span className="inline-grid size-8 shrink-0 place-items-center rounded-xl border border-uno-black bg-uno-black text-uno-yellow">
            <SparkleIcon className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="block font-mono text-[10px] font-extrabold uppercase tracking-[0.14em] text-uno-black/75">
              AUTO-PROMOTION · GRAND FINAL UPDATED
            </span>
            <p className="mt-0.5 leading-snug">{message}</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss promotion alert"
            onClick={onClose}
            className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-uno-black/25 text-uno-black hover:bg-uno-black hover:text-white"
          >
            <XIcon className="size-4" />
          </button>
        </motion.div>
      )}

      {message && !isPromotion && (
        <motion.div
          key={`toast-${message}`}
          role="status"
          initial={{ y: 24, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 16, opacity: 0, scale: 0.97 }}
          transition={cardSnap}
          className={`fixed inset-x-4 bottom-20 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border-2 border-white bg-uno-black px-4 py-3 text-sm font-semibold text-white md:bottom-5 ${
            isError ? 'shadow-[4px_4px_0_0_#ED1C24]' : 'shadow-[4px_4px_0_0_#00A651]'
          }`}
        >
          <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${isError ? 'bg-uno-red' : 'bg-uno-green'}`} />
          <span className="flex-1">{message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={onClose}
            className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-white/10 hover:text-white"
          >
            <XIcon className="size-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

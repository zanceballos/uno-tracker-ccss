import { useEffect, useRef } from 'react'
import { XIcon } from './Icons'

export default function Toast({ message, onClose, duration = 4000 }) {
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => close.current(), duration)
    return () => clearTimeout(t)
  }, [message, duration])

  if (!message) return null
  const isError = /could not|wrong|error|full|need|first/i.test(message)

  return (
    <div
      role="status"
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
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { ConfirmContext } from '../context'
import Button from './Button'
import { AlertIcon } from './Icons'

export default function ConfirmProvider({ children }) {
  const [req, setReq] = useState(null)
  const [typed, setTyped] = useState('')

  const confirm = useCallback((message, opts = {}) => new Promise((resolve) => {
    setTyped('')
    setReq({ message, ...opts, resolve })
  }), [])

  const close = (v) => {
    req?.resolve(v)
    setReq(null)
  }

  useEffect(() => {
    if (!req) return
    const esc = (e) => { if (e.key === 'Escape') { req.resolve(false); setReq(null) } }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [req])

  const locked = Boolean(req?.confirmText && typed !== req.confirmText)

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {req && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
          onClick={() => close(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cfm-title"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-2xl p-6 text-white ${req.danger ? 'uno-panel-red' : 'uno-panel-yellow'}`}
          >
            <div className="flex items-start gap-3">
              {req.danger && (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-uno-red bg-uno-red/20 text-uno-red">
                  <AlertIcon className="size-5" />
                </span>
              )}
              <div>
                <h2 id="cfm-title" className="font-display text-2xl font-bold text-white">
                  {req.title ?? 'Are you sure?'}
                </h2>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                  {req.message}
                </p>
              </div>
            </div>

            {req.confirmText && (
              <label className="mt-4 block font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Type <span className="text-white">{req.confirmText}</span> to confirm
                <input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoFocus
                  className="mt-1.5 h-10 w-full rounded-xl border border-white/25 bg-uno-black px-3.5 text-sm font-bold text-white focus:border-uno-yellow focus:outline-none"
                />
              </label>
            )}

            <div className="mt-5 flex gap-2.5 border-t border-dashed border-white/15 pt-4">
              <Button variant="ghost" className="flex-1" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                variant={req.danger ? 'solid' : 'yellow'}
                className="flex-1"
                disabled={locked}
                onClick={() => close(true)}
              >
                {req.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

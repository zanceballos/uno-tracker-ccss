import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import useOnline from '../../hooks/useOnline'
import { MotionPrefContext } from './motionContext'

const REDUCE_MOTION_KEY = 'uno-reduce-motion'

function readOsReduced() {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function readStoredReduceMotion() {
  try {
    return localStorage.getItem(REDUCE_MOTION_KEY) === 'on'
  } catch {
    return false
  }
}

/**
 * Global Framer Motion configuration & accessibility provider.
 *
 * - Wraps the entire app in `<MotionConfig reducedMotion={reduced ? 'always' : 'user'}>`
 * - Exposes a persistent "Reduce Motion" toggle for older Community Centre laptops
 * - Tracks live Firestore write/sync activity to drive the top-nav `<SyncStatusPill>`
 */
export default function MotionProvider({ children }) {
  const online = useOnline()
  const [osReduced, setOsReduced] = useState(readOsReduced)
  const [userOverride, setUserOverride] = useState(readStoredReduceMotion)
  const [pendingWrites, setPendingWrites] = useState(0)
  const [justSaved, setJustSaved] = useState(false)
  const savedTimerRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setOsReduced(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => () => {
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current)
  }, [])

  const setReducedMotion = useCallback((next) => {
    const enabled = Boolean(next)
    setUserOverride(enabled)
    try {
      localStorage.setItem(REDUCE_MOTION_KEY, enabled ? 'on' : 'off')
      window.dispatchEvent(new CustomEvent('uno-motion-pref-change', { detail: { reduced: enabled } }))
    } catch {
      /* ignore storage errors */
    }
  }, [])

  const toggleReducedMotion = useCallback(() => {
    setReducedMotion(!userOverride)
  }, [userOverride, setReducedMotion])

  const pulseSynced = useCallback(() => {
    setJustSaved(true)
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current)
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 1800)
  }, [])

  const trackSync = useCallback((promise) => {
    setPendingWrites((c) => c + 1)
    return Promise.resolve(promise)
      .then((res) => {
        pulseSynced()
        return res
      })
      .finally(() => {
        setPendingWrites((c) => Math.max(0, c - 1))
      })
  }, [pulseSynced])

  const reduced = userOverride || osReduced
  const syncStatus = !online
    ? 'offline'
    : pendingWrites > 0
      ? 'saving'
      : justSaved
        ? 'saved'
        : 'synced'

  const value = useMemo(
    () => ({
      reduced,
      userOverride,
      osReduced,
      setReducedMotion,
      toggleReducedMotion,
      syncStatus,
      trackSync,
      pulseSynced,
    }),
    [reduced, userOverride, osReduced, setReducedMotion, toggleReducedMotion, syncStatus, trackSync, pulseSynced],
  )

  return (
    <MotionPrefContext.Provider value={value}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>
        {children}
      </MotionConfig>
    </MotionPrefContext.Provider>
  )
}

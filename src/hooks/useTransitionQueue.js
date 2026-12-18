import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_EVENT_DURATIONS,
  ORGANISER_RIBBON_MS,
  flattenEventChain,
} from '../lib/transitionEvents'

/**
 * Firestore-synced, deduplicated FIFO queue for Stage & Round Transition Alerts ("Broadcast Stingers").
 *
 * - Seeds `lastSeenId` on initial page load so refreshing Projector or Admin never replays stale alerts.
 * - Queues rapid back-to-back events sequentially (FIFO), including chained `meta.followUp` milestones.
 * - Supports `Esc` / click-to-skip, automatic duration timers, local preview injection, and clean unmount cleanup.
 */
export default function useTransitionQueue({
  sessionId = null,
  incomingEvent = null,
  mode = 'projector', // 'projector' | 'organiser'
  reduced = false,
  onEventComplete = null,
} = {}) {
  const onCompleteRef = useRef(onEventComplete)
  const completedIdRef = useRef(null)
  useEffect(() => {
    onCompleteRef.current = onEventComplete
  })

  const notifyComplete = useCallback((finished, meta) => {
    if (!finished?.id || completedIdRef.current === finished.id) return
    completedIdRef.current = finished.id
    window.queueMicrotask(() => onCompleteRef.current?.(finished, meta))
  }, [])

  const [state, setState] = useState(() => ({
    seededSessionId: sessionId,
    lastSeenId: sessionId ? (incomingEvent?.id ?? null) : null,
    queue: [],
  }))

  // Seed or ingest live Firestore `activeTransitionEvent` purely during render-state reconciliation
  if (sessionId && state.seededSessionId !== sessionId) {
    setState({
      seededSessionId: sessionId,
      lastSeenId: incomingEvent?.id ?? null,
      queue: [],
    })
  } else if (
    sessionId &&
    incomingEvent?.id &&
    incomingEvent.id !== state.lastSeenId
  ) {
    const unpacked = flattenEventChain(incomingEvent)
    setState((prev) => ({
      ...prev,
      lastSeenId: incomingEvent.id,
      queue: unpacked.length ? [...prev.queue, ...unpacked] : prev.queue,
    }))
  }

  const current = state.queue[0] ?? null

  const computeDurationMs = useCallback(
    (ev) => {
      if (!ev) return 0
      if (mode === 'organiser') {
        return reduced ? 3200 : ORGANISER_RIBBON_MS
      }
      const raw = Number(ev.durationMs)
      const base = Number.isFinite(raw) && raw > 0
        ? raw
        : (DEFAULT_EVENT_DURATIONS[ev.type] ?? 10000)
      return reduced ? Math.min(base, 6000) : base
    },
    [mode, reduced],
  )

  const activeDurationMs = current ? computeDurationMs(current) : 0

  const dismissCurrent = useCallback(() => {
    setState((prev) => {
      if (!prev.queue.length) return prev
      const [finished, ...rest] = prev.queue
      notifyComplete(finished, { skipped: true })
      return { ...prev, queue: rest }
    })
  }, [notifyComplete])

  const clearQueue = useCallback(() => {
    setState((prev) => (prev.queue.length ? { ...prev, queue: [] } : prev))
  }, [])

  const enqueueLocal = useCallback((eventOrEvents) => {
    const items = Array.isArray(eventOrEvents)
      ? eventOrEvents.flatMap(flattenEventChain)
      : flattenEventChain(eventOrEvents)
    if (!items.length) return
    setState((prev) => ({
      ...prev,
      queue: [...prev.queue, ...items],
    }))
  }, [])

  // Auto-dismiss timer for the head of the FIFO queue
  useEffect(() => {
    if (!current || !activeDurationMs) return undefined
    const eventId = current.id
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (!prev.queue.length || prev.queue[0].id !== eventId) return prev
        const [finished, ...rest] = prev.queue
        notifyComplete(finished, { skipped: false })
        return { ...prev, queue: rest }
      })
    }, activeDurationMs)

    return () => window.clearTimeout(timer)
  }, [current, activeDurationMs, notifyComplete])

  // Escape key dismisses active alert cleanly
  useEffect(() => {
    if (!current) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') dismissCurrent()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, dismissCurrent])

  return {
    current,
    queueLength: state.queue.length,
    durationMs: activeDurationMs,
    dismissCurrent,
    clearQueue,
    enqueueLocal,
  }
}

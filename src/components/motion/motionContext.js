import { createContext, useContext, useState } from 'react'

export const MotionPrefContext = createContext({
  reduced: false,
  userOverride: false,
  osReduced: false,
  setReducedMotion: () => {},
  toggleReducedMotion: () => {},
  syncStatus: 'synced',
  trackSync: (promise) => promise,
  pulseSynced: () => {},
})

export function useMotionPref() {
  return useContext(MotionPrefContext)
}

/**
 * Pure React 19 helper for tracking forward (+1) / backward (-1) transition direction
 * without reading refs during render or calling setState synchronously inside an effect.
 */
export function useDirectionalValue(value, computeDirection) {
  const [state, setState] = useState(() => ({ value, direction: 1 }))
  if (state.value !== value) {
    const nextDir = computeDirection(state.value, value)
    setState({ value, direction: nextDir })
    return nextDir
  }
  return state.direction
}

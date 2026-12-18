import { useCallback, useEffect, useState } from 'react'

const KEY = 'uno-3d'

function getReducedMotion() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('uno-reduce-motion') === 'on') {
      return true
    }
  } catch { /* ignore */ }
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

let cachedWebGLQuality = null

export function detectWebGLQuality() {
  if (cachedWebGLQuality !== null) return cachedWebGLQuality
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    if (!gl) {
      cachedWebGLQuality = false
      return false
    }
    let ok = true
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    if (dbg) {
      const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '')
      if (/swiftshader|llvmpipe|software/i.test(renderer)) ok = false
    }
    // Immediately release the probe WebGL context so repeated mounts never exhaust browser context limits.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    cachedWebGLQuality = ok
    return ok
  } catch {
    cachedWebGLQuality = false
    return false
  }
}

// Persistent 3D preference that automatically degrades when reduced motion or WebGL software rendering is detected.
export default function use3DPref() {
  const [reduced, setReduced] = useState(getReducedMotion)
  const [supported] = useState(detectWebGLQuality)
  const [pref, setPref] = useState(() => {
    try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
  })

  useEffect(() => {
    const syncReduced = () => setReduced(getReducedMotion())
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
    mq?.addEventListener?.('change', syncReduced)
    window.addEventListener('uno-motion-pref-change', syncReduced)
    return () => {
      mq?.removeEventListener?.('change', syncReduced)
      window.removeEventListener('uno-motion-pref-change', syncReduced)
    }
  }, [])

  const toggle = useCallback(() => {
    setPref((v) => {
      const next = !v
      try { localStorage.setItem(KEY, next ? 'on' : 'off') } catch { /* ignore */ }
      return next
    })
  }, [])

  return {
    enabled: pref && supported && !reduced,
    pref,
    supported,
    reduced,
    toggle,
  }
}

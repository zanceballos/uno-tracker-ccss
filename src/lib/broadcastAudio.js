/**
 * Lightweight Synthesized Broadcast Audio Cues (Web Audio API — zero external MP3 files).
 *
 * - Strictly muted by default (`localStorage` key `uno-broadcast-sfx`, default `'off'`)
 * - AudioContext is created/resumed ONLY after an explicit user click on `SFX: Off / On`
 *   to fully respect browser autoplay policies.
 */

const SFX_STORAGE_KEY = 'uno-broadcast-sfx'

let sharedCtx = null

function getContext() {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor()
    } catch {
      return null
    }
  }
  if (sharedCtx.state === 'suspended') {
    try {
      Promise.resolve(sharedCtx.resume()).catch(() => {})
    } catch {
      /* ignore blocked autoplay resume */
    }
  }
  return sharedCtx
}

export function readSfxPref() {
  try {
    return localStorage.getItem(SFX_STORAGE_KEY) === 'on'
  } catch {
    return false
  }
}

export function writeSfxPref(enabled) {
  try {
    localStorage.setItem(SFX_STORAGE_KEY, enabled ? 'on' : 'off')
  } catch {
    /* ignore */
  }
  if (enabled) {
    getContext()
    playCardSnapTick(true)
  }
}

/** Soft wooden cardstock snap for 3-2-1 countdown beats & sequential card flips. */
export function playCardSnapTick(force = false) {
  if (!force && !readSfxPref()) return
  const ctx = getContext()
  if (!ctx || ctx.state !== 'running') return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(520, now)
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.048)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.11, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.06)
  } catch {
    /* ignore audio synthesis errors */
  }
}

/** Crisp accented "DEAL!" beat on final countdown step. */
export function playDealAccent(force = false) {
  if (!force && !readSfxPref()) return
  const ctx = getContext()
  if (!ctx || ctx.state !== 'running') return

  try {
    const now = ctx.currentTime
    const notes = [523.25, 783.99] // C5 -> G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const t = now + i * 0.055
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0.001, t)
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.24)
    })
  } catch {
    /* ignore audio synthesis errors */
  }
}

/** Warm two-tone broadcast chime for Round End, Finalists Locked, Grand Final, or Tiebreaker. */
export function playBroadcastChime(variant = 'warm', force = false) {
  if (!force && !readSfxPref()) return
  const ctx = getContext()
  if (!ctx || ctx.state !== 'running') return

  try {
    const now = ctx.currentTime
    const pairs = {
      warm: [523.25, 659.25],     // C5 -> E5 (gentle round complete / table done)
      triumph: [587.33, 880.0],   // D5 -> A5 (finalists locked / grand final)
      alert: [440.0, 392.0],      // A4 -> G4 (tiebreaker / withdrawal alert)
      open: [493.88, 659.25],     // B4 -> E5 (session opened / teams locked)
    }
    const freqs = pairs[variant] ?? pairs.warm

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = now + i * 0.11
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.085, start + 0.014)
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.34)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.36)
    })
  } catch {
    /* ignore audio synthesis errors */
  }
}

import { Suspense, lazy, useCallback, useState } from 'react'
import use3DPref from '../../hooks/use3DPref'
import UnoCardFallback from './UnoCardFallback'
import WebGLErrorBoundary from './WebGLErrorBoundary'

const UnoCardCanvas = lazy(() => import('./UnoCardCanvas'))

export default function UnoCardShowcase({ mode = 'hero', champion = null, forceOff = false, className = '' }) {
  const { enabled } = use3DPref()
  const [contextLost, setContextLost] = useState(false)
  const handleContextLost = useCallback(() => setContextLost(true), [])
  const fallback = <UnoCardFallback mode={mode} champion={champion} className={className} />

  if (forceOff || !enabled || contextLost) return fallback

  return (
    <WebGLErrorBoundary fallback={fallback} onError={handleContextLost}>
      <Suspense fallback={fallback}>
        <UnoCardCanvas mode={mode} champion={champion} className={className} onContextLost={handleContextLost} />
      </Suspense>
    </WebGLErrorBoundary>
  )
}

import { useCallback, useEffect, useState } from 'react'
import HallOfFameGallery from '../components/hallOfFame/HallOfFameGallery'
import usePast from '../hooks/usePast'

/**
 * Full-viewport Projector-ready 3D UNO Tournament Hall of Fame route (`/hall-of-fame`).
 */
export default function HallOfFamePage() {
  const { past } = usePast()
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  )

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      /* ignore browser fullscreen denial */
    }
  }, [])

  return (
    <main className="min-h-svh w-full bg-uno-black">
      <HallOfFameGallery
        past={past}
        fullScreen
        isBrowserFullscreen={isFullscreen}
        onToggleBrowserFullscreen={toggleFullscreen}
      />
    </main>
  )
}

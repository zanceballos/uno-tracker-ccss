import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import ChampionExhibit from './ChampionExhibit'
import CurvedCameraRig from './CurvedCameraRig'
import GalleryArchitecture from './GalleryArchitecture'
import TrackingSpotlight from './TrackingSpotlight'
import useExhibitSharedResources from './useExhibitSharedResources'
import { computeGalleryLayout } from './galleryMath'
import { createSpotlightWashTexture } from './textures'

function HallOfFameScene({
  exhibits,
  targetProgressRef,
  selectedIndex,
  autoTour,
  onActiveIndexChange,
  onSelect,
  onStopAutoTour,
}) {
  const progressRef = useRef(0)
  const dragDistanceRef = useRef(0)

  const layout = useMemo(() => computeGalleryLayout(exhibits.length), [exhibits.length])

  // Single shared spotlight wash texture disposed strictly on unmount
  const washTexture = useMemo(() => createSpotlightWashTexture(), [])
  useEffect(() => {
    return () => {
      washTexture.dispose()
    }
  }, [washTexture])

  const shared = useExhibitSharedResources(washTexture)

  return (
    <>
      <color attach="background" args={['#111111']} />
      <fog attach="fog" args={['#111111', layout.curveRadius * 0.95, layout.curveRadius * 2.5]} />

      {/* Balanced dark-museum gallery lighting: clean legibility on cards + dramatic spotlight depth */}
      <ambientLight intensity={0.62} color="#F8F8FF" />
      <hemisphereLight args={['#FFFFFF', '#181820', 0.55]} />
      <directionalLight position={[4, 8, 6]} intensity={0.42} color="#FFFDF7" />

      {/* Single shadow-casting spotlight following the focused champion */}
      <TrackingSpotlight exhibits={exhibits} layout={layout} progressRef={progressRef} />

      {/* Curved concentric gallery corridor, terrazzo floor, ceiling canopy & lighting track */}
      <GalleryArchitecture layout={layout} />

      {/* Polar-positioned UNO Champion exhibits */}
      {exhibits.map((exhibit, i) => (
        <ChampionExhibit
          key={exhibit.id}
          exhibit={exhibit}
          index={i}
          count={exhibits.length}
          layout={layout}
          shared={shared}
          progressRef={progressRef}
          dragDistanceRef={dragDistanceRef}
          selectedIndex={selectedIndex}
          onSelect={onSelect}
        />
      ))}

      {/* Damped curved camera controller */}
      <CurvedCameraRig
        count={exhibits.length}
        layout={layout}
        progressRef={progressRef}
        targetProgressRef={targetProgressRef}
        dragDistanceRef={dragDistanceRef}
        selectedIndex={selectedIndex}
        autoTour={autoTour}
        onActiveIndexChange={onActiveIndexChange}
        onSelect={onSelect}
        onStopAutoTour={onStopAutoTour}
      />
    </>
  )
}

function WebGLContextLossGuard({ onContextLost }) {
  const { gl } = useThree()

  useEffect(() => {
    const dom = gl?.domElement
    if (!dom || !onContextLost) return undefined
    const handleLost = (e) => {
      e.preventDefault()
      onContextLost()
    }
    dom.addEventListener('webglcontextlost', handleLost, false)
    return () => {
      dom.removeEventListener('webglcontextlost', handleLost, false)
    }
  }, [gl, onContextLost])

  return null
}

/**
 * Lazy-loaded React Three Fiber <Canvas> for the UNO Tournament Hall of Fame.
 * Caps DPR at [1, 1.5] for smooth framerates on older Community Centre laptops.
 */
export default function HallOfFameCanvas({
  exhibits,
  targetProgressRef,
  selectedIndex,
  autoTour,
  onActiveIndexChange,
  onSelect,
  onStopAutoTour,
  onContextLost = null,
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ fov: 48, near: 0.1, far: 140 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      onPointerMissed={() => {
        if (selectedIndex != null) onSelect(null)
      }}
      style={{ width: '100%', height: '100%', touchAction: 'pan-y' }}
    >
      <WebGLContextLossGuard onContextLost={onContextLost} />
      <HallOfFameScene
        exhibits={exhibits}
        targetProgressRef={targetProgressRef}
        selectedIndex={selectedIndex}
        autoTour={autoTour}
        onActiveIndexChange={onActiveIndexChange}
        onSelect={onSelect}
        onStopAutoTour={onStopAutoTour}
      />
    </Canvas>
  )
}

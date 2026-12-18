import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EXHIBIT_CENTER_Y, TRACK_Y, getPolarTransform } from './galleryMath'
import { getEditorialPalette } from './textures'

/**
 * Single shadow-casting museum spotlight that tracks the continuous progressRef along
 * the overhead lighting track and gently tints toward the focused champion's UNO team color.
 */
export default function TrackingSpotlight({ exhibits, layout, progressRef }) {
  const lightRef = useRef(null)
  const { scene } = useThree()

  const target = useMemo(() => new THREE.Object3D(), [])
  const warmWhite = useMemo(() => new THREE.Color('#FFFDF6'), [])
  const accentScratch = useMemo(() => new THREE.Color(), [])
  const desiredColor = useMemo(() => new THREE.Color('#FFFDF6'), [])

  useEffect(() => {
    scene.add(target)
    return () => {
      scene.remove(target)
    }
  }, [scene, target])

  useFrame((_, delta) => {
    if (!lightRef.current || exhibits.length === 0) return
    const dt = Math.min(delta, 0.05)
    const count = exhibits.length
    const progress = THREE.MathUtils.clamp(progressRef.current ?? 0, 0, Math.max(0, count - 1))

    // Lamp sits on the overhead track, aimed squarely at the focused champion exhibit
    const lampPolar = getPolarTransform(progress, count, layout.trackRadius, layout.angleStep)
    const wallPolar = getPolarTransform(progress, count, layout.wallExhibitRadius, layout.angleStep)

    lightRef.current.position.set(lampPolar.x, TRACK_Y - 0.16, lampPolar.z)
    target.position.set(wallPolar.x, EXHIBIT_CENTER_Y - 0.12, wallPolar.z)
    target.updateMatrixWorld()

    // Subtle gallery spotlight tint (24% blend of the focused team's UNO color into crisp gallery white)
    const nearest = exhibits[Math.round(progress)] ?? exhibits[0]
    const hex = getEditorialPalette(nearest?.color).primary
    accentScratch.set(hex)
    desiredColor.copy(warmWhite).lerp(accentScratch, 0.24)
    lightRef.current.color.lerp(desiredColor, 1 - Math.exp(-5 * dt))
  })

  return (
    <spotLight
      ref={lightRef}
      target={target}
      intensity={38}
      distance={18}
      angle={0.58}
      penumbra={0.8}
      decay={1.35}
      castShadow
      shadow-mapSize-width={1024}
      shadow-mapSize-height={1024}
      shadow-bias={-0.0004}
      shadow-normalBias={0.025}
      color="#FFFDF6"
    />
  )
}

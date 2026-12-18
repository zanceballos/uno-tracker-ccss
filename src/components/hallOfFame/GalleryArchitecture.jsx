import { useEffect, useMemo } from 'react'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { TRACK_Y } from './galleryMath'
import { createTerrazzoFloorTextures } from './textures'

/**
 * Bright, modern architectural museum corridor:
 * - Concentric open-ended cylinders (CURVE_RADIUS, INNER_WALL_RADIUS, WALL_HEIGHT)
 *   finished in warm matte gallery plaster (#FAF8F2 / #F2EFE9) with floor & ceiling trim.
 * - Circular terrazzo/stone floor with MeshReflectorMaterial for soft, low-noise reflections.
 * - Curved ceiling canopy with soft architectural skylight cove ring.
 * - TubeGeometry overhead lighting track at CURVE_RADIUS - 2.25.
 */
export default function GalleryArchitecture({ layout }) {
  const { curveRadius, innerWallRadius, wallHeight, trackRadius } = layout

  const terrazzo = useMemo(() => {
    const repeat = Math.max(8, Math.round(curveRadius * 0.72))
    return createTerrazzoFloorTextures(repeat)
  }, [curveRadius])

  const resources = useMemo(() => {
    const outerSegs = Math.max(96, Math.round(curveRadius * 7))
    const innerSegs = 64

    // Concentric open-ended cylinders
    const outerWallGeo = new THREE.CylinderGeometry(curveRadius, curveRadius, wallHeight, outerSegs, 1, true)
    const innerWallGeo = new THREE.CylinderGeometry(innerWallRadius, innerWallRadius, wallHeight, innerSegs, 1, true)

    // Architectural baseboard & ceiling crown trim + crisp shadow-reveal bands
    const outerBaseTrimGeo = new THREE.CylinderGeometry(curveRadius - 0.03, curveRadius - 0.03, 0.14, outerSegs, 1, true)
    const outerBaseRevealGeo = new THREE.CylinderGeometry(curveRadius - 0.015, curveRadius - 0.015, 0.025, outerSegs, 1, true)
    const outerTopTrimGeo = new THREE.CylinderGeometry(curveRadius - 0.035, curveRadius - 0.035, 0.12, outerSegs, 1, true)

    const innerBaseTrimGeo = new THREE.CylinderGeometry(innerWallRadius + 0.03, innerWallRadius + 0.03, 0.14, innerSegs, 1, true)
    const innerTopTrimGeo = new THREE.CylinderGeometry(innerWallRadius + 0.035, innerWallRadius + 0.035, 0.12, innerSegs, 1, true)

    // Circular floor & annular curved ceiling canopy
    const floorGeo = new THREE.CircleGeometry(curveRadius + 0.35, outerSegs)
    const ceilingGeo = new THREE.RingGeometry(innerWallRadius - 0.05, curveRadius + 0.15, outerSegs, 1)
    const skylightCoveGeo = new THREE.RingGeometry(innerWallRadius + 0.35, innerWallRadius + 1.05, innerSegs, 1)

    // Overhead lighting track via TubeGeometry at CURVE_RADIUS - 2.25
    const trackPoints = []
    const trackSamples = 64
    for (let i = 0; i < trackSamples; i++) {
      const a = (i / trackSamples) * Math.PI * 2
      trackPoints.push(new THREE.Vector3(Math.sin(a) * trackRadius, TRACK_Y, -Math.cos(a) * trackRadius))
    }
    const trackCurve = new THREE.CatmullRomCurve3(trackPoints, true)
    const trackTubeGeo = new THREE.TubeGeometry(trackCurve, 128, 0.042, 10, true)

    // Minimalist suspension rod geometry shared across anchor posts
    const rodHeight = Math.max(0.1, wallHeight - TRACK_Y)
    const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, rodHeight, 8)

    // Dark matte architectural gallery materials tuned to match Black UNO (#111111 / #1A1A1E)
    const outerPlasterMat = new THREE.MeshStandardMaterial({
      color: '#19191F',
      roughness: 0.9,
      metalness: 0.04,
      side: THREE.BackSide,
    })

    const innerPlasterMat = new THREE.MeshStandardMaterial({
      color: '#141419',
      roughness: 0.9,
      metalness: 0.04,
      side: THREE.FrontSide,
    })

    const trimOuterMat = new THREE.MeshStandardMaterial({
      color: '#25252D',
      roughness: 0.68,
      metalness: 0.16,
      side: THREE.BackSide,
    })

    const trimInnerMat = new THREE.MeshStandardMaterial({
      color: '#23232A',
      roughness: 0.68,
      metalness: 0.16,
      side: THREE.FrontSide,
    })

    const shadowRevealOuterMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: '#FFFFFF',
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22,
      side: THREE.BackSide,
    })

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: '#121216',
      roughness: 0.92,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })

    const skylightMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    })

    const trackMat = new THREE.MeshStandardMaterial({
      color: '#2E2E37',
      roughness: 0.35,
      metalness: 0.62,
    })

    const rodMat = new THREE.MeshStandardMaterial({
      color: '#34343E',
      roughness: 0.45,
      metalness: 0.55,
    })

    return {
      geometries: {
        outerWallGeo,
        innerWallGeo,
        outerBaseTrimGeo,
        outerBaseRevealGeo,
        outerTopTrimGeo,
        innerBaseTrimGeo,
        innerTopTrimGeo,
        floorGeo,
        ceilingGeo,
        skylightCoveGeo,
        trackTubeGeo,
        rodGeo,
      },
      materials: {
        outerPlasterMat,
        innerPlasterMat,
        trimOuterMat,
        trimInnerMat,
        shadowRevealOuterMat,
        ceilingMat,
        skylightMat,
        trackMat,
        rodMat,
      },
      rodHeight,
    }
  }, [curveRadius, innerWallRadius, wallHeight, trackRadius])

  // Strict disposal of all procedural geometries, materials, and terrazzo textures
  useEffect(() => {
    return () => {
      Object.values(resources.geometries).forEach((g) => g.dispose())
      Object.values(resources.materials).forEach((m) => m.dispose())
    }
  }, [resources])

  useEffect(() => {
    return () => {
      terrazzo.colorMap.dispose()
      terrazzo.roughnessMap.dispose()
    }
  }, [terrazzo])

  // Ceiling suspension hangers around the track ring
  const hangers = useMemo(() => {
    const count = 16
    const items = []
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      items.push([Math.sin(a) * trackRadius, TRACK_Y + resources.rodHeight / 2, -Math.cos(a) * trackRadius])
    }
    return items
  }, [trackRadius, resources.rodHeight])

  const { geometries: g, materials: m } = resources

  return (
    <group name="gallery-architecture">
      {/* Outer gallery plaster cylinder */}
      <mesh
        geometry={g.outerWallGeo}
        material={m.outerPlasterMat}
        position={[0, wallHeight / 2, 0]}
        receiveShadow
      />

      {/* Inner core gallery plaster cylinder */}
      <mesh
        geometry={g.innerWallGeo}
        material={m.innerPlasterMat}
        position={[0, wallHeight / 2, 0]}
        receiveShadow
      />

      {/* Architectural baseboard & cornice trim (outer wall) */}
      <mesh geometry={g.outerBaseTrimGeo} material={m.trimOuterMat} position={[0, 0.07, 0]} />
      <mesh geometry={g.outerBaseRevealGeo} material={m.shadowRevealOuterMat} position={[0, 0.15, 0]} />
      <mesh geometry={g.outerTopTrimGeo} material={m.trimOuterMat} position={[0, wallHeight - 0.06, 0]} />

      {/* Architectural baseboard & cornice trim (inner core wall) */}
      <mesh geometry={g.innerBaseTrimGeo} material={m.trimInnerMat} position={[0, 0.07, 0]} />
      <mesh geometry={g.innerTopTrimGeo} material={m.trimInnerMat} position={[0, wallHeight - 0.06, 0]} />

      {/* Circular terrazzo / stone floor with soft low-noise reflections */}
      <mesh
        geometry={g.floorGeo}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      >
        <MeshReflectorMaterial
          blur={[320, 110]}
          resolution={512}
          mixBlur={0.86}
          mixStrength={0.78}
          roughness={0.58}
          metalness={0.16}
          depthScale={0.42}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.35}
          mirror={0.32}
          color="#17171C"
          map={terrazzo.colorMap}
          roughnessMap={terrazzo.roughnessMap}
        />
      </mesh>

      {/* Curved annular ceiling canopy */}
      <mesh
        geometry={g.ceilingGeo}
        material={m.ceilingMat}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, wallHeight, 0]}
      />

      {/* Soft recessed daylight cove strip along inner ceiling ring */}
      <mesh
        geometry={g.skylightCoveGeo}
        material={m.skylightMat}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, wallHeight - 0.015, 0]}
      />

      {/* Overhead TubeGeometry lighting track at CURVE_RADIUS - 2.25 */}
      <mesh geometry={g.trackTubeGeo} material={m.trackMat} />

      {/* Minimalist track suspension rods */}
      {hangers.map((pos, idx) => (
        <mesh key={idx} geometry={g.rodGeo} material={m.rodMat} position={pos} />
      ))}
    </group>
  )
}

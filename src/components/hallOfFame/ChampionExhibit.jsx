import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  EXHIBIT_CENTER_Y,
  FRAME_HEIGHT,
  FRAME_WIDTH,
  PLAQUE_Y,
  TRACK_INSET,
  TRACK_Y,
  getPolarTransform,
} from './galleryMath'
import {
  createChampionPosterTexture,
  createPlaqueTexture,
  getEditorialPalette,
} from './textures'

/**
 * Individual UNO Champion Exhibit mounted along the outer curved wall.
 */
export default function ChampionExhibit({
  exhibit,
  index,
  count,
  layout,
  shared,
  progressRef,
  dragDistanceRef,
  selectedIndex,
  onSelect,
}) {
  const frameGroupRef = useRef(null)
  const washMatRef = useRef(null)
  const lensMatRef = useRef(null)

  const [hovered, setHovered] = useState(false)
  const [fontsVersion, setFontsVersion] = useState(0)
  const [photoImage, setPhotoImage] = useState(null)

  // Re-render procedural CanvasTextures once web fonts finish loading
  useEffect(() => {
    let active = true
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (active) setFontsVersion((v) => v + 1)
        })
        .catch(() => {})
    }
    return () => {
      active = false
    }
  }, [])

  // Optional uploaded champion photo fallback loader
  useEffect(() => {
    if (!exhibit.photoUrl) {
      return undefined
    }
    let active = true
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (active) setPhotoImage(img)
    }
    img.onerror = () => {
      if (active) setPhotoImage(null)
    }
    img.src = exhibit.photoUrl
    return () => {
      active = false
    }
  }, [exhibit.photoUrl])

  // Procedural 4:5 Champion Poster CanvasTexture (strictly disposed)
  const posterTexture = useMemo(() => {
    const img = exhibit.photoUrl ? photoImage : null
    return createChampionPosterTexture(exhibit, img)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exhibit, photoImage, fontsVersion])

  // Procedural Museum Wall Plaque CanvasTexture (strictly disposed)
  const plaqueTexture = useMemo(() => {
    return createPlaqueTexture(exhibit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exhibit, fontsVersion])

  // Per-exhibit materials that bind the procedural textures + subtle glass sheen (clearcoat)
  const posterMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      map: posterTexture,
      roughness: 0.26,
      metalness: 0.0,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      reflectivity: 0.65,
    })
  }, [posterTexture])

  const plaqueMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      map: plaqueTexture,
      roughness: 0.68,
      metalness: 0.02,
    })
  }, [plaqueTexture])

  const washColor = useMemo(() => {
    const base = new THREE.Color('#FFFFFF')
    const accent = new THREE.Color(getEditorialPalette(exhibit.color).primary)
    return base.lerp(accent, 0.42)
  }, [exhibit.color])

  const washMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      map: shared.washTexture,
      color: washColor,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  }, [shared.washTexture, washColor])

  const lensMaterial = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: '#FFF9E8',
    })
  }, [])

  // Strict disposal of per-exhibit textures and materials on unmount or update
  useEffect(() => {
    return () => {
      posterTexture.dispose()
    }
  }, [posterTexture])

  useEffect(() => {
    return () => {
      plaqueTexture.dispose()
    }
  }, [plaqueTexture])

  useEffect(() => {
    return () => {
      posterMaterial.dispose()
    }
  }, [posterMaterial])

  useEffect(() => {
    return () => {
      plaqueMaterial.dispose()
    }
  }, [plaqueMaterial])

  useEffect(() => {
    return () => {
      washMaterial.dispose()
    }
  }, [washMaterial])

  useEffect(() => {
    return () => {
      lensMaterial.dispose()
    }
  }, [lensMaterial])

  // Reset cursor if unmounted while hovered
  useEffect(() => {
    return () => {
      if (hovered && typeof document !== 'undefined') {
        document.body.style.cursor = ''
      }
    }
  }, [hovered])

  const polar = useMemo(
    () => getPolarTransform(index, count, layout.wallExhibitRadius, layout.angleStep),
    [index, count, layout.wallExhibitRadius, layout.angleStep],
  )

  // Damped z-pop & scale on hover, active focus, or selection
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const dist = Math.abs((progressRef?.current ?? 0) - index)
    const focusProximity = Math.max(0, 1 - dist * 1.15)
    const isSelected = selectedIndex === index

    const targetZ = isSelected
      ? 0.22
      : hovered
        ? 0.16
        : 0.05 + focusProximity * 0.08
    const targetScale = isSelected
      ? 1.045
      : hovered
        ? 1.032
        : 1 + focusProximity * 0.018

    if (frameGroupRef.current) {
      frameGroupRef.current.position.z = THREE.MathUtils.damp(
        frameGroupRef.current.position.z,
        targetZ,
        7.5,
        dt,
      )
      const nextScale = THREE.MathUtils.damp(
        frameGroupRef.current.scale.x,
        targetScale,
        7.5,
        dt,
      )
      frameGroupRef.current.scale.setScalar(nextScale)
    }

    if (washMatRef.current) {
      const targetOpacity = isSelected ? 0.44 : hovered ? 0.36 : 0.14 + focusProximity * 0.2
      washMatRef.current.opacity = THREE.MathUtils.damp(
        washMatRef.current.opacity,
        targetOpacity,
        6,
        dt,
      )
    }

    if (lensMatRef.current) {
      const lum = isSelected || focusProximity > 0.6 ? 1.0 : 0.78
      lensMatRef.current.color.setRGB(lum, lum * 0.97, lum * 0.9)
    }
  })

  const { geometries: g, materials: m } = shared
  const lampLocalZ = TRACK_INSET - 0.05
  const lampAimPitch = Math.atan2(lampLocalZ, TRACK_Y - EXHIBIT_CENTER_Y)

  const handlePointerOver = (e) => {
    e.stopPropagation()
    setHovered(true)
    if (typeof document !== 'undefined') document.body.style.cursor = 'pointer'
  }

  const handlePointerOut = (e) => {
    e.stopPropagation()
    setHovered(false)
    if (typeof document !== 'undefined') document.body.style.cursor = ''
  }

  const handleClick = (e) => {
    e.stopPropagation()
    // Ignore pointer releases that were actually horizontal drags
    if (dragDistanceRef && dragDistanceRef.current > 8) return
    onSelect(index)
  }

  return (
    <group
      position={[polar.x, 0, polar.z]}
      rotation={[0, polar.rotationY, 0]}
      name={`exhibit-${exhibit.id}`}
    >
      {/* Overhead track lamp aligned with TubeGeometry lighting track */}
      <group position={[0, TRACK_Y, lampLocalZ]}>
        <mesh geometry={g.lampStemGeo} material={m.lampHousingMat} position={[0, -0.09, 0]} />
        <group position={[0, -0.2, 0]} rotation={[lampAimPitch, 0, 0]}>
          <mesh geometry={g.lampCanGeo} material={m.lampHousingMat} />
          <mesh
            geometry={g.lampLensGeo}
            material={lensMaterial}
            ref={(mesh) => {
              if (mesh) lensMatRef.current = mesh.material
            }}
            position={[0, -0.121, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        </group>
      </group>

      {/* Soft spotlight wash plane cast onto the gallery wall */}
      <mesh
        geometry={g.washGeo}
        material={washMaterial}
        ref={(mesh) => {
          if (mesh) washMatRef.current = mesh.material
        }}
        position={[0, EXHIBIT_CENTER_Y + 0.14, 0.015]}
      />

      {/* Recessed architectural wall alcove */}
      <group position={[0, EXHIBIT_CENTER_Y, 0.02]}>
        <mesh geometry={g.alcoveBackGeo} material={m.alcoveBackMat} receiveShadow />
        <mesh
          geometry={g.alcoveBorderHGeo}
          material={m.alcoveTrimMat}
          position={[0, (FRAME_HEIGHT + 0.52) / 2, 0.035]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={g.alcoveBorderHGeo}
          material={m.alcoveTrimMat}
          position={[0, -(FRAME_HEIGHT + 0.52) / 2, 0.035]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={g.alcoveBorderVGeo}
          material={m.alcoveTrimMat}
          position={[-(FRAME_WIDTH + 0.52) / 2, 0, 0.035]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={g.alcoveBorderVGeo}
          material={m.alcoveTrimMat}
          position={[(FRAME_WIDTH + 0.52) / 2, 0, 0.035]}
          castShadow
          receiveShadow
        />
      </group>

      {/* Framed 4:5 Commemorative Champion Card/Poster with damped hover/focus z-pop & scale */}
      <group
        ref={frameGroupRef}
        position={[0, EXHIBIT_CENTER_Y, 0.06]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {/* Crisp dark-ink frame (#18181B) */}
        <mesh
          geometry={g.frameOuterGeo}
          material={m.darkInkFrameMat}
          castShadow
          receiveShadow
        />

        {/* Subtle warm-paper inner mat border */}
        <mesh
          geometry={g.frameMatBoardGeo}
          material={m.matBoardMat}
          position={[0, 0, 0.039]}
        />

        {/* 4:5 Champion Poster with clearcoat museum glass sheen */}
        <mesh
          geometry={g.posterGeo}
          material={posterMaterial}
          position={[0, 0, 0.043]}
        />
      </group>

      {/* Canvas-rendered museum wall plaque underneath */}
      <group
        position={[0, PLAQUE_Y, 0.045]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <mesh
          geometry={g.plaqueBackGeo}
          material={m.darkInkFrameMat}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={g.plaqueFaceGeo}
          material={plaqueMaterial}
          position={[0, 0, 0.017]}
        />
      </group>
    </group>
  )
}

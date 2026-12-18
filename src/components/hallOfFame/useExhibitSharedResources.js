import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { FRAME_HEIGHT, FRAME_WIDTH } from './galleryMath'

/**
 * Shared geometries & static materials created once by the parent scene
 * so all exhibits reuse GPU buffers and dispose strictly on unmount.
 */
export default function useExhibitSharedResources(washTexture) {
  const shared = useMemo(() => {
    // Recessed architectural wall alcove surround
    const alcoveBackGeo = new THREE.PlaneGeometry(FRAME_WIDTH + 0.52, FRAME_HEIGHT + 0.52)
    const alcoveBorderHGeo = new THREE.BoxGeometry(FRAME_WIDTH + 0.58, 0.055, 0.08)
    const alcoveBorderVGeo = new THREE.BoxGeometry(0.055, FRAME_HEIGHT + 0.58, 0.08)

    // Framed 4:5 poster assembly
    const frameOuterGeo = new THREE.BoxGeometry(FRAME_WIDTH + 0.14, FRAME_HEIGHT + 0.14, 0.075)
    const frameMatBoardGeo = new THREE.PlaneGeometry(FRAME_WIDTH + 0.05, FRAME_HEIGHT + 0.05)
    const posterGeo = new THREE.PlaneGeometry(FRAME_WIDTH, FRAME_HEIGHT)

    // Soft spotlight wash plane behind exhibit
    const washGeo = new THREE.PlaneGeometry(3.2, 4.35)

    // Museum wall plaque below poster
    const plaqueBackGeo = new THREE.BoxGeometry(1.18, 0.42, 0.03)
    const plaqueFaceGeo = new THREE.PlaneGeometry(1.14, 0.39)

    // Overhead track lamp fixture parts
    const lampStemGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8)
    const lampCanGeo = new THREE.CylinderGeometry(0.062, 0.074, 0.24, 14)
    const lampLensGeo = new THREE.CircleGeometry(0.064, 14)

    // Static dark-gallery materials matching Black UNO aesthetic
    const alcoveBackMat = new THREE.MeshStandardMaterial({
      color: '#101014',
      roughness: 0.92,
      metalness: 0.05,
    })
    const alcoveTrimMat = new THREE.MeshStandardMaterial({
      color: '#2B2B34',
      roughness: 0.52,
      metalness: 0.28,
    })
    const darkInkFrameMat = new THREE.MeshStandardMaterial({
      color: '#0D0D10',
      roughness: 0.34,
      metalness: 0.35,
    })
    const matBoardMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.55,
      metalness: 0.05,
    })
    const lampHousingMat = new THREE.MeshStandardMaterial({
      color: '#25252D',
      roughness: 0.38,
      metalness: 0.58,
    })

    return {
      geometries: {
        alcoveBackGeo,
        alcoveBorderHGeo,
        alcoveBorderVGeo,
        frameOuterGeo,
        frameMatBoardGeo,
        posterGeo,
        washGeo,
        plaqueBackGeo,
        plaqueFaceGeo,
        lampStemGeo,
        lampCanGeo,
        lampLensGeo,
      },
      materials: {
        alcoveBackMat,
        alcoveTrimMat,
        darkInkFrameMat,
        matBoardMat,
        lampHousingMat,
      },
      washTexture,
    }
  }, [washTexture])

  useEffect(() => {
    return () => {
      Object.values(shared.geometries).forEach((g) => g.dispose())
      Object.values(shared.materials).forEach((m) => m.dispose())
    }
  }, [shared])

  return shared
}

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CAMERA_EYE_Y, EXHIBIT_CENTER_Y, getPolarTransform } from './galleryMath'

const AUTO_TOUR_DWELL_SECONDS = 3.6
const AUTO_TOUR_GLIDE_SECONDS = 1.6

/**
 * Ref-based damped curved gallery camera rig:
 * - Horizontal-only wheel/trackpad navigation (preserves vertical page scrolling)
 * - Horizontal pointer drag + Left/Right keyboard navigation
 * - Magnetic snapping to nearest exhibit when idle
 * - Subtle pointer parallax
 * - Projector Auto-Tour gentle dwell & glide loop
 * - Smooth zoom-in with desktop tangent offset to frame the selected exhibit cleanly
 *   beside the right-side Framer Motion detail modal
 */
export default function CurvedCameraRig({
  count,
  layout,
  progressRef,
  targetProgressRef,
  dragDistanceRef,
  selectedIndex,
  autoTour,
  onActiveIndexChange,
  onSelect,
  onStopAutoTour,
}) {
  const { camera, gl, size } = useThree()

  const isDraggingRef = useRef(false)
  const pointerStartRef = useRef({ x: 0, y: 0 })
  const lastPointerXRef = useRef(0)
  const pointerNormRef = useRef({ x: 0, y: 0 })
  const dampedParallaxRef = useRef({ x: 0, y: 0 })
  const lastInputTimeRef = useRef(0)
  const zoomBlendRef = useRef(0)
  const reportedIndexRef = useRef(0)

  // Auto-tour phase tracking
  const tourClockRef = useRef(0)
  const tourFromRef = useRef(0)
  const tourToRef = useRef(0)
  const tourActivePrevRef = useRef(false)

  // Scratch vectors stored in refs to avoid per-frame allocations while respecting React immutability
  const desiredPosRef = useRef(new THREE.Vector3())
  const desiredLookRef = useRef(new THREE.Vector3())
  const currentPosRef = useRef(new THREE.Vector3())
  const currentLookRef = useRef(new THREE.Vector3())
  const initializedRef = useRef(false)

  // Clamp progress when count shrinks
  useEffect(() => {
    const maxIdx = Math.max(0, count - 1)
    targetProgressRef.current = THREE.MathUtils.clamp(targetProgressRef.current, 0, maxIdx)
    progressRef.current = THREE.MathUtils.clamp(progressRef.current, 0, maxIdx)
  }, [count, progressRef, targetProgressRef])

  // Sync camera target immediately when user selects an exhibit
  useEffect(() => {
    if (selectedIndex != null && count > 0) {
      targetProgressRef.current = THREE.MathUtils.clamp(selectedIndex, 0, count - 1)
    }
  }, [selectedIndex, count, targetProgressRef])

  // DOM listeners: horizontal-only wheel, pointer drag, parallax, and Left/Right keyboard
  useEffect(() => {
    const dom = gl.domElement
    if (!dom) return undefined

    const maxIdx = Math.max(0, count - 1)
    const markInput = () => {
      lastInputTimeRef.current = performance.now()
    }

    const onWheel = (e) => {
      // Preserve vertical page scroll: only intercept when horizontal intent dominates or Shift is held
      const absX = Math.abs(e.deltaX)
      const absY = Math.abs(e.deltaY)
      const isHorizontal = absX > absY * 1.15 || (e.shiftKey && absY > 0)
      if (!isHorizontal) return

      e.preventDefault()
      if (count <= 1) return

      if (autoTour) onStopAutoTour?.()
      const delta = absX >= absY ? e.deltaX : e.deltaY
      const next = THREE.MathUtils.clamp(
        targetProgressRef.current + delta * 0.0032,
        0,
        maxIdx,
      )
      targetProgressRef.current = next
      markInput()
    }

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      isDraggingRef.current = true
      pointerStartRef.current = { x: e.clientX, y: e.clientY }
      lastPointerXRef.current = e.clientX
      dragDistanceRef.current = 0
      markInput()
    }

    const onPointerMove = (e) => {
      const rect = dom.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        pointerNormRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        pointerNormRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      }

      if (!isDraggingRef.current || count <= 1) return
      const dx = e.clientX - lastPointerXRef.current
      lastPointerXRef.current = e.clientX
      dragDistanceRef.current = Math.hypot(
        e.clientX - pointerStartRef.current.x,
        e.clientY - pointerStartRef.current.y,
      )

      if (dragDistanceRef.current > 4 && autoTour) {
        onStopAutoTour?.()
      }

      // Dragging left moves forward to the right-side exhibit
      const sensitivity = Math.max(240, rect.width * 0.32)
      targetProgressRef.current = THREE.MathUtils.clamp(
        targetProgressRef.current - dx / sensitivity,
        0,
        maxIdx,
      )
      markInput()
    }

    const onPointerUp = () => {
      if (!isDraggingRef.current) return
      isDraggingRef.current = false
      markInput()
      // Reset dragDistance on next microtask so click handler sees it first
      window.setTimeout(() => {
        dragDistanceRef.current = 0
      }, 40)
    }

    const onPointerLeave = () => {
      pointerNormRef.current.x = 0
      pointerNormRef.current.y = 0
      if (isDraggingRef.current) {
        isDraggingRef.current = false
        markInput()
      }
    }

    const onKeyDown = (e) => {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) {
        return
      }
      if (e.key === 'Escape' && selectedIndex != null) {
        e.preventDefault()
        onSelect?.(null)
        return
      }
      if (count <= 1) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        if (autoTour) onStopAutoTour?.()
        const step = e.key === 'ArrowRight' ? 1 : -1
        const baseIdx =
          selectedIndex != null ? selectedIndex : Math.round(targetProgressRef.current)
        const nextIdx = THREE.MathUtils.clamp(baseIdx + step, 0, maxIdx)
        targetProgressRef.current = nextIdx
        markInput()
        if (selectedIndex != null) {
          onSelect?.(nextIdx)
        }
      }
    }

    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    dom.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      dom.removeEventListener('wheel', onWheel)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      dom.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [
    gl,
    count,
    autoTour,
    selectedIndex,
    targetProgressRef,
    dragDistanceRef,
    onSelect,
    onStopAutoTour,
  ])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const maxIdx = Math.max(0, count - 1)
    const now = performance.now()

    // 1. Projector Auto-Tour: graceful dwell at each champion then smooth ease-in-out glide
    if (autoTour && count > 1 && selectedIndex == null) {
      if (!tourActivePrevRef.current) {
        tourActivePrevRef.current = true
        const start = THREE.MathUtils.clamp(Math.round(progressRef.current), 0, maxIdx)
        tourFromRef.current = start
        tourToRef.current = (start + 1) % count
        tourClockRef.current = AUTO_TOUR_DWELL_SECONDS * 0.65 // start moving gently soon after toggle
      }

      tourClockRef.current += dt
      const cycle = AUTO_TOUR_DWELL_SECONDS + AUTO_TOUR_GLIDE_SECONDS
      if (tourClockRef.current >= cycle) {
        tourClockRef.current -= cycle
        tourFromRef.current = tourToRef.current
        tourToRef.current = (tourFromRef.current + 1) % count
      }

      if (tourClockRef.current <= AUTO_TOUR_DWELL_SECONDS) {
        targetProgressRef.current = tourFromRef.current
      } else {
        const t = (tourClockRef.current - AUTO_TOUR_DWELL_SECONDS) / AUTO_TOUR_GLIDE_SECONDS
        // Smoothstep ease
        const eased = t * t * (3 - 2 * t)
        targetProgressRef.current = THREE.MathUtils.lerp(
          tourFromRef.current,
          tourToRef.current,
          eased,
        )
      }
    } else {
      tourActivePrevRef.current = false

      // 2. Magnetic snapping when idle (not dragging, no modal open)
      if (!isDraggingRef.current && selectedIndex == null && now - lastInputTimeRef.current > 240) {
        const snapped = THREE.MathUtils.clamp(Math.round(targetProgressRef.current), 0, maxIdx)
        targetProgressRef.current = THREE.MathUtils.damp(
          targetProgressRef.current,
          snapped,
          5.2,
          dt,
        )
      }
    }

    // 3. Damp continuous gallery progress
    progressRef.current = THREE.MathUtils.damp(
      progressRef.current,
      THREE.MathUtils.clamp(targetProgressRef.current, 0, maxIdx),
      isDraggingRef.current ? 12 : 6.2,
      dt,
    )

    // Notify React UI only when the integer active exhibit changes
    const rounded = THREE.MathUtils.clamp(Math.round(progressRef.current), 0, maxIdx)
    if (rounded !== reportedIndexRef.current) {
      reportedIndexRef.current = rounded
      onActiveIndexChange?.(rounded)
    }

    // 4. Smooth zoom-in blend when an exhibit is selected
    const targetZoom = selectedIndex != null ? 1 : 0
    zoomBlendRef.current = THREE.MathUtils.damp(zoomBlendRef.current, targetZoom, 5.5, dt)
    const zoom = zoomBlendRef.current

    // 5. Subtle pointer parallax (softened while zoomed into detail view)
    const parallaxScale = (1 - zoom * 0.72) * 0.14
    dampedParallaxRef.current.x = THREE.MathUtils.damp(
      dampedParallaxRef.current.x,
      pointerNormRef.current.x * parallaxScale,
      5,
      dt,
    )
    dampedParallaxRef.current.y = THREE.MathUtils.damp(
      dampedParallaxRef.current.y,
      pointerNormRef.current.y * parallaxScale * 0.55,
      5,
      dt,
    )

    // 6. Compute camera position & lookAt along the curved museum arc
    const radius = THREE.MathUtils.lerp(layout.cameraRadius, layout.zoomCameraRadius, zoom)
    const camPolar = getPolarTransform(progressRef.current, count, radius, layout.angleStep)
    const wallPolar = getPolarTransform(
      progressRef.current,
      count,
      layout.wallExhibitRadius,
      layout.angleStep,
    )

    // Desktop tangent offset shifts camera & lookAt right along the wall tangent so the
    // framed champion sits cleanly on the left beside the right-side Framer Motion modal.
    const isDesktop = size.width >= 900
    const tangentOffset = isDesktop ? 0.92 * zoom : 0

    const camY = THREE.MathUtils.lerp(CAMERA_EYE_Y, EXHIBIT_CENTER_Y - 0.34, zoom)
    const lookY = THREE.MathUtils.lerp(EXHIBIT_CENTER_Y - 0.52, EXHIBIT_CENTER_Y - 0.38, zoom)

    const desiredPos = desiredPosRef.current
    const desiredLook = desiredLookRef.current
    const currentPos = currentPosRef.current
    const currentLook = currentLookRef.current

    desiredPos.set(
      camPolar.x + camPolar.rightX * (tangentOffset + dampedParallaxRef.current.x),
      camY + dampedParallaxRef.current.y,
      camPolar.z + camPolar.rightZ * (tangentOffset + dampedParallaxRef.current.x),
    )

    desiredLook.set(
      wallPolar.x + wallPolar.rightX * tangentOffset,
      lookY + dampedParallaxRef.current.y * 0.35,
      wallPolar.z + wallPolar.rightZ * tangentOffset,
    )

    if (!initializedRef.current) {
      currentPos.copy(desiredPos)
      currentLook.copy(desiredLook)
      initializedRef.current = true
    } else {
      const posLambda = isDraggingRef.current ? 14 : 7.5
      currentPos.x = THREE.MathUtils.damp(currentPos.x, desiredPos.x, posLambda, dt)
      currentPos.y = THREE.MathUtils.damp(currentPos.y, desiredPos.y, posLambda, dt)
      currentPos.z = THREE.MathUtils.damp(currentPos.z, desiredPos.z, posLambda, dt)

      currentLook.x = THREE.MathUtils.damp(currentLook.x, desiredLook.x, posLambda, dt)
      currentLook.y = THREE.MathUtils.damp(currentLook.y, desiredLook.y, posLambda, dt)
      currentLook.z = THREE.MathUtils.damp(currentLook.z, desiredLook.z, posLambda, dt)
    }

    camera.position.copy(currentPos)
    camera.lookAt(currentLook)
  })

  return null
}

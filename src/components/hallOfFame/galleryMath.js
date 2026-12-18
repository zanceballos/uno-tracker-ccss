// Architectural geometry & polar layout math for the 3D UNO Tournament Hall of Fame.

export const CURVE_RADIUS = 13.8
export const INNER_WALL_RADIUS = 3.2
export const WALL_HEIGHT = 6.6
export const TRACK_INSET = 2.25

export const BASE_ANGLE_STEP = 0.25 // ~14.3 deg -> ~3.45m arc spacing at R=13.8
export const EXHIBIT_ARC_SPACING = CURVE_RADIUS * BASE_ANGLE_STEP
export const MAX_BASE_COUNT = 12

// Exhibit vertical metrics inside the 6.6m tall architectural corridor
export const EXHIBIT_CENTER_Y = 2.95
export const FRAME_WIDTH = 1.72
export const FRAME_HEIGHT = 2.15 // exact 4:5 ratio (1.72 / 2.15 = 0.8)
export const PLAQUE_Y = 1.38
export const CAMERA_EYE_Y = 2.42
export const TRACK_Y = WALL_HEIGHT - 0.36

/**
 * Dynamically scales CURVE_RADIUS when there are more than 12 completed sessions
 * so exhibits maintain comfortable physical spacing and never overlap.
 */
export function computeGalleryLayout(count) {
  const safeCount = Math.max(1, count)
  const curveRadius =
    safeCount > MAX_BASE_COUNT
      ? CURVE_RADIUS * (safeCount / MAX_BASE_COUNT)
      : CURVE_RADIUS

  const angleStep = EXHIBIT_ARC_SPACING / curveRadius
  const trackRadius = curveRadius - TRACK_INSET
  const wallExhibitRadius = curveRadius - 0.05
  const cameraRadius = Math.max(INNER_WALL_RADIUS + 2.2, curveRadius - 6.6)
  const zoomCameraRadius = Math.max(INNER_WALL_RADIUS + 2.0, curveRadius - 4.05)

  return {
    count: safeCount,
    curveRadius,
    innerWallRadius: INNER_WALL_RADIUS,
    wallHeight: WALL_HEIGHT,
    angleStep,
    trackRadius,
    wallExhibitRadius,
    cameraRadius,
    zoomCameraRadius,
  }
}

/**
 * Computes polar placement for exhibit `index` (or a continuous float progress value).
 * Matches: phi = (i - (count - 1) / 2) * ANGLE_STEP
 *          x = sin(phi) * R, z = -cos(phi) * R, rotationY = -phi
 */
export function getPolarTransform(index, count, radius, angleStep) {
  const phi = (index - (count - 1) / 2) * angleStep
  const sinPhi = Math.sin(phi)
  const cosPhi = Math.cos(phi)

  return {
    phi,
    x: sinPhi * radius,
    z: -cosPhi * radius,
    rotationY: -phi,
    // Unit vectors in world XZ plane from viewer's perspective facing the outer wall:
    forwardX: sinPhi,
    forwardZ: -cosPhi,
    rightX: cosPhi,
    rightZ: sinPhi,
  }
}

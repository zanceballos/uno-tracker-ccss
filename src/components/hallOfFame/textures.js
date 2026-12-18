import * as THREE from 'three'

// Authentic vibrant UNO team palette tuned for the Black UNO table & museum aesthetic
const UNO_ACCENTS = {
  Red: { primary: '#ED1C24', soft: 'rgba(237, 28, 36, 0.16)', inkOnPrimary: '#FFFFFF' },
  Yellow: { primary: '#FFDE00', soft: 'rgba(255, 222, 0, 0.16)', inkOnPrimary: '#111111' },
  Green: { primary: '#00A651', soft: 'rgba(0, 166, 81, 0.16)', inkOnPrimary: '#FFFFFF' },
  Blue: { primary: '#0072BC', soft: 'rgba(0, 114, 188, 0.18)', inkOnPrimary: '#FFFFFF' },
  Orange: { primary: '#FF7A00', soft: 'rgba(255, 122, 0, 0.16)', inkOnPrimary: '#111111' },
  Purple: { primary: '#7B2CBF', soft: 'rgba(123, 44, 191, 0.2)', inkOnPrimary: '#FFFFFF' },
  Pink: { primary: '#FF5FA8', soft: 'rgba(255, 95, 168, 0.16)', inkOnPrimary: '#111111' },
  Teal: { primary: '#19C3B0', soft: 'rgba(25, 195, 176, 0.16)', inkOnPrimary: '#111111' },
  Silver: { primary: '#B8BFCC', soft: 'rgba(184, 191, 204, 0.16)', inkOnPrimary: '#111111' },
}

export function getEditorialPalette(color) {
  return UNO_ACCENTS[color?.name] ?? {
    primary: color?.hex || '#FFDE00',
    soft: 'rgba(255, 255, 255, 0.12)',
    inkOnPrimary: '#111111',
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

function drawCrown(ctx, cx, cy, scale = 1, fill = '#111111', accent = '#FFDE00') {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(scale, scale)

  ctx.beginPath()
  ctx.moveTo(-42, 20)
  ctx.lineTo(-50, -18)
  ctx.lineTo(-20, 0)
  ctx.lineTo(0, -32)
  ctx.lineTo(20, 0)
  ctx.lineTo(50, -18)
  ctx.lineTo(42, 20)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()

  drawRoundedRect(ctx, -44, 24, 88, 10, 5)
  ctx.fillStyle = fill
  ctx.fill()

  const dots = [
    [-50, -23],
    [0, -38],
    [50, -23],
  ]
  ctx.fillStyle = accent
  for (const [dx, dy] of dots) {
    ctx.beginPath()
    ctx.arc(dx, dy, 5.2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['Champion']
  const lines = []
  let current = words[0]

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      lines.push(current)
      if (lines.length === maxLines - 1) {
        current = words.slice(i).join(' ')
        break
      }
      current = words[i]
    }
  }
  lines.push(current)
  return lines.slice(0, maxLines)
}

/**
 * Generates a crisp 4:5 (800x1000) Black UNO Collector's Champion Poster CanvasTexture.
 * Supports an optional uploaded champion photo (`loadedImage`) rendered inside a framed window.
 */
export function createChampionPosterTexture(exhibit, loadedImage = null) {
  const W = 800
  const H = 1000
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  const palette = getEditorialPalette(exhibit.color)
  const bgBlack = '#111111'
  const surface = '#1A1A1E'
  const ink = '#FFFFFF'
  const muted = '#A3A3AE'

  // 1. Matte black backdrop
  ctx.fillStyle = bgBlack
  ctx.fillRect(0, 0, W, H)

  // 2. Crisp white UNO outer card rim
  const outerPad = 20
  drawRoundedRect(ctx, outerPad, outerPad, W - outerPad * 2, H - outerPad * 2, 34)
  ctx.fillStyle = '#FFFFFF'
  ctx.fill()

  // 3. Vibrant iconic UNO team-color frame border
  const colorPad = 32
  drawRoundedRect(ctx, colorPad, colorPad, W - colorPad * 2, H - colorPad * 2, 26)
  ctx.fillStyle = palette.primary
  ctx.fill()

  // 4. Inner matte Black UNO card face
  const innerPad = 60
  drawRoundedRect(ctx, innerPad, innerPad, W - innerPad * 2, H - innerPad * 2, 18)
  ctx.fillStyle = surface
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = bgBlack
  ctx.stroke()

  // Subtle corner UNO team-letter pips
  const drawCornerPip = (x, y, flip = false) => {
    ctx.save()
    ctx.translate(x, y)
    if (flip) ctx.rotate(Math.PI)
    drawRoundedRect(ctx, -22, -26, 44, 52, 9)
    ctx.fillStyle = palette.primary
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = '#FFFFFF'
    ctx.stroke()
    ctx.fillStyle = palette.inkOnPrimary
    ctx.font = '800 24px "Space Grotesk", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(exhibit.color?.letter || 'U', 0, 1)
    ctx.restore()
  }
  drawCornerPip(108, 112, false)
  drawCornerPip(W - 108, H - 112, true)

  // 5. Session stamp pill at top
  drawRoundedRect(ctx, W / 2 - 116, 88, 232, 42, 21)
  ctx.fillStyle = '#111111'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
  ctx.stroke()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(exhibit.sessionBadge, W / 2, 110)

  // Subtle dashed boarding-pass rule under header
  ctx.save()
  ctx.setLineDash([7, 7])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(96, 158)
  ctx.lineTo(W - 96, 158)
  ctx.stroke()
  ctx.restore()

  // 6. Centerpiece: uploaded champion photo OR iconic Black UNO tilted oval & crown emblem
  if (loadedImage && loadedImage.width > 0 && loadedImage.height > 0) {
    const boxX = 98
    const boxY = 186
    const boxW = W - 196
    const boxH = 384

    ctx.save()
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14)
    ctx.clip()

    const imgRatio = loadedImage.width / loadedImage.height
    const boxRatio = boxW / boxH
    let drawW = boxW
    let drawH = boxH
    let dx = boxX
    let dy = boxY
    if (imgRatio > boxRatio) {
      drawW = boxH * imgRatio
      dx = boxX - (drawW - boxW) / 2
    } else {
      drawH = boxW / imgRatio
      dy = boxY - (drawH - boxH) / 2
    }
    ctx.drawImage(loadedImage, dx, dy, drawW, drawH)
    ctx.restore()

    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#FFFFFF'
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(boxX + boxW - 22, boxY + 22, 34, 0, Math.PI * 2)
    ctx.fillStyle = palette.primary
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#FFFFFF'
    ctx.stroke()
    drawCrown(ctx, boxX + boxW - 22, boxY + 23, 0.42, palette.inkOnPrimary, '#FFFFFF')
  } else {
    ctx.save()
    ctx.translate(W / 2, 378)

    // Subtle dark-table geometric halo ring
    ctx.beginPath()
    ctx.arc(0, 0, 186, 0, Math.PI * 2)
    ctx.fillStyle = '#111111'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.stroke()

    // Iconic UNO rotated oval
    ctx.save()
    ctx.rotate(-0.34)
    ctx.beginPath()
    ctx.ellipse(0, 0, 130, 188, 0, 0, Math.PI * 2)
    ctx.fillStyle = palette.primary
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#FFFFFF'
    ctx.stroke()

    // Inner graphic contour
    ctx.beginPath()
    ctx.ellipse(0, 0, 110, 166, 0, 0, Math.PI * 2)
    ctx.lineWidth = 1.75
    ctx.strokeStyle =
      palette.inkOnPrimary === '#111111'
        ? 'rgba(17, 17, 17, 0.25)'
        : 'rgba(255, 255, 255, 0.32)'
    ctx.stroke()
    ctx.restore()

    // Center dark medallion with crown emblem
    ctx.beginPath()
    ctx.arc(0, 0, 82, 0, Math.PI * 2)
    ctx.fillStyle = '#111111'
    ctx.fill()
    ctx.lineWidth = 3.5
    ctx.strokeStyle = '#FFFFFF'
    ctx.stroke()

    drawCrown(ctx, 0, 2, 0.88, palette.primary, '#FFFFFF')
    ctx.restore()
  }

  // 7. Eyebrow
  ctx.fillStyle = palette.primary
  ctx.font = '800 17px "JetBrains Mono", ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('★  HALL OF FAME · CHAMPION', W / 2, 616)

  // 8. Champion Team Name in crisp bold Space Grotesk display type
  const maxTextW = W - 168
  const baseFontSize = exhibit.teamName.length > 18 ? 48 : exhibit.teamName.length > 14 ? 54 : 66
  ctx.font = `700 ${baseFontSize}px "Space Grotesk", system-ui, sans-serif`
  const nameLines = wrapLines(ctx, exhibit.teamName, maxTextW, 2)

  ctx.fillStyle = ink
  const startY = nameLines.length === 1 ? 688 : 668
  const lineGap = baseFontSize * 1.06
  nameLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * lineGap, maxTextW)
  })

  // 9. Roster preview line
  const rosterY = nameLines.length === 1 ? 752 : 776
  if (exhibit.members?.length) {
    const rosterText = exhibit.members.slice(0, 4).join(' · ')
    ctx.fillStyle = muted
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif'
    ctx.fillText(
      rosterText.length > 36 ? `${rosterText.slice(0, 35)}…` : rosterText,
      W / 2,
      rosterY,
    )
  }

  // 10. Bottom dashed divider + 4-color UNO motif & session metadata
  ctx.save()
  ctx.setLineDash([7, 7])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(96, 816)
  ctx.lineTo(W - 96, 816)
  ctx.stroke()
  ctx.restore()

  const barColors = ['#ED1C24', '#FFDE00', '#00A651', '#0072BC']
  const barW = 30
  barColors.forEach((hex, i) => {
    ctx.fillStyle = hex
    ctx.fillRect(98 + i * (barW + 4), 842, barW, 8)
  })

  ctx.textAlign = 'left'
  ctx.fillStyle = ink
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText(exhibit.sessionName.slice(0, 22).toUpperCase(), 98, 878)

  ctx.fillStyle = muted
  ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText(`${exhibit.dateLabel.toUpperCase()} · ${exhibit.totalPoints} PTS`, 98, 906)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Generates a Black UNO museum wall plaque CanvasTexture displaying:
 * Champion Team Name, Session Date, and Final Points.
 */
export function createPlaqueTexture(exhibit) {
  const W = 640
  const H = 224
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  const palette = getEditorialPalette(exhibit.color)

  // Matte Black UNO plaque surface
  ctx.fillStyle = '#1A1A1E'
  ctx.fillRect(0, 0, W, H)

  // Crisp subtle white outer border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)'
  ctx.lineWidth = 5
  ctx.strokeRect(2.5, 2.5, W - 5, H - 5)

  // Vibrant left UNO team-color accent bar
  ctx.fillStyle = palette.primary
  ctx.fillRect(5, 5, 16, H - 10)

  // Session eyebrow & date
  ctx.fillStyle = '#A3A3AE'
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText(`${exhibit.sessionBadge}  ·  ${exhibit.dateLabel.toUpperCase()}`, 44, 28)

  // Champion Team Name in Space Grotesk
  ctx.fillStyle = '#FFFFFF'
  const teamFontSize = exhibit.teamName.length > 20 ? 34 : exhibit.teamName.length > 16 ? 38 : 44
  ctx.font = `700 ${teamFontSize}px "Space Grotesk", system-ui, sans-serif`
  const titleText =
    exhibit.teamName.length > 24 ? `${exhibit.teamName.slice(0, 23)}…` : exhibit.teamName
  ctx.fillText(titleText, 44, 68, W - 84)

  // Dashed divider
  ctx.save()
  ctx.setLineDash([6, 6])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(44, 144)
  ctx.lineTo(W - 40, 144)
  ctx.stroke()
  ctx.restore()

  // Session name on left, Final Points badge on right
  ctx.fillStyle = '#A3A3AE'
  ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif'
  ctx.textBaseline = 'middle'
  const subLabel =
    exhibit.sessionName.length > 26
      ? `${exhibit.sessionName.slice(0, 25)}…`
      : exhibit.sessionName
  ctx.fillText(subLabel, 44, 182)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#FFDE00'
  ctx.font = '800 25px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText(`${exhibit.totalPoints} PTS`, W - 40, 182)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Soft radial spotlight glow texture for dark gallery wall pools behind each exhibit.
 */
export function createSpotlightWashTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, size, size)
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.42,
    size * 0.04,
    size * 0.5,
    size * 0.48,
    size * 0.5,
  )
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)')
  grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.18)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

/**
 * Generates dark honed basalt / charcoal terrazzo color & roughness textures
 * so MeshReflectorMaterial yields sleek, low-noise architectural reflections on dark stone.
 */
export function createTerrazzoFloorTextures(repeat = 8) {
  const size = 512
  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const cctx = colorCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rctx = roughCanvas.getContext('2d')

  // Deep obsidian terrazzo base matching --color-uno-black (#111111)
  cctx.fillStyle = '#151519'
  cctx.fillRect(0, 0, size, size)

  // Honed dark stone roughness base for soft reflections
  rctx.fillStyle = '#9E9E9E'
  rctx.fillRect(0, 0, size, size)

  let seed = 42197
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  const chipPalette = ['#1D1D23', '#23232B', '#2A2A34', '#18181D', '#32323E']
  for (let i = 0; i < 420; i++) {
    const x = rand() * size
    const y = rand() * size
    const radius = 1.5 + rand() * 4.2
    const sides = 4 + Math.floor(rand() * 3)
    const rot = rand() * Math.PI * 2
    const chipColor = chipPalette[Math.floor(rand() * chipPalette.length)]

    cctx.save()
    cctx.translate(x, y)
    cctx.rotate(rot)
    cctx.beginPath()
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2
      const rr = radius * (0.7 + rand() * 0.5)
      if (s === 0) cctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
      else cctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
    }
    cctx.closePath()
    cctx.fillStyle = chipColor
    cctx.fill()
    cctx.restore()

    rctx.fillStyle = rand() > 0.5 ? '#848484' : '#B8B8B8'
    rctx.beginPath()
    rctx.arc(x, y, radius * 0.85, 0, Math.PI * 2)
    rctx.fill()
  }

  // Subtle architectural tile expansion seams
  cctx.strokeStyle = 'rgba(255, 255, 255, 0.045)'
  cctx.lineWidth = 1.2
  cctx.strokeRect(0.6, 0.6, size - 1.2, size - 1.2)

  const colorMap = new THREE.CanvasTexture(colorCanvas)
  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.wrapS = THREE.RepeatWrapping
  colorMap.wrapT = THREE.RepeatWrapping
  colorMap.repeat.set(repeat, repeat)
  colorMap.anisotropy = 4

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(repeat, repeat)

  return { colorMap, roughnessMap }
}

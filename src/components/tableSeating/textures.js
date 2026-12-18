import * as THREE from 'three'
import { truncateTeamName } from '../../logic/teamName'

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

/**
 * Generates a sleek matte Black UNO square tabletop CanvasTexture matching the site's dark palette
 * (#1F1F26 honed slate surface, subtle matte grain, crisp dashed play mat, and bold TABLE N labels).
 */
export function createTableTopTexture(tableNumber = 1) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  // Matte charcoal-slate table surface (matches --color-uno-card / --color-uno-elevated)
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.48, size * 0.05, size * 0.5, size * 0.5, size * 0.68)
  grad.addColorStop(0, '#26262E')
  grad.addColorStop(0.68, '#1E1E24')
  grad.addColorStop(1, '#18181D')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)

  // Subtle matte micro-grain texture (no shiny gloss, zero neon)
  let seed = 91827
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }

  ctx.lineWidth = 1.1
  for (let i = 0; i < 160; i++) {
    const x = rand() * size
    const y = rand() * size
    const w = 12 + rand() * 34
    const alpha = 0.015 + rand() * 0.022
    ctx.strokeStyle = rand() > 0.5 ? `rgba(255, 255, 255, ${alpha})` : `rgba(0, 0, 0, ${alpha * 1.4})`
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y)
    ctx.stroke()
  }

  // Outer crisp hairline border following the square table perimeter
  drawRoundedRect(ctx, 22, 22, size - 44, size - 44, 24)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Inner dashed center play zone square (subtle editorial framing for the UNO deck)
  ctx.save()
  drawRoundedRect(ctx, 128, 128, size - 256, size - 256, 18)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 8])
  ctx.stroke()
  ctx.restore()

  // Crisp TABLE N tabletop labels printed cleanly on South & North inside the play zone
  // so the table number reads clearly from every orbit angle
  const label = `TABLE ${tableNumber}`
  const drawTableStamp = (yPos, flipped = false) => {
    ctx.save()
    ctx.translate(size / 2, yPos)
    if (flipped) ctx.rotate(Math.PI)
    drawRoundedRect(ctx, -78, -19, 156, 38, 10)
    ctx.fillStyle = '#111111'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
    ctx.stroke()

    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 22px "JetBrains Mono", ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, 0, 1)
    ctx.restore()
  }
  drawTableStamp(size - 166, false)
  drawTableStamp(166, true)

  // Subtle 4-color UNO corner accent ticks (minimalist, restrained)
  const ticks = [
    { x: 40, y: 40, color: '#ED1C24' },
    { x: size - 54, y: 40, color: '#FFDE00' },
    { x: size - 54, y: size - 54, color: '#00A651' },
    { x: 40, y: size - 54, color: '#0072BC' },
  ]
  for (const tick of ticks) {
    ctx.fillStyle = tick.color
    ctx.globalAlpha = 0.72
    drawRoundedRect(ctx, tick.x, tick.y, 14, 14, 3)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Generates a crisp matte UNO card back texture (#111111 black + red oval + yellow UNO mark).
 */
export function createUnoCardBackTexture() {
  const W = 256
  const H = 384
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#F4F4F5'
  drawRoundedRect(ctx, 0, 0, W, H, 28)
  ctx.fill()

  ctx.fillStyle = '#111111'
  drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 20)
  ctx.fill()

  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.rotate(-0.34)
  ctx.fillStyle = '#ED1C24'
  ctx.beginPath()
  ctx.ellipse(0, 0, 84, 122, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#FFDE00'
  ctx.font = '800 66px "Space Grotesk", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('UNO', 0, 4)
  ctx.restore()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Generates a crisp matte face-up UNO discard card texture for the center table pile.
 */
export function createUnoDiscardFaceTexture(accentHex = '#0072BC', symbol = '7') {
  const W = 256
  const H = 384
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#F4F4F5'
  drawRoundedRect(ctx, 0, 0, W, H, 28)
  ctx.fill()

  ctx.fillStyle = accentHex
  drawRoundedRect(ctx, 14, 14, W - 28, H - 28, 20)
  ctx.fill()

  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.rotate(-0.32)
  ctx.fillStyle = '#F4F4F5'
  ctx.beginPath()
  ctx.ellipse(0, 0, 82, 120, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = '#F4F4F5'
  ctx.font = '800 38px "Space Grotesk", system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText(symbol, 28, 24)

  ctx.save()
  ctx.translate(W - 28, H - 24)
  ctx.rotate(Math.PI)
  ctx.fillText(symbol, 0, 0)
  ctx.restore()

  ctx.fillStyle = accentHex
  ctx.font = '800 118px "Space Grotesk", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(symbol, W / 2, H / 2 + 6)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/**
 * Generates a sleek Black UNO projector-readable Nameplate CanvasTexture (#1A1A1E card, #FFFFFF ink).
 * Shows ONLY Team Badge + Player Name (no seat/play-order numbers — youngest player starts clockwise).
 */
export function createNameplateTexture({
  displayName,
  teamName,
  teamHex = '#ED1C24',
  teamInk = '#FFFFFF',
  isMyTeam = false,
  isSelected = false,
}) {
  const W = 512
  const H = 200
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, W, H)

  const padX = 14
  const padY = 12
  const cardW = W - padX * 2 - 8
  const cardH = H - padY * 2 - 14

  // Crisp subtle dark offset shadow matching .uno-panel aesthetic
  drawRoundedRect(ctx, padX + 7, padY + 7, cardW, cardH, 22)
  ctx.fillStyle = isSelected
    ? 'rgba(255, 255, 255, 0.45)'
    : isMyTeam
      ? 'rgba(255, 222, 0, 0.4)'
      : 'rgba(0, 0, 0, 0.72)'
  ctx.fill()

  // Matte Black UNO card face (#1A1A1E)
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 22)
  ctx.fillStyle = isSelected ? '#23232C' : '#1A1A1E'
  ctx.fill()
  ctx.lineWidth = isSelected ? 6 : 4.5
  ctx.strokeStyle = isSelected
    ? '#FFFFFF'
    : isMyTeam
      ? '#FFDE00'
      : 'rgba(255, 255, 255, 0.42)'
  ctx.stroke()

  // Left solid UNO team-color accent bar clipped cleanly inside card
  ctx.save()
  drawRoundedRect(ctx, padX + 2.25, padY + 2.25, cardW - 4.5, cardH - 4.5, 19.5)
  ctx.clip()
  ctx.fillStyle = teamHex
  ctx.fillRect(padX, padY, 20, cardH)
  ctx.restore()

  // Top row: UNO Team Badge pill (no play-order / seat number)
  const badgeText = truncateTeamName(teamName || 'TEAM', isMyTeam ? 14 : 20).toUpperCase()
  const badgeX = padX + 38
  const badgeY = padY + 20
  const badgeH = 40

  let tagW = 0
  if (isMyTeam) {
    const tag = '★ YOUR TEAM'
    ctx.font = '800 18px "JetBrains Mono", ui-monospace, monospace'
    tagW = ctx.measureText(tag).width + 24
  }

  const maxBadgeW = isMyTeam
    ? Math.max(120, padX + cardW - tagW - 34 - badgeX)
    : cardW - 60

  ctx.font = '800 21px "JetBrains Mono", ui-monospace, monospace'
  const measuredBadgeW = Math.min(maxBadgeW, Math.max(114, ctx.measureText(badgeText).width + 32))

  drawRoundedRect(ctx, badgeX, badgeY, measuredBadgeW, badgeH, 10)
  ctx.fillStyle = teamHex
  ctx.fill()

  ctx.fillStyle = teamInk
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(badgeText, badgeX + measuredBadgeW / 2, badgeY + badgeH / 2 + 1, measuredBadgeW - 18)

  // Subtle star badge if this seat belongs to the viewer's own team
  if (isMyTeam) {
    const tag = '★ YOUR TEAM'
    ctx.font = '800 18px "JetBrains Mono", ui-monospace, monospace'
    const tagX = padX + cardW - tagW - 22
    drawRoundedRect(ctx, tagX, badgeY + 2, tagW, 36, 9)
    ctx.fillStyle = '#FFDE00'
    ctx.fill()
    ctx.fillStyle = '#111111'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(tag, tagX + tagW / 2, badgeY + 21)
  }

  // Main Projector-Readable Player Name in crisp white Space Grotesk (truncated max 14 chars)
  const nameStr = String(displayName || 'Player')
  let fontSize = 56
  if (nameStr.length > 11) fontSize = 46
  else if (nameStr.length > 8) fontSize = 50

  ctx.fillStyle = '#FFFFFF'
  ctx.font = `700 ${fontSize}px "Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(nameStr, padX + 38, padY + 114, cardW - 60)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

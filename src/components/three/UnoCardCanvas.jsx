import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { resolveTeamColor } from '../teamColors'

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function makeUnoFrontTexture({ bg, label, sublabel = '', isChampion = false }) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, 0, 0, 512, 768, 56)
  ctx.fill()

  ctx.fillStyle = bg
  roundRect(ctx, 26, 26, 460, 716, 38)
  ctx.fill()

  ctx.save()
  ctx.translate(256, 384)
  ctx.rotate(-0.32)
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.ellipse(0, 0, 174, 252, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '800 66px "Baloo 2", system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  const corner = isChampion ? '★' : label
  ctx.fillText(corner, 50, 44)
  ctx.save()
  ctx.translate(462, 724)
  ctx.rotate(Math.PI)
  ctx.fillText(corner, 0, 0)
  ctx.restore()

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (isChampion) {
    ctx.fillStyle = '#D97706'
    ctx.font = '800 40px "Baloo 2", system-ui, sans-serif'
    ctx.fillText('CHAMPION', 256, 276)

    ctx.fillStyle = '#111111'
    const cleaned = String(label || 'Champion').trim()
    const maxOvalW = 290
    const fontSize = cleaned.length > 16 ? 42 : cleaned.length > 10 ? 50 : 62
    ctx.font = `800 ${fontSize}px "Baloo 2", system-ui, sans-serif`

    const words = cleaned.split(/\s+/).filter(Boolean)
    const lines = []
    if (words.length <= 1 || ctx.measureText(cleaned).width <= maxOvalW) {
      lines.push(cleaned)
    } else {
      let cur = words[0]
      for (let i = 1; i < words.length; i++) {
        const next = `${cur} ${words[i]}`
        if (ctx.measureText(next).width <= maxOvalW) {
          cur = next
        } else {
          lines.push(cur)
          cur = words.slice(i).join(' ')
          break
        }
      }
      lines.push(cur)
    }

    if (lines.length === 1) {
      ctx.fillText(lines[0], 256, 376, maxOvalW)
    } else {
      const gap = fontSize * 1.05
      ctx.fillText(lines[0], 256, 356, maxOvalW)
      ctx.fillText(lines[1], 256, 356 + gap, maxOvalW)
    }

    if (sublabel) {
      ctx.fillStyle = '#475569'
      ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif'
      ctx.fillText(sublabel, 256, lines.length > 1 ? 482 : 464, maxOvalW)
    }
  } else {
    ctx.fillStyle = bg
    ctx.font = '800 225px "Baloo 2", system-ui, sans-serif'
    ctx.fillText(label, 256, 396)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeUnoBackTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, 0, 0, 512, 768, 56)
  ctx.fill()

  ctx.fillStyle = '#111111'
  roundRect(ctx, 26, 26, 460, 716, 38)
  ctx.fill()

  ctx.save()
  ctx.translate(256, 384)
  ctx.rotate(-0.34)
  ctx.fillStyle = '#ED1C24'
  ctx.beginPath()
  ctx.ellipse(0, 0, 175, 250, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#FFDE00'
  ctx.font = '800 136px "Baloo 2", system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('UNO', 0, 8)
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export default function UnoCardCanvas({ mode = 'hero', champion = null, className = '', onContextLost = null }) {
  const hostRef = useRef(null)
  const flipRef = useRef(0)
  const targetFlipRef = useRef(mode === 'champion' ? Math.PI * 2 : 0)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const width = host.clientWidth || 260
    const height = host.clientHeight || 260

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      onContextLost?.()
      return undefined
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30)
    camera.position.set(0, 0.08, 6.2)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.setSize(width, height)
    host.appendChild(renderer.domElement)

    const handleLost = (e) => {
      e.preventDefault()
      onContextLost?.()
    }
    renderer.domElement.addEventListener('webglcontextlost', handleLost, false)

    const ambient = new THREE.AmbientLight(0xffffff, 0.94)
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.4)
    keyLight.position.set(3, 5, 6)
    scene.add(ambient, keyLight)

    const root = new THREE.Group()
    scene.add(root)

    const geometries = []
    const materials = []
    const textures = []

    const backTex = makeUnoBackTexture()
    textures.push(backTex)
    const sideMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
    const backMat = new THREE.MeshLambertMaterial({ map: backTex })
    materials.push(sideMat, backMat)

    const cardGeo = new THREE.BoxGeometry(1.75, 2.62, 0.045)
    geometries.push(cardGeo)

    const makeCardMesh = (frontTex) => {
      textures.push(frontTex)
      const frontMat = new THREE.MeshLambertMaterial({ map: frontTex })
      materials.push(frontMat)
      return new THREE.Mesh(cardGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, backMat])
    }

    let heroCenter = null

    if (mode === 'champion' && champion) {
      const c = resolveTeamColor(champion)
      const frontTex = makeUnoFrontTexture({
        bg: c.hex,
        label: champion.name,
        sublabel: `${champion.points ?? 0} pts`,
        isChampion: true,
      })
      heroCenter = makeCardMesh(frontTex)
      heroCenter.scale.set(1.06, 1.06, 1)
      root.add(heroCenter)
      flipRef.current = Math.PI
      targetFlipRef.current = Math.PI * 2
    } else {
      const leftCard = makeCardMesh(makeUnoFrontTexture({ bg: '#0072BC', label: '+2' }))
      leftCard.position.set(-0.92, -0.06, -0.22)
      leftCard.rotation.z = 0.24
      leftCard.rotation.y = 0.14

      const rightCard = makeCardMesh(makeUnoFrontTexture({ bg: '#00A651', label: '⇄' }))
      rightCard.position.set(0.92, -0.06, -0.22)
      rightCard.rotation.z = -0.24
      rightCard.rotation.y = -0.14

      heroCenter = makeCardMesh(makeUnoFrontTexture({ bg: '#ED1C24', label: '7' }))
      heroCenter.position.set(0, 0.08, 0.12)

      root.add(leftCard, rightCard, heroCenter)
    }

    let pointerX = 0
    let pointerY = 0
    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect()
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    }
    const onPointerLeave = () => { pointerX = 0; pointerY = 0 }
    const onClick = () => { targetFlipRef.current += Math.PI }

    host.addEventListener('pointermove', onPointerMove)
    host.addEventListener('pointerleave', onPointerLeave)
    host.addEventListener('click', onClick)

    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || 260
      const h = host.clientHeight || 260
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(host)

    let visible = true
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0.05 })
    io.observe(host)

    let raf = 0
    const start = performance.now()
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      if (!visible || document.hidden) return

      const t = (now - start) * 0.001
      root.position.y = Math.sin(t * 1.4) * 0.07
      root.rotation.x += (pointerY * 0.16 - root.rotation.x) * 0.08
      root.rotation.y += (pointerX * 0.25 + Math.sin(t * 0.7) * 0.07 - root.rotation.y) * 0.08

      if (heroCenter) {
        flipRef.current += (targetFlipRef.current - flipRef.current) * 0.1
        heroCenter.rotation.y = flipRef.current
      }
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      host.removeEventListener('click', onClick)
      renderer.domElement.removeEventListener('webglcontextlost', handleLost, false)
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
  }, [mode, champion, onContextLost])

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div
        ref={hostRef}
        role="button"
        tabIndex={0}
        aria-label={mode === 'champion' ? 'Interactive 3D Champion UNO Card — click to flip' : 'Interactive 3D UNO Deck — click to flip'}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            targetFlipRef.current += Math.PI
          }
        }}
        className={`cursor-pointer select-none ${mode === 'champion' ? 'h-64 w-52 sm:h-72 sm:w-56' : 'h-56 w-64 sm:h-64 sm:w-72'}`}
      />
      <span className="text-[11px] font-semibold text-ink-muted">Tap card to flip</span>
    </div>
  )
}

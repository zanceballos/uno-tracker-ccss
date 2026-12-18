import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Billboard, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { TABLE_TOP_Y } from '../../logic/seating'
import {
  createNameplateTexture,
  createTableTopTexture,
  createUnoCardBackTexture,
  createUnoDiscardFaceTexture,
} from './textures'

const SEAT_STAGGER_S = 0.11
const SEAT_ENTER_DURATION_S = 0.46
const CARDS_ENTER_DELAY_S = 0.15
const CARDS_ENTER_DURATION_S = 0.28
const LABEL_ENTER_DELAY_S = 0.17
const LABEL_ENTER_DURATION_S = 0.26

const DISCARD_PRESETS = [
  { hex: '#0072BC', symbol: '7' },
  { hex: '#ED1C24', symbol: '+2' },
  { hex: '#00A651', symbol: '⇄' },
  { hex: '#FF7A00', symbol: '9' },
]

function easeOutCubic(t) {
  const c = Math.min(1, Math.max(0, t))
  return 1 - (1 - c) ** 3
}

function easeOutBack(t) {
  const c = Math.min(1, Math.max(0, t))
  const c1 = 1.45
  const c3 = c1 + 1
  return 1 + c3 * (c - 1) ** 3 + c1 * (c - 1) ** 2
}

/**
 * Shared geometries, matte dark UNO materials, and tabletop/card CanvasTextures.
 * Strictly disposed on unmount to guarantee zero GPU memory leaks.
 */
function useTableSharedResources(tableNumber) {
  const discardPreset = DISCARD_PRESETS[Math.abs((Number(tableNumber) || 1) - 1) % DISCARD_PRESETS.length]

  const resources = useMemo(() => {
    const tableTopTex = createTableTopTexture(tableNumber)
    const cardBackTex = createUnoCardBackTexture()
    const discardTex = createUnoDiscardFaceTexture(discardPreset.hex, discardPreset.symbol)

    const geos = {
      unitBox: new THREE.BoxGeometry(1, 1, 1),
      tableLeg: new THREE.BoxGeometry(0.11, TABLE_TOP_Y - 0.08, 0.11),
      cardBox: new THREE.BoxGeometry(0.24, 0.012, 0.36),
      miniCardBox: new THREE.BoxGeometry(0.145, 0.008, 0.215),
      chairLeg: new THREE.CylinderGeometry(0.025, 0.018, 0.42, 8),
      chairSeatBase: new THREE.BoxGeometry(0.56, 0.065, 0.52),
      chairCushion: new THREE.BoxGeometry(0.5, 0.05, 0.46),
      chairBackFrame: new THREE.BoxGeometry(0.56, 0.4, 0.048),
      chairBackPad: new THREE.BoxGeometry(0.48, 0.32, 0.042),
      pawnBase: new THREE.CylinderGeometry(0.18, 0.2, 0.045, 14),
      pawnTorso: new THREE.CylinderGeometry(0.12, 0.19, 0.43, 12),
      pawnCollar: new THREE.TorusGeometry(0.12, 0.02, 8, 16),
      pawnHead: new THREE.IcosahedronGeometry(0.16, 1),
      myTeamRing: new THREE.RingGeometry(0.36, 0.44, 28),
      nameplatePlane: new THREE.PlaneGeometry(1.5, 0.59),
      floorPlane: new THREE.PlaneGeometry(32, 32),
      guideBar: new THREE.PlaneGeometry(1, 0.04),
    }

    const mats = {
      floorShadow: new THREE.ShadowMaterial({
        transparent: true,
        opacity: 0.45,
        color: '#000000',
      }),
      floorBase: new THREE.MeshStandardMaterial({
        color: '#131317',
        roughness: 0.96,
        metalness: 0,
      }),
      tableRim: new THREE.MeshStandardMaterial({
        color: '#34343F',
        roughness: 0.85,
        metalness: 0.06,
      }),
      tableApron: new THREE.MeshStandardMaterial({
        color: '#18181E',
        roughness: 0.9,
        metalness: 0.04,
      }),
      tableLeg: new THREE.MeshStandardMaterial({
        color: '#202028',
        roughness: 0.88,
        metalness: 0.05,
      }),
      chairFrame: new THREE.MeshStandardMaterial({
        color: '#25252E',
        roughness: 0.86,
        metalness: 0.05,
      }),
      collarLight: new THREE.MeshStandardMaterial({
        color: '#E4E4EA',
        roughness: 0.9,
        metalness: 0,
      }),
      myTeamGold: new THREE.MeshBasicMaterial({
        color: '#FFDE00',
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      selectedWhite: new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
      tableTopFace: new THREE.MeshStandardMaterial({
        map: tableTopTex,
        roughness: 0.92,
        metalness: 0.02,
      }),
      tableTopSide: new THREE.MeshStandardMaterial({
        color: '#25252E',
        roughness: 0.9,
        metalness: 0.04,
      }),
      cardSide: new THREE.MeshStandardMaterial({
        color: '#E4E4EA',
        roughness: 0.9,
        metalness: 0,
      }),
      cardBackFace: new THREE.MeshStandardMaterial({
        map: cardBackTex,
        roughness: 0.88,
        metalness: 0,
      }),
      cardDiscardFace: new THREE.MeshStandardMaterial({
        map: discardTex,
        roughness: 0.86,
        metalness: 0,
      }),
      guideLine: new THREE.MeshBasicMaterial({
        color: '#2C2C36',
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    }

    const tableTopMaterials = [
      mats.tableTopSide,
      mats.tableTopSide,
      mats.tableTopFace,
      mats.tableApron,
      mats.tableTopSide,
      mats.tableTopSide,
    ]
    const deckBackMaterials = [
      mats.cardSide,
      mats.cardSide,
      mats.cardBackFace,
      mats.cardSide,
      mats.cardSide,
      mats.cardSide,
    ]
    const deckDiscardMaterials = [
      mats.cardSide,
      mats.cardSide,
      mats.cardDiscardFace,
      mats.cardSide,
      mats.cardSide,
      mats.cardSide,
    ]

    return {
      geos,
      mats,
      tableTopMaterials,
      deckBackMaterials,
      deckDiscardMaterials,
      textures: [tableTopTex, cardBackTex, discardTex],
    }
  }, [tableNumber, discardPreset.hex, discardPreset.symbol])

  useEffect(() => {
    return () => {
      Object.values(resources.geos).forEach((g) => g.dispose())
      Object.values(resources.mats).forEach((m) => m.dispose())
      resources.textures.forEach((t) => t.dispose())
    }
  }, [resources])

  return resources
}

/**
 * Sleek matte Black UNO square table with 4 corner legs, subtle graphite bevel rim,
 * square floor seating guide, and center UNO card stack + discard card.
 */
function SquareTable({ metrics, shared }) {
  const { tableSize, tableHalf, seatOffset, tableTopY } = metrics
  const legInset = Math.max(0.45, tableHalf - 0.24)
  const legY = (tableTopY - 0.08) / 2
  const guideLen = seatOffset * 2 + 0.04

  const cornerLegs = [
    [-legInset, legY, -legInset],
    [legInset, legY, -legInset],
    [legInset, legY, legInset],
    [-legInset, legY, legInset],
  ]

  const deckLayers = [0, 1, 2, 3, 4, 5, 6]

  return (
    <group>
      {/* Matte dark floor surface + contact shadow receiver */}
      <mesh
        geometry={shared.geos.floorPlane}
        material={shared.mats.floorBase}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      />
      <mesh
        geometry={shared.geos.floorPlane}
        material={shared.mats.floorShadow}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        receiveShadow
      />

      {/* Subtle square seating perimeter guide on floor */}
      <group position={[0, 0.004, 0]}>
        <mesh
          geometry={shared.geos.guideBar}
          material={shared.mats.guideLine}
          position={[0, 0, -seatOffset]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[guideLen, 1, 1]}
        />
        <mesh
          geometry={shared.geos.guideBar}
          material={shared.mats.guideLine}
          position={[0, 0, seatOffset]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[guideLen, 1, 1]}
        />
        <mesh
          geometry={shared.geos.guideBar}
          material={shared.mats.guideLine}
          position={[seatOffset, 0, 0]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          scale={[guideLen, 1, 1]}
        />
        <mesh
          geometry={shared.geos.guideBar}
          material={shared.mats.guideLine}
          position={[-seatOffset, 0, 0]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          scale={[guideLen, 1, 1]}
        />
      </group>

      {/* 4 corner square table legs */}
      {cornerLegs.map((pos, idx) => (
        <mesh
          key={idx}
          geometry={shared.geos.tableLeg}
          material={shared.mats.tableLeg}
          position={pos}
          castShadow
          receiveShadow
        />
      ))}

      {/* Subtle recessed under-table apron */}
      <mesh
        geometry={shared.geos.unitBox}
        material={shared.mats.tableApron}
        position={[0, tableTopY - 0.145, 0]}
        scale={[tableSize - 0.34, 0.09, tableSize - 0.34]}
        castShadow
      />

      {/* Crisp dark-graphite outer edge rim */}
      <mesh
        geometry={shared.geos.unitBox}
        material={shared.mats.tableRim}
        position={[0, tableTopY - 0.072, 0]}
        scale={[tableSize + 0.085, 0.115, tableSize + 0.085]}
        castShadow
        receiveShadow
      />

      {/* Matte Black UNO square tabletop */}
      <mesh
        geometry={shared.geos.unitBox}
        material={shared.tableTopMaterials}
        position={[0, tableTopY - 0.056, 0]}
        scale={[tableSize, 0.112, tableSize]}
        castShadow
        receiveShadow
      />

      {/* Center stack of matte UNO cards (Draw Pile) */}
      <group position={[-0.17, tableTopY + 0.006, 0.02]}>
        {deckLayers.map((layer) => (
          <mesh
            key={layer}
            geometry={shared.geos.cardBox}
            material={shared.deckBackMaterials}
            position={[
              Math.sin(layer * 1.9) * 0.006,
              layer * 0.013,
              Math.cos(layer * 1.5) * 0.006,
            ]}
            rotation={[0, 0.14 + Math.sin(layer * 2.3) * 0.05, 0]}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Face-up matte UNO discard card beside the draw pile */}
      <mesh
        geometry={shared.geos.cardBox}
        material={shared.deckDiscardMaterials}
        position={[0.19, tableTopY + 0.01, -0.02]}
        rotation={[0, -0.34, 0]}
        castShadow
        receiveShadow
      />
    </group>
  )
}

const FAN_OFFSETS = [-2, -1, 0, 1, 2]

/**
 * Single animated player seat along one edge of the square table.
 * Slides inward along the edge normal, faces perpendicularly into the table,
 * and shows a dark-UNO Billboard nameplate (Team Badge + Player Name, no play-order numbers).
 */
function PlayerSeat({
  seat,
  metrics,
  shared,
  teamMaterial,
  elapsedRef,
  reducedMotion,
  isSelected,
  onSelectSeat,
}) {
  const chairGroupRef = useRef(null)
  const cardsGroupRef = useRef(null)
  const labelGroupRef = useRef(null)
  const labelMeshRef = useRef(null)
  const hoveredRef = useRef(false)
  const hoverScaleRef = useRef(1)

  useEffect(() => {
    return () => {
      if (hoveredRef.current) {
        hoveredRef.current = false
        document.body.style.cursor = 'auto'
      }
    }
  }, [])

  const nameplate = useMemo(() => {
    const tex = createNameplateTexture({
      displayName: seat.displayName,
      teamName: seat.teamName,
      teamHex: seat.teamHex,
      teamInk: seat.teamInk,
      isMyTeam: seat.isMyTeam,
      isSelected,
    })
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    })
    return { tex, mat }
  }, [seat.displayName, seat.teamName, seat.teamHex, seat.teamInk, seat.isMyTeam, isSelected])

  useEffect(() => {
    return () => {
      nameplate.mat.dispose()
      nameplate.tex.dispose()
    }
  }, [nameplate])

  const targetScale = metrics.seatScale
  const labelBaseScale = metrics.seatScale * (metrics.seatCount > 8 ? 0.9 : 1.0)

  const handlePointerOver = (e) => {
    e.stopPropagation()
    hoveredRef.current = true
    document.body.style.cursor = 'pointer'
  }

  const handlePointerOut = (e) => {
    e.stopPropagation()
    hoveredRef.current = false
    document.body.style.cursor = 'auto'
  }

  const handleClick = (e) => {
    e.stopPropagation()
    // Ignore orbit drag gestures so rotating the table never opens a player card accidentally
    if (e.delta <= 6) {
      onSelectSeat?.(seat)
    }
  }

  useFrame((_, delta) => {
    const t = reducedMotion ? 100 : elapsedRef.current
    const startDelay = seat.seatIndex * SEAT_STAGGER_S
    const dt = Math.min(delta, 0.05)

    const wantBoost = isSelected || hoveredRef.current ? 1.07 : 1
    hoverScaleRef.current = THREE.MathUtils.lerp(
      hoverScaleRef.current,
      wantBoost,
      1 - Math.exp(-12 * dt),
    )

    // 1. Chair + Pawn slides straight inward perpendicular to its square table edge
    if (chairGroupRef.current) {
      const rawP = (t - startDelay) / SEAT_ENTER_DURATION_S
      const clamped = Math.min(1, Math.max(0, rawP))
      const eased = easeOutBack(clamped)
      const slide = (1 - easeOutCubic(clamped)) * 1.25
      chairGroupRef.current.position.set(
        seat.x + seat.normalX * slide,
        slide * 0.16,
        seat.z + seat.normalZ * slide,
      )
      const s = clamped <= 0 ? 0.0001 : Math.max(0.0001, targetScale * eased * hoverScaleRef.current)
      chairGroupRef.current.scale.set(s, s, s)
    }

    // 2. Fanned UNO card hand pops onto the square table edge in front of the player
    if (cardsGroupRef.current) {
      const rawC = (t - (startDelay + CARDS_ENTER_DELAY_S)) / CARDS_ENTER_DURATION_S
      const clampedC = Math.min(1, Math.max(0, rawC))
      const easedC = easeOutBack(clampedC)
      const lift = (1 - easeOutCubic(clampedC)) * 0.18
      cardsGroupRef.current.position.set(seat.cardX, metrics.tableTopY + 0.035 + lift, seat.cardZ)
      const cs = clampedC <= 0 ? 0.0001 : Math.max(0.0001, targetScale * easedC)
      cardsGroupRef.current.scale.set(cs, cs, cs)
    }

    // 3. Dark-UNO Billboard nameplate fades & rises cleanly above the player token
    if (labelGroupRef.current) {
      const rawL = (t - (startDelay + LABEL_ENTER_DELAY_S)) / LABEL_ENTER_DURATION_S
      const clampedL = Math.min(1, Math.max(0, rawL))
      const easedL = easeOutBack(clampedL)
      const rise = (1 - easeOutCubic(clampedL)) * 0.2
      labelGroupRef.current.position.set(seat.x, metrics.nameplateY - rise, seat.z)
      const ls = clampedL <= 0 ? 0.0001 : Math.max(0.0001, labelBaseScale * easedL * hoverScaleRef.current)
      labelGroupRef.current.scale.set(ls, ls, ls)
      if (labelMeshRef.current?.material) {
        labelMeshRef.current.material.opacity = easeOutCubic(clampedL)
      }
    }
  })

  const legPositions = [
    [-0.21, 0.21, -0.19],
    [0.21, 0.21, -0.19],
    [-0.21, 0.21, 0.19],
    [0.21, 0.21, 0.19],
  ]

  return (
    <group>
      {/* Stylized Matte Chair + Player Token (clickable to inspect player stats) */}
      <group
        ref={chairGroupRef}
        position={[seat.x, 0, seat.z]}
        rotation={[0, seat.facingY, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {(isSelected || seat.isMyTeam) && (
          <mesh
            geometry={shared.geos.myTeamRing}
            material={isSelected ? shared.mats.selectedWhite : shared.mats.myTeamGold}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.009, 0]}
          />
        )}

        {legPositions.map((pos, idx) => (
          <mesh
            key={idx}
            geometry={shared.geos.chairLeg}
            material={shared.mats.chairFrame}
            position={pos}
            castShadow
          />
        ))}

        {/* Square-edged dark matte chair base + team-colored cushion */}
        <mesh
          geometry={shared.geos.chairSeatBase}
          material={shared.mats.chairFrame}
          position={[0, 0.43, 0]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={shared.geos.chairCushion}
          material={teamMaterial}
          position={[0, 0.478, 0]}
          castShadow
          receiveShadow
        />

        {/* Angled backrest behind the seat (-Z) */}
        <group position={[0, 0.71, -0.24]} rotation={[-0.1, 0, 0]}>
          <mesh
            geometry={shared.geos.chairBackFrame}
            material={shared.mats.chairFrame}
            castShadow
          />
          <mesh
            geometry={shared.geos.chairBackPad}
            material={teamMaterial}
            position={[0, 0.01, 0.016]}
            castShadow
          />
        </group>

        {/* Stylized Flat-Shaded Matte Player Pawn */}
        <group position={[0, 0.505, 0.03]}>
          <mesh
            geometry={shared.geos.pawnBase}
            material={shared.mats.chairFrame}
            position={[0, 0.022, 0]}
            castShadow
          />
          <mesh
            geometry={shared.geos.pawnTorso}
            material={teamMaterial}
            position={[0, 0.26, 0]}
            castShadow
          />
          <mesh
            geometry={shared.geos.pawnCollar}
            material={shared.mats.collarLight}
            position={[0, 0.485, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <mesh
            geometry={shared.geos.pawnHead}
            material={teamMaterial}
            position={[0, 0.655, 0]}
            castShadow
          />
        </group>
      </group>

      {/* Small fanned UNO card hand on the square table edge in front of the player */}
      <group
        ref={cardsGroupRef}
        position={[seat.cardX, metrics.tableTopY + 0.035, seat.cardZ]}
        rotation={[0, seat.facingY, 0]}
      >
        {FAN_OFFSETS.map((offset, idx) => (
          <mesh
            key={idx}
            geometry={shared.geos.miniCardBox}
            material={shared.deckBackMaterials}
            position={[offset * 0.052, idx * 0.002 + 0.015, Math.abs(offset) * -0.014]}
            rotation={[0.24, -offset * 0.15, offset * 0.04]}
            castShadow
          />
        ))}
      </group>

      {/* Crisp Dark-UNO Billboard Nameplate (also clickable) */}
      <group ref={labelGroupRef} position={[seat.x, metrics.nameplateY, seat.z]}>
        <Billboard follow lockX={false} lockY={false} lockZ={false}>
          <mesh
            ref={labelMeshRef}
            geometry={shared.geos.nameplatePlane}
            material={nameplate.mat}
            renderOrder={5}
            onPointerOver={handlePointerOver}
            onPointerOut={handlePointerOut}
            onClick={handleClick}
          />
        </Billboard>
      </group>
    </group>
  )
}

/**
 * High-angle isometric camera rig with subtle idle breathing/orbit and optional drag-to-rotate.
 * Starts slightly offset at a 3/4 isometric angle so all 4 square sides read clearly immediately.
 */
function IsometricCameraRig({ metrics, reducedMotion, pauseOrbit }) {
  const { camera } = useThree()
  const controlsRef = useRef(null)
  const draggingRef = useRef(false)
  const initializedRef = useRef(false)
  const targetDir = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    if (!initializedRef.current) {
      camera.position.set(metrics.cameraZ * 0.32, metrics.cameraHeight, metrics.cameraZ * 0.94)
      camera.lookAt(0, 0.35, 0)
      initializedRef.current = true
    }
  }, [camera, metrics.cameraHeight, metrics.cameraZ])

  useFrame((state, delta) => {
    const controls = controlsRef.current
    const dt = Math.min(delta, 0.05)

    const breath =
      reducedMotion || draggingRef.current || pauseOrbit
        ? 0
        : Math.sin(state.clock.elapsedTime * 0.6) * 0.14
    const desiredDist = metrics.cameraDistance + breath

    if (controls && !draggingRef.current) {
      targetDir.subVectors(camera.position, controls.target)
      const currentDist = targetDir.length()
      if (currentDist > 0.001) {
        const nextDist = THREE.MathUtils.lerp(currentDist, desiredDist, 1 - Math.exp(-4.5 * dt))
        targetDir.normalize().multiplyScalar(nextDist)
        camera.position.copy(controls.target).add(targetDir)
      }
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      target={[0, 0.35, 0]}
      enablePan={false}
      enableZoom={false}
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.65}
      minPolarAngle={0.44}
      maxPolarAngle={1.12}
      autoRotate={!reducedMotion && !pauseOrbit}
      autoRotateSpeed={0.42}
      onStart={() => {
        draggingRef.current = true
      }}
      onEnd={() => {
        draggingRef.current = false
      }}
    />
  )
}

function TableSeatingScene({
  seating,
  tableNumber,
  stageKey,
  reducedMotion,
  selectedPlayerId,
  onSelectSeat,
}) {
  const elapsedRef = useRef(0)
  const shared = useTableSharedResources(tableNumber)

  useEffect(() => {
    elapsedRef.current = 0
  }, [stageKey])

  useFrame((_, delta) => {
    elapsedRef.current += Math.min(delta, 0.05)
  })

  // One matte flat-shaded MeshStandardMaterial per unique UNO team hex (strictly disposed)
  const teamMaterials = useMemo(() => {
    const map = new Map()
    for (const seat of seating.seats) {
      if (!map.has(seat.teamHex)) {
        // Gently desaturate slightly for cohesive matte tabletop realism against #111111
        const matteColor = new THREE.Color(seat.teamHex).lerp(new THREE.Color('#1A1A1E'), 0.1)
        map.set(
          seat.teamHex,
          new THREE.MeshStandardMaterial({
            color: matteColor,
            roughness: 0.9,
            metalness: 0.03,
            flatShading: true,
          }),
        )
      }
    }
    return map
  }, [seating.seats])

  useEffect(() => {
    return () => {
      teamMaterials.forEach((mat) => mat.dispose())
    }
  }, [teamMaterials])

  const shadowExtent = Math.max(6, seating.metrics.seatOffset + 2.4)

  return (
    <>
      {/* Sleek matte Black UNO canvas backdrop matching --color-uno-black (#111111) */}
      <color attach="background" args={['#111111']} />
      <fog attach="fog" args={['#111111', seating.metrics.cameraDistance * 1.45, seating.metrics.cameraDistance * 2.8]} />

      {/* Balanced dark-studio matte lighting (zero neon/glow) */}
      <ambientLight intensity={0.78} color="#F4F4F8" />
      <hemisphereLight args={['#FFFFFF', '#16161C', 0.62]} />
      <directionalLight
        position={[5.5, 11.5, 6.5]}
        intensity={0.85}
        color="#FFFDF8"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
      />
      <directionalLight position={[-6, 6, -5]} intensity={0.32} color="#D8DCE8" />

      <SquareTable metrics={seating.metrics} shared={shared} />

      {seating.seats.map((seat) => (
        <PlayerSeat
          key={`${stageKey}:${seat.id}:${seat.seatIndex}`}
          seat={seat}
          metrics={seating.metrics}
          shared={shared}
          teamMaterial={teamMaterials.get(seat.teamHex)}
          elapsedRef={elapsedRef}
          reducedMotion={reducedMotion}
          isSelected={selectedPlayerId === seat.id}
          onSelectSeat={onSelectSeat}
        />
      ))}

      <IsometricCameraRig
        metrics={seating.metrics}
        reducedMotion={reducedMotion}
        pauseOrbit={Boolean(selectedPlayerId)}
      />
    </>
  )
}

/**
 * Listens for browser WebGL context loss inside the R3F canvas so older laptops
 * cleanly switch to the flat 2D editorial view instead of freezing on a blank canvas.
 */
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
 * Lazy-loaded React Three Fiber <Canvas> for the 3D "Here Is Your Table" square-table visualization.
 * Caps DPR at [1, 1.5] and disposes all geometries, materials, and CanvasTextures cleanly.
 */
export default function TableSeatingCanvas({
  seating,
  tableNumber = 1,
  stageKey = 'default',
  reducedMotion = false,
  selectedPlayerId = null,
  onSelectSeat = null,
  onContextLost = null,
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        fov: 38,
        near: 0.1,
        far: 90,
        position: [
          seating.metrics.cameraZ * 0.32,
          seating.metrics.cameraHeight,
          seating.metrics.cameraZ * 0.94,
        ],
      }}
      gl={{
        antialias: true,
        powerPreference: 'default',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.04,
      }}
      onPointerMissed={() => onSelectSeat?.(null)}
      style={{ width: '100%', height: '100%', touchAction: 'pan-y' }}
    >
      <WebGLContextLossGuard onContextLost={onContextLost} />
      <TableSeatingScene
        seating={seating}
        tableNumber={tableNumber}
        stageKey={stageKey}
        reducedMotion={reducedMotion}
        selectedPlayerId={selectedPlayerId}
        onSelectSeat={onSelectSeat}
      />
    </Canvas>
  )
}

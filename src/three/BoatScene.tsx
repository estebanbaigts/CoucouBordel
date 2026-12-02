import { Suspense, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor, Preload } from '@react-three/drei'
import { OceanEnvironment } from './OceanEnvironment'
import { BoatModel } from './BoatModel'
import { CameraController } from './CameraController'
import { BeatClock } from './BeatClock'
import { useStore } from '../state/store'
import { transitionEnv } from '../state/env'
import { QUALITY, LOWER, forcedQuality, type Quality } from '../state/quality'

function Ready() {
  useEffect(() => {
    // laisse 2 frames pour compiler les shaders avant de lever le rideau
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => useStore.getState().setSceneReady())))
    return () => cancelAnimationFrame(id)
  }, [])
  return null
}

function EnvDirector() {
  const tod = useStore((s) => s.tod)
  useEffect(() => transitionEnv(tod), [tod])
  return null
}

/** Densité de pixels maximale du palier, plafonnée à celle de l'écran. */
const dprMaxFor = (q: Quality) => Math.min(QUALITY[q].dprMax, window.devicePixelRatio || 1)

/**
 * Régulateur de fluidité : la résolution s'ajuste en continu pour tenir 50-60 fps ;
 * si elle est déjà au plus bas et que ça ne suffit pas, on descend d'un palier
 * (moins de contours, pas d'ombres, mer et neige allégées…).
 */
function QualityGovernor() {
  const setDpr = useThree((s) => s.setDpr)
  const quality = useStore((s) => s.quality)
  const locked = useMemo(() => forcedQuality() !== null, [])
  const max = dprMaxFor(quality)
  useEffect(() => setDpr(max), [max, setDpr])
  return (
    <PerformanceMonitor
      factor={1}
      step={0.2}
      flipflops={8}
      bounds={(refresh) => (refresh > 90 ? [55, 90] : [48, 60])}
      onChange={({ factor }) => {
        if (!locked) setDpr(1 + (max - 1) * factor)
      }}
      onDecline={({ factor }) => {
        const st = useStore.getState()
        if (!locked && factor <= 0.01 && st.quality !== 'low') st.setQuality(LOWER[st.quality])
      }}
    />
  )
}

export function BoatScene() {
  const startDpr = useMemo(() => dprMaxFor(useStore.getState().quality), [])
  return (
    <Canvas
      className="scene"
      shadows
      dpr={startDpr}
      camera={{ fov: 42, near: 0.1, far: 900, position: [40, 30, 40] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFSoftShadowMap
        // plans de découpe locaux (coupe de la coque pour la contre-soirée)
        gl.localClippingEnabled = true
      }}
      onPointerMissed={() => useStore.getState().setHovered(null)}
    >
      <QualityGovernor />
      <EnvDirector />
      <BeatClock />
      <Suspense fallback={null}>
        <OceanEnvironment />
        <BoatModel />
        <Preload all />
        <Ready />
      </Suspense>
      <CameraController />
    </Canvas>
  )
}

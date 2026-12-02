import { Suspense, useEffect } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, PerformanceMonitor, Preload } from '@react-three/drei'
import { OceanEnvironment } from './OceanEnvironment'
import { BoatModel } from './BoatModel'
import { CameraController } from './CameraController'
import { BeatClock } from './BeatClock'
import { useStore } from '../state/store'
import { transitionEnv } from '../state/env'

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

export function BoatScene() {
  const setQuality = useStore((s) => s.setQuality)
  const isMobile = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 700
  return (
    <Canvas
      className="scene"
      shadows
      dpr={[1, isMobile ? 1.5 : 1.75]}
      camera={{ fov: 42, near: 0.1, far: 900, position: [40, 30, 40] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onCreated={({ gl }) => {
        gl.shadowMap.type = THREE.PCFSoftShadowMap
        // plans de découpe locaux (coupe de la coque pour la contre-soirée)
        gl.localClippingEnabled = true
      }}
      onPointerMissed={() => useStore.getState().setHovered(null)}
    >
      <PerformanceMonitor onDecline={() => setQuality('low')} flipflops={2} />
      <AdaptiveDpr pixelated={false} />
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

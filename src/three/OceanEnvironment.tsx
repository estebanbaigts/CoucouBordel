import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Ocean } from './ocean/Ocean'
import { Floaters, Fish, Splashes, FlyingVinyls, SkyStars, Clouds } from './ocean/Floaters'
import { Sky } from './Sky'
import { Santa } from './guests/Santa'
import { Snowfall } from './Snow'
import { env } from '../state/env'
import { beat } from '../state/beat'
import { useStore } from '../state/store'
import { PAL } from './materials'

/** Lumières + brouillard pilotés par l'ambiance (jour / sunset / nuit). */
function Lights() {
  const key = useRef<THREE.DirectionalLight>(null!)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const party1 = useRef<THREE.PointLight>(null!)
  const party2 = useRef<THREE.PointLight>(null!)
  const scene = useThree((s) => s.scene)
  const quality = useStore((s) => s.quality)
  useFrame(() => {
    key.current.color.copy(env.keyLight)
    key.current.intensity = env.keyIntensity
    key.current.position.set(14, 8 + env.sunHeight * 22, 10)
    hemi.current.color.copy(env.ambient)
    hemi.current.groundColor.copy(env.waterMid)
    hemi.current.intensity = env.ambientIntensity
    if (!scene.fog) scene.fog = new THREE.Fog(env.fog, 45, 120)
    ;(scene.fog as THREE.Fog).color.copy(env.fog)
    const dj = useStore.getState().djActive ? 1 : 0
    const party = Math.max(env.night, dj * 0.5)
    party1.current.intensity = party * (12 + beat.pulse * beat.energy * 25)
    party2.current.intensity = party * (10 + beat.pulse * beat.energy * 20)
  })
  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={key}
        castShadow={quality === 'high'}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
      />
      <pointLight ref={party1} position={[3.6, 3.4, 0]} color={PAL.pink} distance={9} decay={1.6} />
      <pointLight ref={party2} position={[0.5, 5.5, 0]} color={'#6fd0ff'} distance={9} decay={1.6} />
    </>
  )
}

export function OceanEnvironment() {
  return (
    <>
      <Lights />
      <Sky />
      <Clouds />
      <Ocean />
      <Floaters />
      <Fish />
      <Splashes />
      <FlyingVinyls />
      <SkyStars />
      <Santa />
      <Snowfall />
    </>
  )
}

import * as THREE from 'three'
import gsap from 'gsap'
import type { TimeOfDay } from './store'

/**
 * État d'ambiance mutable, lu à chaque frame par le ciel, l'océan, les lumières.
 * On le tween avec GSAP entre trois presets (jour / coucher de soleil / nuit).
 */
type EnvValues = {
  skyTop: THREE.Color
  skyHorizon: THREE.Color
  sun: THREE.Color
  waterDeep: THREE.Color
  waterMid: THREE.Color
  waterLight: THREE.Color
  foam: THREE.Color
  fog: THREE.Color
  keyLight: THREE.Color
  ambient: THREE.Color
  keyIntensity: number
  ambientIntensity: number
  /** 0 = jour, 1 = nuit (allume guirlandes, étoiles, hublots). */
  night: number
  sunHeight: number
}

const c = (h: string) => new THREE.Color(h)

const PRESETS: Record<TimeOfDay, EnvValues> = {
  day: {
    skyTop: c('#1d4dff'),
    skyHorizon: c('#8fe0ff'),
    sun: c('#fff3c4'),
    waterDeep: c('#1531c9'),
    waterMid: c('#2f66ff'),
    waterLight: c('#5fc6ff'),
    foam: c('#f4fbff'),
    fog: c('#8fd8ff'),
    keyLight: c('#fff1d6'),
    ambient: c('#9fc2ff'),
    keyIntensity: 2.6,
    ambientIntensity: 1.25,
    night: 0,
    sunHeight: 0.55,
  },
  sunset: {
    skyTop: c('#2a2fd6'),
    skyHorizon: c('#ff8a4c'),
    sun: c('#ffd23f'),
    waterDeep: c('#1a24a8'),
    waterMid: c('#4a4fe0'),
    waterLight: c('#ff8fb8'),
    foam: c('#fff0dc'),
    fog: c('#ff9e7a'),
    keyLight: c('#ffa860'),
    ambient: c('#a58cff'),
    keyIntensity: 2.2,
    ambientIntensity: 1.05,
    night: 0.45,
    sunHeight: 0.08,
  },
  night: {
    skyTop: c('#060a3a'),
    skyHorizon: c('#2b2a8f'),
    sun: c('#e8f0ff'),
    waterDeep: c('#070c4a'),
    waterMid: c('#16218f'),
    waterLight: c('#3d6bff'),
    foam: c('#c9d8ff'),
    fog: c('#1c1f6e'),
    keyLight: c('#8fa8ff'),
    ambient: c('#4b4fd0'),
    keyIntensity: 1.0,
    ambientIntensity: 0.85,
    night: 1,
    sunHeight: 0.6,
  },
}

const clone = (v: EnvValues): EnvValues => {
  const o: any = {}
  for (const k in v) {
    const val = (v as any)[k]
    o[k] = val instanceof THREE.Color ? val.clone() : val
  }
  return o
}

export const env: EnvValues = clone(PRESETS.day)

let tween: gsap.core.Tween | null = null
export function transitionEnv(tod: TimeOfDay, duration = 2.4) {
  const from = clone(env)
  const to = PRESETS[tod]
  const p = { t: 0 }
  tween?.kill()
  tween = gsap.to(p, {
    t: 1,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      for (const k in to) {
        const a = (from as any)[k]
        const b = (to as any)[k]
        if (b instanceof THREE.Color) (env as any)[k].copy(a).lerp(b, p.t)
        else (env as any)[k] = a + (b - a) * p.t
      }
    },
  })
}

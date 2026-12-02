import { useMemo } from 'react'
import type * as THREE from 'three'
import { markDynamic } from '../merge'

/** Squelette commun à toutes les mascottes, animé procéduralement. */
export type Rig = {
  root: { current: THREE.Group | null }
  body: { current: THREE.Group | null }
  head: { current: THREE.Group | null }
  armL: { current: THREE.Group | null }
  armR: { current: THREE.Group | null }
  legL: { current: THREE.Group | null }
  legR: { current: THREE.Group | null }
  /** Accessoire animé (longue-vue, cadeaux, antenne…). */
  prop: { current: THREE.Group | null }
  pupils: THREE.Object3D[]
  /** hauteur totale (pour placer l'étiquette du nom) */
  height: number
}

/** Ref qui marque son groupe comme mobile (pour la fusion de géométries, voir merge.ts). */
function dynamicRef(): { current: THREE.Group | null } {
  let value: THREE.Group | null = null
  return {
    get current() {
      return value
    },
    set current(o) {
      value = o
      markDynamic(o)
    },
  }
}

export function useRig(height: number): Rig {
  return useMemo(
    () => ({
      root: dynamicRef(),
      body: dynamicRef(),
      head: dynamicRef(),
      armL: dynamicRef(),
      armR: dynamicRef(),
      legL: dynamicRef(),
      legR: dynamicRef(),
      prop: dynamicRef(),
      pupils: [],
      height,
    }),
    [height],
  )
}

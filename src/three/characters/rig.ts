import { useMemo } from 'react'
import * as THREE from 'three'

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

export function useRig(height: number): Rig {
  return useMemo(
    () => ({
      root: { current: null },
      body: { current: null },
      head: { current: null },
      armL: { current: null },
      armR: { current: null },
      legL: { current: null },
      legR: { current: null },
      prop: { current: null },
      pupils: [],
      height,
    }),
    [height],
  )
}

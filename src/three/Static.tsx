import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type * as THREE from 'three'
import { mergeTree } from './merge'
import { useStore } from '../state/store'
import { QUALITY } from '../state/quality'

/**
 * Fusionne tout ce qu'il contient (voir merge.ts) après le premier rendu : les pièces
 * fixes par matière, et celles des groupes mobiles marqués (markDynamic) dans leur groupe.
 * Rien ne change à l'image, mais il y a beaucoup moins d'appels de dessin.
 */
export function Static({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!)
  const inkMin = useStore((s) => QUALITY[s.quality].inkMin)
  useLayoutEffect(() => mergeTree(ref.current, inkMin), [inkMin])
  return <group ref={ref}>{children}</group>
}

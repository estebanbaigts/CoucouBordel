import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { toCreasedNormals } from 'three-stdlib'
import { PAL } from './materials'
import { useStore } from '../state/store'
import { QUALITY } from '../state/quality'
import { outlineMaterial } from './merge'

/**
 * Contour « encre » façon illustration (inverted hull) : une copie de l'objet,
 * gonflée de `w` mètres et dessinée par l'arrière dans la couleur de l'encre.
 * L'épaisseur est aussi notée sur l'objet, pour que la fusion (<Static>) la reprenne.
 */
export function Ink({ w = 0.035, color = PAL.ink }: { w?: number; color?: string }) {
  // les contours les plus fins sautent en qualité réduite
  const min = useStore((s) => QUALITY[s.quality].inkMin)
  const ref = useRef<THREE.Group>(null!)
  useLayoutEffect(() => {
    const group = ref.current
    const parent = group.parent as THREE.Mesh | null
    if (!parent?.geometry) return
    parent.userData.ink = { w, color }
    if (w < min) return
    const geometry = toCreasedNormals(parent.geometry, 0.6)
    const hull = new THREE.Mesh(geometry, outlineMaterial(w, color))
    group.add(hull)
    return () => {
      group.remove(hull)
      geometry.dispose()
    }
  }, [w, color, min])
  return <group ref={ref} />
}

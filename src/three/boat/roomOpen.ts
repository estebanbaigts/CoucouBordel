import { useRef, type RefObject } from 'react'
import type * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

/**
 * Ouverture des salles (0 = fermée, 1 = ouverte), mise à jour par le rideau de fer
 * de la Main Room et par la coupe de la coque. Tant qu'une salle est fermée, son
 * intérieur est invisible de partout : on ne le dessine pas du tout.
 */
export const roomOpen = { main: 0, contre: 0 }

/** Ref de groupe affiché seulement quand la salle est (même un peu) ouverte. */
export function useRoomVisibility(room: keyof typeof roomOpen): RefObject<THREE.Group> {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.visible = roomOpen[room] > 0.005
  })
  return ref
}

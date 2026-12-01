import type { ThreeEvent } from '@react-three/fiber'
import { useStore } from '../state/store'

/** Handlers standardisés pour un objet cliquable de la scène. */
export function interactive(id: string, onClick?: () => void) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation()
      useStore.getState().setHovered(id)
    },
    onPointerOut: () => {
      if (useStore.getState().hovered === id) useStore.getState().setHovered(null)
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation()
      useStore.getState().poke(id)
      onClick?.()
    },
  }
}

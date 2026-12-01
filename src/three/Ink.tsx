import { Outlines } from '@react-three/drei'
import { PAL } from './materials'

/** Contour « encre » façon illustration (inverted hull). */
export function Ink({ w = 0.035, color = PAL.ink }: { w?: number; color?: string }) {
  return <Outlines thickness={w} color={color} angle={0.6} />
}

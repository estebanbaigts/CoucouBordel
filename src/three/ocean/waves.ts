import { HALF_BEAM, HALF_LENGTH } from '../boat/layout'

/**
 * Fonction de houle partagée entre le shader de l'océan (GLSL) et la
 * physique du bateau (JS) — garantit que le bateau flotte sur les MÊMES vagues.
 * Le bateau reste à l'origine ; c'est la mer qui défile (vitesse SAIL_SPEED).
 */
export const SAIL_SPEED = 1.6

// [dirX, dirZ, frequence, amplitude, vitesse]
export const WAVES: [number, number, number, number, number][] = [
  [1.0, 0.25, 0.16, 0.42, 1.1],
  [0.6, -0.8, 0.27, 0.22, 1.5],
  [-0.3, 1.0, 0.41, 0.12, 1.9],
  [0.9, 0.5, 0.74, 0.06, 2.6],
]

export function waveHeight(x: number, z: number, t: number, ampScale = 1) {
  const sx = x + t * SAIL_SPEED
  let h = 0
  for (const [dx, dz, f, a, s] of WAVES) {
    const l = Math.hypot(dx, dz)
    h += a * Math.sin(((sx * dx + z * dz) / l) * f + t * s * f * 1.2)
  }
  return h * ampScale
}

/** Version GLSL générée depuis le même tableau. */
export const WAVES_GLSL = /* glsl */ `
float waveHeight(vec2 p, float t) {
  p.x += t * ${SAIL_SPEED.toFixed(3)};
  float h = 0.0;
  ${WAVES.map(([dx, dz, f, a, s]) => {
    const l = Math.hypot(dx, dz)
    return `h += ${a.toFixed(4)} * sin(dot(p, vec2(${(dx / l).toFixed(4)}, ${(dz / l).toFixed(4)})) * ${f.toFixed(4)} + t * ${(s * f * 1.2).toFixed(4)});`
  }).join('\n  ')}
  return h;
}
`

/** Distance « elliptique » à la coque (pour lisser la mer et dessiner l'écume). */
export const HULL_HALF_LENGTH = HALF_LENGTH + 0.4
export const HULL_HALF_BEAM = HALF_BEAM + 0.1

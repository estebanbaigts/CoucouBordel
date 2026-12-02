import * as THREE from 'three'

/**
 * Matériaux « cartoon peint » : MeshToonMaterial + gradient 3 tons
 * + texture procédurale de coups de pinceau (multipliée à la couleur).
 * Les matériaux sont mis en cache par couleur pour limiter les draw states.
 */
let gradient: THREE.DataTexture | null = null
export function toonGradient() {
  if (gradient) return gradient
  const data = new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255])
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat)
  gradient.minFilter = THREE.NearestFilter
  gradient.magFilter = THREE.NearestFilter
  gradient.needsUpdate = true
  return gradient
}

let brush: THREE.CanvasTexture | null = null
/** Texture de « peinture » : grain + coups de pinceau, valeurs ~0.78..1. */
export function brushTexture() {
  if (brush) return brush
  const s = 256
  const cv = document.createElement('canvas')
  cv.width = cv.height = s
  const g = cv.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, s, s)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 260; i++) {
    const x = rnd() * s,
      y = rnd() * s
    const len = 10 + rnd() * 50
    const ang = (rnd() - 0.5) * 0.9
    const shade = 205 + Math.floor(rnd() * 50)
    g.strokeStyle = `rgba(${shade},${shade},${shade},${0.25 + rnd() * 0.35})`
    g.lineWidth = 2 + rnd() * 7
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + len * 0.5, y + Math.sin(ang) * len * 0.4 + (rnd() - 0.5) * 8, x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    g.stroke()
  }
  const img = g.getImageData(0, 0, s, s)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 22
    img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(190, Math.min(255, img.data[i] + n))
  }
  g.putImageData(img, 0, 0)
  brush = new THREE.CanvasTexture(cv)
  brush.wrapS = brush.wrapT = THREE.RepeatWrapping
  brush.colorSpace = THREE.SRGBColorSpace
  brush.anisotropy = 4
  return brush
}

const cache = new Map<string, THREE.MeshToonMaterial>()
export function toon(color: string, opts: { emissive?: string; emissiveIntensity?: number; painted?: boolean; side?: THREE.Side } = {}) {
  const key = `${color}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}|${opts.painted ?? true}|${opts.side ?? 0}`
  let m = cache.get(key)
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color,
      gradientMap: toonGradient(),
      map: opts.painted === false ? null : brushTexture(),
      emissive: opts.emissive ?? '#000000',
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      side: opts.side ?? THREE.FrontSide,
    })
    // couleur fixe et sans lueur : peut être « cuite » dans les sommets lors de la fusion (merge.ts)
    m.userData.bakeable = !opts.emissive || (opts.emissiveIntensity ?? 0) === 0
    cache.set(key, m)
  }
  return m
}

/** Palette issue de l'affiche. */
export const PAL = {
  ink: '#16124a',
  electric: '#2346ff',
  sky: '#6fd0ff',
  cream: '#fff1cf',
  snow: '#f7fbff',
  red: '#e8332a',
  orange: '#ff7a1a',
  yellow: '#ffd23f',
  pink: '#ff5fa8',
  softPink: '#ffc2dc',
  hull: '#159a7a',
  hullDark: '#0d6b5e',
  wood: '#c9733a',
  woodDark: '#8a4a26',
  black: '#1a1a2e',
}

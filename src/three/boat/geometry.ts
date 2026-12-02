import * as THREE from 'three'
import { DECK_Y, HALF_BEAM, HULL_LENGTH } from './layout'

/**
 * Géométrie de la coque : un « loft » de sections transversales en U
 * le long de la longueur, avec étrave relevée, poupe arrondie (remorqueur)
 * et couleurs de sommets (carène rouge / liseré jaune / bordé vert).
 */
export const HULL = {
  length: HULL_LENGTH,
  halfBeam: HALF_BEAM,
  deckY: DECK_Y,
}

const L = HULL.length
const B = HULL.halfBeam

export const xAt = (u: number) => -L / 2 + u * L

/** Demi-largeur de la coque à la position u (0 = poupe, 1 = étrave). */
export function halfBeamAt(u: number) {
  if (u < 0.14) return B * Math.sqrt(Math.max(0, 1 - ((0.14 - u) / 0.14) ** 2))
  if (u > 0.5) return B * Math.pow(Math.max(0, 1 - ((u - 0.5) / 0.5) ** 2), 0.62)
  return B
}
/** Hauteur du liston (bord supérieur) — relevée vers l'étrave. */
export function sheerAt(u: number) {
  return HULL.deckY + 0.15 + 1.05 * Math.max(0, (u - 0.55) / 0.45) ** 2 + 0.3 * Math.max(0, (0.22 - u) / 0.22) ** 2
}
/** Quille : coque profonde au milieu (place pour la contre-soirée), qui remonte aux extrémités. */
export function keelAt(u: number) {
  return -2.2 + 1.6 * Math.abs(u - 0.48) ** 2.6 * 6.5
}

/** Position u (0 = poupe, 1 = étrave) d'une abscisse x du bateau. */
export const uAt = (x: number) => (x + L / 2) / L

/**
 * Demi-largeur intérieure de la coque à l'abscisse x et à la hauteur y
 * (inverse de la section en U utilisée pour la coque). Sert aux salles dans la coque.
 */
export function hullHalfWidthAt(x: number, y: number) {
  const u = uAt(x)
  const top = sheerAt(u)
  const bot = keelAt(u)
  if (y >= top) return halfBeamAt(u)
  if (y <= bot) return 0
  const c = Math.pow((top - y) / (top - bot), 1 / 0.75)
  const s = Math.sqrt(Math.max(0, 1 - c * c))
  return halfBeamAt(u) * Math.pow(s, 0.55) * (1 + 0.06 * c)
}

export function buildHullGeometry(segU = 120, segV = 40) {
  const pos: number[] = []
  const col: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const cRed = new THREE.Color('#e8332a')
  const cYellow = new THREE.Color('#ffd23f')
  const cGreen = new THREE.Color('#159a7a')
  const cGreenDark = new THREE.Color('#0f7d68')
  const cCream = new THREE.Color('#fff1cf')
  const tmp = new THREE.Color()
  for (let i = 0; i <= segU; i++) {
    const u = i / segU
    const x = xAt(u)
    const w = Math.max(halfBeamAt(u), 0.001)
    const top = sheerAt(u)
    const bot = keelAt(u)
    for (let j = 0; j <= segV; j++) {
      const phi = -Math.PI / 2 + (j / segV) * Math.PI
      const s = Math.sin(phi)
      const c = Math.cos(phi)
      // flancs bombés + fond arrondi
      const z = w * Math.sign(s) * Math.pow(Math.abs(s), 0.55) * (1 + 0.06 * c)
      const y = top - (top - bot) * Math.pow(c, 0.75)
      pos.push(x, y, z)
      uv.push(u * 6, j / segV)
      // couleurs : carène rouge sous la flottaison, liseré jaune, bordé vert, liston crème
      if (y < -0.05) tmp.copy(cRed)
      else if (y < 0.16) tmp.copy(cYellow)
      else if (y > top - 0.16) tmp.copy(cCream)
      else tmp.copy(cGreen).lerp(cGreenDark, Math.max(0, 0.5 - y) * 0.8)
      col.push(tmp.r, tmp.g, tmp.b)
    }
  }
  for (let i = 0; i < segU; i++)
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j
      const b = a + segV + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Contour du pont (vu de dessus) à une marge donnée de la coque. */
export function deckOutline(inset = 0.12, steps = 80): THREE.Vector2[] {
  const pts: THREE.Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const u = 0.004 + (i / steps) * 0.992
    pts.push(new THREE.Vector2(xAt(u), Math.max(0, halfBeamAt(u) - inset)))
  }
  for (let i = steps; i >= 0; i--) {
    const u = 0.004 + (i / steps) * 0.992
    pts.push(new THREE.Vector2(xAt(u), -Math.max(0, halfBeamAt(u) - inset)))
  }
  return pts
}

/** Lattes de pont : texture canvas (bois peint). */
let deckTex: THREE.CanvasTexture | null = null
export function deckTexture() {
  if (deckTex) return deckTex
  const cv = document.createElement('canvas')
  cv.width = 512
  cv.height = 512
  const g = cv.getContext('2d')!
  const planks = 10
  for (let i = 0; i < planks; i++) {
    const shade = 0.88 + ((i * 37) % 11) / 90
    g.fillStyle = `rgb(${Math.round(232 * shade)},${Math.round(150 * shade)},${Math.round(92 * shade)})`
    g.fillRect(0, (i * 512) / planks, 512, 512 / planks)
    g.fillStyle = 'rgba(110,50,25,0.75)'
    g.fillRect(0, (i * 512) / planks, 512, 4)
    // joints décalés
    const off = (i * 173) % 512
    g.fillRect(off, (i * 512) / planks, 4, 512 / planks)
    // veinures peintes
    g.strokeStyle = 'rgba(150,70,35,0.25)'
    g.lineWidth = 2
    for (let k = 0; k < 4; k++) {
      const y = (i * 512) / planks + 10 + k * 11
      g.beginPath()
      g.moveTo(0, y)
      g.bezierCurveTo(150, y + 4, 300, y - 4, 512, y + 2)
      g.stroke()
    }
  }
  deckTex = new THREE.CanvasTexture(cv)
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping
  deckTex.colorSpace = THREE.SRGBColorSpace
  deckTex.anisotropy = 8
  return deckTex
}

/** Tube lisse le long d'une polyligne. */
export function tubeAlong(points: THREE.Vector3[], radius: number, closed = false, seg = 64, radial = 8) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.2)
  return new THREE.TubeGeometry(curve, seg, radius, radial, closed)
}

/** Courbe de chaînette (guirlande qui pend) entre deux points. */
export function catenary(a: THREE.Vector3, b: THREE.Vector3, sag: number, n = 24) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = a.clone().lerp(b, t)
    p.y -= sag * 4 * t * (1 - t)
    pts.push(p)
  }
  return pts
}

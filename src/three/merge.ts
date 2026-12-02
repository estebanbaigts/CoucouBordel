import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toCreasedNormals } from 'three-stdlib'
import { toonGradient } from './materials'

/**
 * Fusion de géométries : réduit fortement le nombre d'appels de dessin sans rien
 * changer à l'image.
 *
 * - L'arbre est découpé selon les groupes MOBILES (markDynamic : os des personnages,
 *   pupilles, objets jonglés…). Chaque morceau est fusionné dans son groupe mobile,
 *   et continue donc de bouger avec lui.
 * - Les matières toon à couleur fixe sont « cuites » : la couleur passe dans les
 *   sommets et une seule matière partagée sert pour tout le morceau, quelles que
 *   soient ses couleurs. Les autres matières (lueurs animées, textures) sont
 *   fusionnées par matière.
 * - Les contours encre des pièces fusionnées sont regroupés par couleur, l'épaisseur
 *   étant portée par chaque sommet.
 */

/** Marque un groupe dont la position change : ses pièces seront fusionnées à part, dans ce groupe. */
export function markDynamic(o: THREE.Object3D | null) {
  if (o) o.userData.dynamic = true
}

/* ───────────── matières partagées ───────────── */

const outlineUniform = new Map<string, THREE.ShaderMaterial>()
const outlineAttribute = new Map<string, THREE.ShaderMaterial>()

const OUTLINE_FRAG = /* glsl */ `
  uniform vec3 color;
  void main() {
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }`

/** Contour encre (inverted hull) d'épaisseur fixe, en mètres. Utilisé par <Ink>. */
export function outlineMaterial(thickness: number, color: string) {
  const key = `${thickness}|${color}`
  let m = outlineUniform.get(key)
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { thickness: { value: thickness }, color: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `
        uniform float thickness;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * thickness, 1.0);
        }`,
      fragmentShader: OUTLINE_FRAG,
    })
    outlineUniform.set(key, m)
  }
  return m
}

/** Contour encre dont l'épaisseur est portée par chaque sommet (contours fusionnés). */
function outlineMaterialPerVertex(color: string) {
  let m = outlineAttribute.get(color)
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { color: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `
        attribute float thickness;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * thickness, 1.0);
        }`,
      fragmentShader: OUTLINE_FRAG,
    })
    outlineAttribute.set(color, m)
  }
  return m
}

const baked = new Map<string, THREE.MeshToonMaterial>()
/** Matière toon partagée qui lit la couleur dans les sommets. */
function bakedMaterial(map: THREE.Texture | null, side: THREE.Side) {
  const key = `${map?.uuid ?? 'none'}|${side}`
  let m = baked.get(key)
  if (!m) {
    m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient(), map, side })
    baked.set(key, m)
  }
  return m
}

/* ───────────── géométrie ───────────── */

/** Ne garde que position / normale / uv, sans index, dans le repère du propriétaire. */
function normalize(g: THREE.BufferGeometry, m: THREE.Matrix4) {
  const out = g.index ? g.toNonIndexed() : g.clone()
  for (const name of Object.keys(out.attributes)) if (!['position', 'normal', 'uv'].includes(name)) out.deleteAttribute(name)
  if (!out.attributes.normal) out.computeVertexNormals()
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2))
  out.morphAttributes = {}
  out.clearGroups()
  return out.applyMatrix4(m)
}

/** Attribut constant (couleur, épaisseur) sur tous les sommets. */
function fill(g: THREE.BufferGeometry, name: string, values: number[]) {
  const n = g.attributes.position.count
  const arr = new Float32Array(n * values.length)
  for (let i = 0; i < n; i++) arr.set(values, i * values.length)
  g.setAttribute(name, new THREE.Float32BufferAttribute(arr, values.length))
}

const MERGEABLE = (m: THREE.Material | THREE.Material[]) =>
  !Array.isArray(m) && (m instanceof THREE.MeshToonMaterial || m instanceof THREE.MeshBasicMaterial || m instanceof THREE.MeshPhongMaterial)

type Piece = { mesh: THREE.Mesh; owner: THREE.Object3D; rel: THREE.Matrix4; ink?: { w: number; color: string } }

/**
 * Fusionne l'arbre sous `root`. `inkMin` : épaisseur minimale des contours dessinés.
 * Renvoie une fonction qui annule la fusion (démontage).
 */
export function mergeTree(root: THREE.Object3D, inkMin: number): () => void {
  root.updateWorldMatrix(true, true)
  const buckets = new Map<string, Piece[]>()
  const inv = new THREE.Matrix4()

  root.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || o.userData.merged || o.userData.noMerge || o.userData.dynamic) return
    if (!m.visible || !MERGEABLE(m.material)) return
    if ((m as unknown as { text?: string }).text !== undefined) return // textes troika
    // propriétaire : le groupe mobile le plus proche (ou la racine), sans rien d'invisible entre les deux
    let owner: THREE.Object3D = root
    for (let p = m.parent; p; p = p.parent) {
      if (!p.visible || p.userData.noMerge) return
      if (p.userData.dynamic || p === root) {
        owner = p
        break
      }
    }
    const mat = m.material as THREE.Material
    const bake = mat instanceof THREE.MeshToonMaterial && mat.userData.bakeable
    const key = bake ? `${owner.uuid}|bake|${(mat as THREE.MeshToonMaterial).map?.uuid ?? ''}|${mat.side}` : `${owner.uuid}|${mat.uuid}`
    inv.copy(owner.matrixWorld).invert()
    const piece: Piece = { mesh: m, owner, rel: new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld), ink: m.userData.ink }
    const list = buckets.get(key)
    if (list) list.push(piece)
    else buckets.set(key, [piece])
  })

  const added: THREE.Object3D[] = []
  const hidden: THREE.Mesh[] = []
  const outlines = new Map<string, { owner: THREE.Object3D; parts: THREE.BufferGeometry[]; color: string }>()

  for (const [key, pieces] of buckets) {
    if (pieces.length < 2) continue
    const mat = pieces[0].mesh.material as THREE.Material
    const bake = key.includes('|bake|')
    const parts = pieces.map((p) => {
      const g = normalize(p.mesh.geometry, p.rel)
      if (bake) {
        const c = (p.mesh.material as THREE.MeshToonMaterial).color
        fill(g, 'color', [c.r, c.g, c.b])
      }
      return g
    })
    const geometry = mergeGeometries(parts, false)
    if (!geometry) {
      parts.forEach((g) => g.dispose())
      continue
    }
    geometry.computeBoundingSphere()
    const material = bake ? bakedMaterial((mat as THREE.MeshToonMaterial).map, mat.side) : mat
    const merged = new THREE.Mesh(geometry, material)
    merged.userData.merged = true
    merged.castShadow = pieces.some((p) => p.mesh.castShadow)
    merged.receiveShadow = pieces.some((p) => p.mesh.receiveShadow)
    pieces[0].owner.add(merged)
    added.push(merged)
    // contours des pièces fusionnées, regroupés par propriétaire et couleur
    pieces.forEach((p, i) => {
      if (p.ink && p.ink.w >= inkMin) {
        const okey = `${p.owner.uuid}|${p.ink.color}`
        let o = outlines.get(okey)
        if (!o) outlines.set(okey, (o = { owner: p.owner, parts: [], color: p.ink.color }))
        const g = parts[i].clone()
        g.deleteAttribute('color')
        fill(g, 'thickness', [p.ink.w])
        o.parts.push(g)
      }
      p.mesh.visible = false
      hidden.push(p.mesh)
    })
    parts.forEach((g) => g.dispose())
  }

  for (const o of outlines.values()) {
    const g = mergeGeometries(o.parts, false)
    o.parts.forEach((p) => p.dispose())
    if (!g) continue
    // normales lissées aux arêtes vives, pour que la coque du contour ne se déchire pas
    const hull = new THREE.Mesh(toCreasedNormals(g, 0.6), outlineMaterialPerVertex(o.color))
    hull.geometry.computeBoundingSphere()
    hull.userData.merged = true
    o.owner.add(hull)
    added.push(hull)
  }

  return () => {
    for (const a of added) {
      a.removeFromParent()
      ;(a as THREE.Mesh).geometry.dispose()
    }
    hidden.forEach((m) => (m.visible = true))
  }
}

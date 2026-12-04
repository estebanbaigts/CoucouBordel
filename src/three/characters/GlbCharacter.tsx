import { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { SkeletonUtils } from 'three-stdlib'
import type { Rig } from './rig'
import { markDynamic } from '../merge'
import { toonGradient } from '../materials'

/**
 * Personnage venu de Blender (.glb) branché sur le rig procédural.
 *
 * Dans Blender, les parties mobiles sont des objets (ou des os) NOMMÉS :
 *   body, head, armL, armR, legL, legR, prop (facultatif), pupilL, pupilR (facultatifs)
 * Chacun pivote autour de sa propre origine (épaule pour un bras, cou pour la tête…),
 * avec des rotations appliquées (Ctrl+A → Rotation) : au repos, rotation = 0.
 * Le reste du fichier peut contenir n'importe quoi : il suit son parent.
 * Voir docs/BLENDER.md.
 */
const PARTS = ['body', 'head', 'armL', 'armR', 'legL', 'legR', 'prop'] as const

/** Matières du fichier converties en toon, pour garder le rendu « dessin animé ». */
function toToon(m: THREE.Material) {
  const src = m as THREE.MeshStandardMaterial
  const t = new THREE.MeshToonMaterial({
    color: src.color ?? new THREE.Color('#ffffff'),
    map: src.map ?? null,
    gradientMap: toonGradient(),
  })
  t.name = src.name
  return t
}

export function GlbCharacter({ rig, url, scale = 1 }: { rig: Rig; url: string; scale?: number }) {
  const { scene } = useGLTF(url)
  // une copie par personnage (le même fichier peut servir deux fois)
  const model = useMemo(() => {
    const copy = SkeletonUtils.clone(scene)
    copy.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(toToon) : toToon(mesh.material)
        mesh.castShadow = true
      }
    })
    return copy
  }, [scene])

  useLayoutEffect(() => {
    const missing: string[] = []
    for (const part of PARTS) {
      const node = model.getObjectByName(part) as THREE.Group | undefined
      if (!node) {
        if (part !== 'prop') missing.push(part)
        // pièce absente : un groupe vide, pour que l'animation tourne quand même
        rig[part].current = new THREE.Group()
        continue
      }
      rig[part].current = node
    }
    rig.pupils.length = 0
    for (const name of ['pupilL', 'pupilR']) {
      const p = model.getObjectByName(name)
      if (p) {
        markDynamic(p)
        rig.pupils.push(p)
      }
    }
    if (missing.length) console.warn(`[${url}] pièces introuvables dans le .glb : ${missing.join(', ')} (voir docs/BLENDER.md)`)
  }, [model, rig, url])

  return (
    <group ref={rig.root}>
      <primitive object={model} scale={scale} />
    </group>
  )
}

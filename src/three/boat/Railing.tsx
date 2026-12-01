import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon, PAL } from '../materials'
import { tubeAlong } from './geometry'
import { Ink } from '../Ink'

type Props = {
  /** Points au niveau du sol (pied des poteaux). */
  path: THREE.Vector3[]
  height?: number
  spacing?: number
  closed?: boolean
  color?: string
  snow?: boolean
}

/** Rambarde : poteaux instanciés + main courante + liseré de neige bosselé. */
export function Railing({ path, height = 0.6, spacing = 0.5, closed = false, color = PAL.cream, snow = true }: Props) {
  const posts = useRef<THREE.InstancedMesh>(null!)
  const lumps = useRef<THREE.InstancedMesh>(null!)
  const { top, mid, snowGeo, samples, lumpSamples } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(path, closed, 'catmullrom', 0.2)
    const len = curve.getLength()
    const n = Math.max(2, Math.round(len / spacing))
    const samples = curve.getSpacedPoints(n)
    const up = (dy: number) => samples.map((p) => p.clone().add(new THREE.Vector3(0, dy, 0)))
    const seg = Math.max(16, n * 3)
    const top = tubeAlong(up(height), 0.055, closed, seg)
    const mid = tubeAlong(up(height * 0.5), 0.028, closed, seg, 6)
    const snowGeo = tubeAlong(up(height + 0.05), 0.07, closed, seg)
    const lumpSamples = curve.getSpacedPoints(Math.round(len / 0.35)).map((p) => p.clone().add(new THREE.Vector3(0, height + 0.08, 0)))
    return { top, mid, snowGeo, samples, lumpSamples }
  }, [path, height, spacing, closed])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    samples.forEach((p, i) => {
      m.compose(p.clone().add(new THREE.Vector3(0, height / 2, 0)), new THREE.Quaternion(), new THREE.Vector3(1, height, 1))
      posts.current.setMatrixAt(i, m)
    })
    posts.current.instanceMatrix.needsUpdate = true
    if (lumps.current) {
      let s = 3
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647
      lumpSamples.forEach((p, i) => {
        const k = 0.6 + r() * 0.7
        m.compose(p, new THREE.Quaternion(), new THREE.Vector3(k * 1.3, k * 0.7, k * 1.3))
        lumps.current.setMatrixAt(i, m)
      })
      lumps.current.instanceMatrix.needsUpdate = true
    }
  }, [samples, lumpSamples, height])

  return (
    <group>
      <instancedMesh ref={posts} args={[undefined, undefined, samples.length]} material={toon(color)} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 1, 6]} />
      </instancedMesh>
      <mesh geometry={top} material={toon(color)}>
        <Ink w={0.025} />
      </mesh>
      <mesh geometry={mid} material={toon(color)} />
      {snow && (
        <>
          <mesh geometry={snowGeo} material={toon(PAL.snow)} />
          <instancedMesh ref={lumps} args={[undefined, undefined, lumpSamples.length]} material={toon(PAL.snow)}>
            <sphereGeometry args={[0.09, 8, 6]} />
          </instancedMesh>
        </>
      )}
    </group>
  )
}

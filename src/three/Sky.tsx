import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { env } from '../state/env'

const vert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}
`
const frag = /* glsl */ `
uniform vec3 uTop, uHorizon, uSun, uFog;
uniform float uSunH, uNight, uTime;
varying vec3 vDir;
float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  // dégradé à bandes douces (aplat d'affiche)
  float t = pow(smoothstep(-0.02, 0.75, h), 0.7);
  t = floor(t * 7.0 + 0.5) / 7.0 * 0.35 + t * 0.65;
  vec3 col = mix(uHorizon, uTop, t);
  // soleil / lune : disque plein + halo en anneaux
  vec3 sd = normalize(vec3(-0.55, uSunH, -0.75));
  float a = dot(d, sd);
  float disc = smoothstep(0.9975, 0.9982, a);
  float halo = smoothstep(0.985, 0.99, a) * 0.25 + smoothstep(0.95, 0.96, a) * 0.12;
  col = mix(col, uSun, clamp(disc + halo * (1.0 - uNight * 0.6), 0.0, 1.0));
  // étoiles la nuit
  vec3 g = floor(d * 260.0);
  vec3 f = fract(d * 260.0) - 0.5;
  float s = step(0.994, hash(g)) * smoothstep(0.32, 0.08, length(f)) * smoothstep(0.05, 0.3, h);
  float tw = 0.6 + 0.4 * sin(uTime * 3.0 + hash(g + 3.0) * 30.0);
  col += vec3(1.0, 0.95, 0.8) * s * tw * uNight;
  // fondu vers le brouillard sous l'horizon
  col = mix(col, uFog, 1.0 - smoothstep(-0.05, 0.06, h));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export function Sky() {
  const mat = useRef<THREE.ShaderMaterial>(null!)
  const uniforms = useMemo(
    () => ({
      uTop: { value: env.skyTop.clone() },
      uHorizon: { value: env.skyHorizon.clone() },
      uSun: { value: env.sun.clone() },
      uFog: { value: env.fog.clone() },
      uSunH: { value: env.sunHeight },
      uNight: { value: 0 },
      uTime: { value: 0 },
    }),
    [],
  )
  useFrame((s) => {
    const u = mat.current.uniforms
    u.uTop.value.copy(env.skyTop)
    u.uHorizon.value.copy(env.skyHorizon)
    u.uSun.value.copy(env.sun)
    u.uFog.value.copy(env.fog)
    u.uSunH.value = env.sunHeight
    u.uNight.value = env.night
    u.uTime.value = s.clock.elapsedTime
  })
  return (
    <mesh scale={400} frustumCulled={false} renderOrder={-2}>
      <sphereGeometry args={[1, 48, 24]} />
      <shaderMaterial ref={mat} side={THREE.BackSide} depthWrite={false} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
    </mesh>
  )
}

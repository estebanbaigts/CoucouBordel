import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { HALF_LENGTH, HOLD } from '../boat/layout'
import { WAVES_GLSL, HULL_HALF_LENGTH, HULL_HALF_BEAM, SAIL_SPEED } from './waves'
import { env } from '../../state/env'
import { useStore } from '../../state/store'
import { beat } from '../../state/beat'

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), d = hash(i+vec2(1,1));
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
}
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
`

const vert = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uCut;
varying vec3 vWorld;
varying float vH;
varying float vHull;
${WAVES_GLSL}
void main(){
  vec3 p = position;
  float d = length(vec2(p.x / ${HULL_HALF_LENGTH.toFixed(2)}, p.z / ${HULL_HALF_BEAM.toFixed(2)}));
  vHull = d;
  float calm = mix(0.35, 1.0, smoothstep(0.9, 2.6, d));
  float h = waveHeight(p.xz, uTime) * calm * uAmp;
  // coupe de la contre-soirée : la mer s'abaisse devant l'ouverture tribord
  float inX = smoothstep(${(HOLD.x0 - 2).toFixed(2)}, ${HOLD.x0.toFixed(2)}, p.x) * (1.0 - smoothstep(${HOLD.x1.toFixed(2)}, ${(HOLD.x1 + 2).toFixed(2)}, p.x));
  h -= uCut * 2.1 * inX * smoothstep(0.0, 2.5, p.z) * (1.0 - smoothstep(3.5, 9.0, p.z));
  p.y += h;
  vH = h;

  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

const frag = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep, uMid, uLight, uFoam, uFog, uSun;
uniform vec3 uSunDir;
uniform float uFogNear, uFogFar, uNight, uBeat, uAmp, uCut;
varying vec3 vWorld;
varying float vHull;
${NOISE}
${WAVES_GLSL}
void main(){
  // pas d'eau dans l'emprise de la cale (visible seulement par la coupe de la coque)
  if (vWorld.x > ${HOLD.x0.toFixed(2)} && vWorld.x < ${HOLD.x1.toFixed(2)} && abs(vWorld.z) < 2.0) discard;
  // houle recalculée par pixel : pas de facettes visibles du maillage
  float calm = mix(0.35, 1.0, smoothstep(0.9, 2.6, vHull));
  float h0 = waveHeight(vWorld.xz, uTime) * calm * uAmp;
  float e = 0.25;
  float hx = waveHeight(vWorld.xz + vec2(e, 0.0), uTime) * calm * uAmp;
  float hz = waveHeight(vWorld.xz + vec2(0.0, e), uTime) * calm * uAmp;
  vec3 n = normalize(vec3(h0 - hx, e, h0 - hz));
  float vH = h0;
  vec2 sp = vWorld.xz + vec2(uTime * ${SAIL_SPEED.toFixed(3)}, 0.0);

  // bandes « peintes » selon la hauteur de la vague + éclairage
  float lit = clamp(dot(n, normalize(uSunDir)), 0.0, 1.0);
  float hv = vH * 1.6 + lit * 0.9 + (fbm(sp * 0.35) - 0.5) * 0.7;
  vec3 col = uDeep;
  col = mix(col, uMid, smoothstep(0.05, 0.12, hv));
  col = mix(col, uLight, smoothstep(0.75, 0.82, hv));

  // traits de pinceau en courbes de niveau (comme les vagues dessinées de l'affiche)
  float contour = fract(vH * 3.2 + fbm(sp * vec2(0.18, 0.5)) * 1.4);
  float stroke = smoothstep(0.0, 0.05, contour) * (1.0 - smoothstep(0.08, 0.14, contour));
  col = mix(col, uLight * 1.12, stroke * 0.55);

  // écume sur les crêtes
  float crestN = fbm(sp * 1.3);
  float crest = smoothstep(0.52, 0.58, vH + (crestN - 0.5) * 0.3) * smoothstep(0.35, 0.6, fbm(sp * 3.1 + 7.0));
  // anneau d'écume autour de la coque
  float ring = (1.0 - smoothstep(1.0, 1.22 + fbm(sp * 2.0) * 0.25, vHull)) * smoothstep(0.82, 0.96, vHull);
  // sillage derrière la poupe (x négatif)
  float behind = -vWorld.x - ${(HALF_LENGTH - 0.6).toFixed(2)};
  float spread = 0.9 + behind * 0.28;
  float wake = step(0.0, behind) * (1.0 - smoothstep(spread * 0.6, spread, abs(vWorld.z)))
             * smoothstep(0.42, 0.7, fbm(sp * vec2(0.7, 2.2) + vec2(0.0, uTime * 0.3)))
             * (1.0 - smoothstep(10.0, 34.0, behind));
  // vagues d'étrave (V devant)
  float bowX = vWorld.x - ${(HALF_LENGTH - 0.4).toFixed(2)};
  float vline = abs(abs(vWorld.z) - (-bowX) * 0.55 - 1.2);
  float bowWave = step(bowX, 0.6) * (1.0 - smoothstep(0.0, 0.55, vline)) * (1.0 - smoothstep(0.0, 14.0, -bowX))
                * smoothstep(0.35, 0.6, fbm(sp * 1.6));
  float cutX = smoothstep(${(HOLD.x0 - 1).toFixed(2)}, ${HOLD.x0.toFixed(2)}, vWorld.x) * (1.0 - smoothstep(${HOLD.x1.toFixed(2)}, ${(HOLD.x1 + 1).toFixed(2)}, vWorld.x)) * step(0.0, vWorld.z);
  ring *= 1.0 - uCut * cutX;
  crest *= 1.0 - uCut * cutX * (1.0 - smoothstep(3.0, 7.0, vWorld.z));
  float foam = max(max(crest, ring), max(wake, bowWave));
  col = mix(col, uFoam, foam);

  // reflet du soleil stylisé (paillettes)
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 r = reflect(-normalize(uSunDir), n);
  float spec = pow(max(dot(r, v), 0.0), 90.0);
  float sparkle = step(0.55, spec * (0.6 + vnoise(sp * 6.0 + uTime)));
  col = mix(col, uSun, sparkle * 0.9);

  // la nuit : reflets colorés des guirlandes qui pulsent au beat
  float nearBoat = 1.0 - smoothstep(1.1, 3.2, vHull);
  // traînées de reflets étirées (comme des lumières sur l'eau), pas de motif en grille
  vec2 rp = vec2(vWorld.x * 0.35 + uTime * 0.2, vWorld.z * 3.5 + vH * 6.0);
  float streak = smoothstep(0.62, 0.85, fbm(rp)) * smoothstep(0.2, 0.6, lit + 0.3);
  vec3 party = mix(vec3(1.0, 0.37, 0.66), vec3(1.0, 0.82, 0.25), smoothstep(0.3, 0.7, fbm(vWorld.xz * 0.15)));
  col += party * nearBoat * uNight * (0.35 + uBeat * 0.4) * streak;

  float dist = length(vWorld - cameraPosition);
  float fogF = smoothstep(uFogNear, uFogFar, dist);
  col = mix(col, uFog, fogF);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

export function Ocean() {
  const quality = useStore((s) => s.quality)
  const reduced = useStore((s) => s.reducedMotion)
  const mat = useRef<THREE.ShaderMaterial>(null!)
  const geo = useMemo(() => {
    const seg = quality === 'high' ? 280 : 140
    const g = new THREE.PlaneGeometry(220, 220, seg, seg)
    g.rotateX(-Math.PI / 2)
    return g
  }, [quality])
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAmp: { value: 1 },
      uCut: { value: 0 },
      uDeep: { value: env.waterDeep.clone() },
      uMid: { value: env.waterMid.clone() },
      uLight: { value: env.waterLight.clone() },
      uFoam: { value: env.foam.clone() },
      uFog: { value: env.fog.clone() },
      uSun: { value: env.sun.clone() },
      uSunDir: { value: new THREE.Vector3(0.6, 0.55, 0.3) },
      uFogNear: { value: 40 },
      uFogFar: { value: 105 },
      uNight: { value: 0 },
      uBeat: { value: 0 },
    }),
    [],
  )
  useFrame((state, dt) => {
    const u = mat.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uAmp.value = reduced ? 0.4 : 1
    const cutTarget = useStore.getState().camMode === 'contre' ? 1 : 0
    u.uCut.value += (cutTarget - u.uCut.value) * Math.min(1, dt * 2.5)
    u.uDeep.value.copy(env.waterDeep)
    u.uMid.value.copy(env.waterMid)
    u.uLight.value.copy(env.waterLight)
    u.uFoam.value.copy(env.foam)
    u.uFog.value.copy(env.fog)
    u.uSun.value.copy(env.sun)
    u.uSunDir.value.set(0.6, Math.max(0.12, env.sunHeight), 0.35)
    u.uNight.value = env.night
    u.uBeat.value = beat.pulse * beat.energy
  })
  return (
    <mesh geometry={geo} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
    </mesh>
  )
}

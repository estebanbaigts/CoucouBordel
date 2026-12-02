import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import type { Rig } from './rig'
import { Eye, Limb, Smile, OpenMouth, Cheek, useHeartGeometry } from './parts'
import { tubeAlong } from '../boat/geometry'
import { Gift } from '../boat/Decorations'
import { useMemo } from 'react'
import { crewById } from '../../config/crew'

/* ------------------------------------------------------------------ */
/* SOBERLAND — la vigie : ciré jaune, chapeau suroît, longue-vue        */
/* ------------------------------------------------------------------ */
export function Soberland({ rig }: { rig: Rig }) {
  const L = crewById('soberland').look
  return (
    <group ref={rig.root}>
      <Limb gref={rig.legL} position={[-0.13, 0.36, 0]} len={0.18} r={0.09} color="#2346ff" end="boot" endColor={PAL.red} />
      <Limb gref={rig.legR} position={[0.13, 0.36, 0]} len={0.18} r={0.09} color="#2346ff" end="boot" endColor={PAL.red} />
      <group ref={rig.body} position={[0, 0.66, 0]}>
        <mesh material={toon(L.main)} scale={[1.05, 1, 0.95]}>
          <capsuleGeometry args={[0.33, 0.26, 6, 16]} />
          <Ink w={0.025} />
        </mesh>
        {[0.12, -0.02, -0.16].map((y) => (
          <mesh key={y} position={[0, y, 0.33]} material={toon(PAL.ink)}>
            <sphereGeometry args={[0.035, 8, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(L.accent)}>
          <torusGeometry args={[0.26, 0.08, 8, 20]} />
          <Ink w={0.015} />
        </mesh>
        <mesh position={[0.18, 0.18, 0.2]} rotation={[0.3, 0, -0.4]} material={toon(L.accent)}>
          <boxGeometry args={[0.12, 0.34, 0.06]} />
        </mesh>
        <Limb gref={rig.armL} position={[-0.38, 0.18, 0]} len={0.32} r={0.08} color={L.main} end="mitten" endColor={L.accent} />
        <Limb gref={rig.armR} position={[0.38, 0.18, 0]} len={0.32} r={0.08} color={L.main} end="mitten" endColor={L.accent} />
        <group ref={rig.head} position={[0, 0.62, 0]}>
          <mesh material={toon(L.skin)} scale={[1.08, 0.95, 1]}>
            <sphereGeometry args={[0.33, 24, 18]} />
            <Ink w={0.025} />
          </mesh>
          <Eye rig={rig} r={0.085} position={[-0.12, 0.05, 0.27]} />
          <Eye rig={rig} r={0.085} position={[0.12, 0.05, 0.27]} />
          <mesh position={[0, -0.04, 0.33]} material={toon(PAL.orange)}>
            <sphereGeometry args={[0.055, 10, 8]} />
          </mesh>
          <Smile r={0.07} position={[0, -0.12, 0.3]} />
          <Cheek position={[-0.2, -0.07, 0.27]} rotation={[0, -0.5, 0]} />
          <Cheek position={[0.2, -0.07, 0.27]} rotation={[0, 0.5, 0]} />
          {/* suroît */}
          <group position={[0, 0.2, -0.02]} rotation={[-0.25, 0, 0]}>
            <mesh material={toon(L.main)} scale={[1, 0.18, 1.1]}>
              <sphereGeometry args={[0.52, 24, 10]} />
              <Ink w={0.02} />
            </mesh>
            <mesh position={[0, 0.08, 0]} material={toon(L.main)} scale={[1, 0.75, 1]}>
              <sphereGeometry args={[0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <Ink w={0.02} />
            </mesh>
            <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(L.accent)}>
              <torusGeometry args={[0.31, 0.03, 6, 24]} />
            </mesh>
          </group>
          {/* longue-vue (pivot devant l'œil droit) */}
          <group ref={rig.prop} position={[0.12, 0.05, 0.32]}>
            <mesh position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={toon('#e0a83a')}>
              <cylinderGeometry args={[0.07, 0.05, 0.42, 14]} />
              <Ink w={0.015} />
            </mesh>
            <mesh position={[0, 0, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={toon('#c4862a')}>
              <cylinderGeometry args={[0.09, 0.075, 0.2, 14]} />
              <Ink w={0.015} />
            </mesh>
            <mesh position={[0, 0, 0.605]} material={toon('#bfe9ff')}>
              <circleGeometry args={[0.08, 14]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* JUSTE LE LOVE — tête en cœur, marinière rose, plateformes            */
/* ------------------------------------------------------------------ */
export function JusteLeLove({ rig }: { rig: Rig }) {
  const L = crewById('justelelove').look
  const heart = useHeartGeometry(0.42, 0.18)
  const smallHeart = useHeartGeometry(0.09, 0.04)
  const spring = useMemo(() => {
    const pts: THREE.Vector3[] = []
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.7
      pts.push(new THREE.Vector3(Math.cos(a) * 0.035, i * 0.008, Math.sin(a) * 0.035))
    }
    return tubeAlong(pts, 0.01, false, 80, 4)
  }, [])
  return (
    <group ref={rig.root}>
      <Limb
        gref={rig.legL}
        position={[-0.11, 0.42, 0]}
        len={0.24}
        r={0.075}
        color={L.skin}
        end="shoe"
        endColor={PAL.yellow}
        endScale={[1.1, 1.5, 1]}
      />
      <Limb
        gref={rig.legR}
        position={[0.11, 0.42, 0]}
        len={0.24}
        r={0.075}
        color={L.skin}
        end="shoe"
        endColor={PAL.yellow}
        endScale={[1.1, 1.5, 1]}
      />
      <group ref={rig.body} position={[0, 0.66, 0]}>
        <mesh material={toon(L.accent)}>
          <capsuleGeometry args={[0.24, 0.24, 6, 16]} />
          <Ink w={0.02} />
        </mesh>
        {[-0.12, 0, 0.12].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(L.main)}>
            <torusGeometry args={[0.243, 0.028, 6, 24]} />
          </mesh>
        ))}
        <Limb gref={rig.armL} position={[-0.29, 0.14, 0]} len={0.3} r={0.06} color={L.skin} end="mitten" endColor={L.skin} />
        <Limb gref={rig.armR} position={[0.29, 0.14, 0]} len={0.3} r={0.06} color={L.skin} end="mitten" endColor={L.skin} />
        <group ref={rig.head} position={[0, 0.66, 0]}>
          <mesh geometry={heart} material={toon(L.main)}>
            <Ink w={0.03} />
          </mesh>
          <Eye rig={rig} r={0.1} position={[-0.15, 0.08, 0.17]} />
          <Eye rig={rig} r={0.1} position={[0.15, 0.08, 0.17]} />
          <OpenMouth r={0.1} position={[0, -0.13, 0.232]} />
          <Cheek position={[-0.27, -0.07, 0.226]} />
          <Cheek position={[0.27, -0.07, 0.226]} />
          {/* antenne-ressort avec petit cœur */}
          <group ref={rig.prop} position={[0, 0.25, 0]}>
            <mesh geometry={spring} material={toon(PAL.ink)} />
            <mesh geometry={smallHeart} position={[0, 0.38, 0]} material={toon(PAL.red)}>
              <Ink w={0.012} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* MÄX — tête carrée, casque XXL, bonnet aux deux pompons (le tréma)    */
/* ------------------------------------------------------------------ */
export function Max({ rig }: { rig: Rig }) {
  const L = crewById('max').look
  return (
    <group ref={rig.root}>
      <Limb gref={rig.legL} position={[-0.13, 0.5, 0]} len={0.34} r={0.085} color="#2b3a9a" end="shoe" endColor={PAL.snow} />
      <Limb gref={rig.legR} position={[0.13, 0.5, 0]} len={0.34} r={0.085} color="#2b3a9a" end="shoe" endColor={PAL.snow} />
      <group ref={rig.body} position={[0, 0.82, 0]}>
        <RoundedBox args={[0.6, 0.62, 0.42]} radius={0.14} smoothness={3} material={toon(L.main)}>
          <Ink w={0.022} />
        </RoundedBox>
        {/* poche kangourou + cordons */}
        <RoundedBox args={[0.36, 0.16, 0.04]} radius={0.03} position={[0, -0.14, 0.21]} material={toon('#e8650f')} />
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.12, 0.22]} material={toon(PAL.snow)}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
          </mesh>
        ))}
        <mesh position={[0, 0.26, -0.16]} rotation={[0.5, 0, 0]} material={toon('#e8650f')} scale={[1, 0.6, 1]}>
          <torusGeometry args={[0.18, 0.07, 8, 16, Math.PI]} />
        </mesh>
        <Limb gref={rig.armL} position={[-0.35, 0.2, 0]} len={0.36} r={0.075} color={L.main} end="mitten" endColor={L.skin} />
        <Limb gref={rig.armR} position={[0.35, 0.2, 0]} len={0.36} r={0.075} color={L.main} end="mitten" endColor={L.skin} />
        <group ref={rig.head} position={[0, 0.6, 0]}>
          <RoundedBox args={[0.56, 0.5, 0.48]} radius={0.16} smoothness={4} material={toon(L.skin)}>
            <Ink w={0.022} />
          </RoundedBox>
          <Eye rig={rig} r={0.075} position={[-0.12, 0.02, 0.22]} lid={L.skin} />
          <Eye rig={rig} r={0.075} position={[0.12, 0.02, 0.22]} lid={L.skin} />
          <Smile r={0.06} position={[0.04, -0.13, 0.245]} rotation={[0, 0, Math.PI + 0.25]} />
          {/* bonnet + 2 pompons = tréma de MÄX */}
          <group position={[0, 0.22, 0]}>
            <mesh material={toon(L.accent)} scale={[1, 0.7, 0.92]}>
              <sphereGeometry args={[0.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <Ink w={0.02} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={toon('#1735c9')} scale={[1, 0.92, 1]}>
              <torusGeometry args={[0.29, 0.05, 8, 24]} />
            </mesh>
            {[-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, 0.27, 0]} material={toon(PAL.yellow)}>
                <icosahedronGeometry args={[0.075, 1]} />
                <Ink w={0.012} />
              </mesh>
            ))}
          </group>
          {/* casque */}
          <group ref={rig.prop}>
            <mesh position={[0, 0.12, 0]} material={toon(PAL.pink)}>
              <torusGeometry args={[0.33, 0.035, 8, 24, Math.PI]} />
              <Ink w={0.012} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.32, 0.0, 0]} rotation={[0, 0, (s * Math.PI) / 2]}>
                <mesh material={toon(PAL.pink)}>
                  <cylinderGeometry args={[0.14, 0.14, 0.1, 20]} />
                  <Ink w={0.015} />
                </mesh>
                <mesh position={[0, -s * 0.06, 0]} material={toon(PAL.black)}>
                  <cylinderGeometry args={[0.09, 0.09, 0.02, 20]} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* ANFYBZ — l'amphibien : yeux sur le dessus, tuba, bouée, palmes        */
/* ------------------------------------------------------------------ */
export function Anfybz({ rig }: { rig: Rig }) {
  const L = crewById('anfybz').look
  const snorkel = useMemo(
    () =>
      tubeAlong(
        [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.05, 0.08, 0),
          new THREE.Vector3(0.06, 0.3, -0.05),
          new THREE.Vector3(0.05, 0.42, -0.1),
        ],
        0.03,
        false,
        20,
        8,
      ),
    [],
  )
  return (
    <group ref={rig.root}>
      <Limb gref={rig.legL} position={[-0.17, 0.26, 0]} len={0.1} r={0.08} color={L.main} end="flipper" endColor={PAL.orange} />
      <Limb gref={rig.legR} position={[0.17, 0.26, 0]} len={0.1} r={0.08} color={L.main} end="flipper" endColor={PAL.orange} />
      <group ref={rig.body} position={[0, 0.55, 0]}>
        <mesh material={toon(L.main)} scale={[1, 1.05, 0.92]}>
          <sphereGeometry args={[0.42, 24, 18]} />
          <Ink w={0.025} />
        </mesh>
        <mesh position={[0, -0.05, 0.2]} scale={[0.75, 0.8, 0.5]} material={toon('#d8f58a')}>
          <sphereGeometry args={[0.4, 20, 14]} />
        </mesh>
        {/* bouée jaune rayée */}
        <group position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]} material={toon(i % 2 ? PAL.red : L.accent)}>
              <torusGeometry args={[0.47, 0.12, 10, 6, Math.PI / 4 + 0.01]} />
            </mesh>
          ))}
          <mesh visible={false}>
            <torusGeometry args={[0.47, 0.12, 10, 32]} />
            <Ink w={0.02} />
          </mesh>
        </group>
        <Limb gref={rig.armL} position={[-0.4, 0.12, 0]} len={0.22} r={0.065} color={L.main} end="glove" endColor={L.skin} />
        <Limb gref={rig.armR} position={[0.4, 0.12, 0]} len={0.22} r={0.065} color={L.main} end="glove" endColor={L.skin} />
        <group ref={rig.head} position={[0, 0.42, 0.02]}>
          <mesh material={toon(L.main)} scale={[1.2, 0.68, 1]}>
            <sphereGeometry args={[0.4, 24, 16]} />
            <Ink w={0.025} />
          </mesh>
          {/* gros yeux sur le dessus */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.22, 0.2, 0.12]}>
              <mesh material={toon(L.main)} position={[0, -0.03, -0.02]}>
                <sphereGeometry args={[0.15, 16, 12]} />
                <Ink w={0.02} />
              </mesh>
              <Eye rig={rig} r={0.12} position={[0, 0.02, 0.04]} />
            </group>
          ))}
          <Smile r={0.22} t={0.022} position={[0, -0.02, 0.36]} scale={[1, 0.5, 1]} />
          <Cheek position={[-0.32, -0.04, 0.3]} rotation={[0, -0.7, 0]} />
          <Cheek position={[0.32, -0.04, 0.3]} rotation={[0, 0.7, 0]} />
          {/* masque de plongée remonté + tuba */}
          <group ref={rig.prop} position={[0, 0.3, 0.02]}>
            <RoundedBox args={[0.5, 0.14, 0.12]} radius={0.05} material={toon(PAL.yellow)} position={[0, 0.06, 0.1]}>
              <Ink w={0.015} />
            </RoundedBox>
            <mesh position={[0, 0.06, 0.165]} material={toon('#bfe9ff')}>
              <planeGeometry args={[0.4, 0.08]} />
            </mesh>
            <mesh geometry={snorkel} position={[0.3, 0.0, 0.05]} material={toon(PAL.orange)}>
              <Ink w={0.012} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* GALUDGI — boule bleue à visière lumineuse + bonnet de père Noël       */
/* ------------------------------------------------------------------ */
export function Galudgi({ rig }: { rig: Rig }) {
  const L = crewById('galudgi').look
  return (
    <group ref={rig.root}>
      <Limb gref={rig.legL} position={[-0.17, 0.22, 0]} len={0.1} r={0.08} color={L.main} end="boot" endColor={L.accent} />
      <Limb gref={rig.legR} position={[0.17, 0.22, 0]} len={0.1} r={0.08} color={L.main} end="boot" endColor={L.accent} />
      <group ref={rig.body} position={[0, 0.66, 0]}>
        <mesh material={toon(L.main)} scale={[1, 0.95, 0.95]}>
          <sphereGeometry args={[0.5, 28, 20]} />
          <Ink w={0.03} />
        </mesh>
        <mesh position={[0, -0.12, 0.33]} scale={[0.7, 0.55, 0.35]} material={toon(L.skin)}>
          <sphereGeometry args={[0.45, 20, 14]} />
        </mesh>
        <Limb gref={rig.armL} position={[-0.47, 0.0, 0]} len={0.2} r={0.06} color={L.main} end="glove" endColor={PAL.snow} />
        <Limb gref={rig.armR} position={[0.47, 0.0, 0]} len={0.2} r={0.06} color={L.main} end="glove" endColor={PAL.snow} />
        <group ref={rig.head} position={[0, 0.12, 0]}>
          {/* visière sombre + yeux lumineux */}
          <mesh position={[0, 0.06, 0.02]} rotation={[0.08, 0, 0]} scale={[1.02, 0.42, 1]} material={toon('#141444')}>
            <sphereGeometry args={[0.5, 28, 12, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.3, Math.PI * 0.4]} />
          </mesh>
          <Eye rig={rig} r={0.075} position={[-0.15, 0.07, 0.42]} pupilColor={PAL.ink} />
          <Eye rig={rig} r={0.075} position={[0.15, 0.07, 0.42]} pupilColor={PAL.ink} />
          <Smile r={0.08} position={[0, -0.13, 0.45]} color={PAL.snow} />
          {/* bonnet de père Noël courbé */}
          <group position={[0, 0.3, -0.02]} rotation={[-0.15, 0, 0.12]}>
            <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(PAL.snow)}>
              <torusGeometry args={[0.34, 0.08, 10, 28]} />
              <Ink w={0.015} />
            </mesh>
            <mesh position={[0, 0.25, -0.02]} material={toon(PAL.red)}>
              <coneGeometry args={[0.34, 0.5, 20]} />
              <Ink w={0.02} />
            </mesh>
            <group position={[0.02, 0.48, -0.03]} rotation={[0, 0, -1.0]}>
              <mesh position={[0, 0.14, 0]} material={toon(PAL.red)}>
                <coneGeometry args={[0.1, 0.32, 14]} />
                <Ink w={0.015} />
              </mesh>
              <mesh position={[0, 0.32, 0]} material={toon(PAL.snow)}>
                <icosahedronGeometry args={[0.09, 1]} />
                <Ink w={0.012} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
      {/* cadeaux jonglés */}
      <group ref={rig.prop}>
        <Gift size={0.2} color={PAL.red} ribbon={PAL.yellow} userData={{ dynamic: true }} />
        <Gift size={0.2} color={PAL.yellow} ribbon={PAL.pink} userData={{ dynamic: true }} />
        <Gift size={0.2} color={PAL.pink} ribbon={PAL.snow} userData={{ dynamic: true }} />
      </group>
    </group>
  )
}

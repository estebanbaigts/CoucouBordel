import { RoundedBox } from '@react-three/drei'
import { toon, PAL } from '../materials'
import { Ink } from '../Ink'
import type { Rig } from '../characters/rig'
import { Eye, Limb, Smile, Cheek } from '../characters/parts'
import type { Member } from '../../config/stages'

/** Hauteur approximative de chaque silhouette (pour l'étiquette du nom). */
export const SHAPE_HEIGHT: Record<Member['shape'], number> = { bean: 1.55, box: 1.6, blob: 1.35, tall: 1.8 }

/** Dimensions par silhouette : hanches, corps, tête. */
const DIM = {
  bean: { hip: 0.42, leg: 0.2, body: [0.3, 0.32], head: 0.3, headY: 0.62, shoulder: 0.34 },
  box: { hip: 0.45, leg: 0.24, body: [0.3, 0.3], head: 0.27, headY: 0.6, shoulder: 0.35 },
  blob: { hip: 0.3, leg: 0.1, body: [0.45, 0], head: 0.0, headY: 0.18, shoulder: 0.45 },
  tall: { hip: 0.55, leg: 0.34, body: [0.22, 0.5], head: 0.26, headY: 0.68, shoulder: 0.27 },
} as const

function Hat({ type, color, accent }: { type: NonNullable<Member['hat']>; color: string; accent: string }) {
  if (type === 'cap')
    return (
      <group rotation={[-0.15, 0, 0]}>
        <mesh material={toon(color)} scale={[1, 0.65, 1]}>
          <sphereGeometry args={[0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Ink w={0.015} />
        </mesh>
        <mesh position={[0, 0.01, 0.28]} scale={[1, 0.12, 1]} material={toon(accent)}>
          <cylinderGeometry args={[0.2, 0.2, 0.2, 16, 1, false, -Math.PI / 2, Math.PI]} />
        </mesh>
      </group>
    )
  if (type === 'beanie')
    return (
      <group>
        <mesh material={toon(color)} scale={[1, 0.75, 1]}>
          <sphereGeometry args={[0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Ink w={0.015} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={toon(accent)}>
          <torusGeometry args={[0.29, 0.05, 8, 20]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} material={toon(accent)}>
          <icosahedronGeometry args={[0.08, 1]} />
        </mesh>
      </group>
    )
  if (type === 'toque')
    return (
      <group>
        <mesh position={[0, 0.12, 0]} material={toon(PAL.snow)}>
          <cylinderGeometry args={[0.24, 0.22, 0.25, 18]} />
          <Ink w={0.015} />
        </mesh>
        <mesh position={[0, 0.32, 0]} scale={[1, 0.7, 1]} material={toon(PAL.snow)}>
          <icosahedronGeometry args={[0.3, 2]} />
          <Ink w={0.015} />
        </mesh>
      </group>
    )
  if (type === 'crown')
    return (
      <group position={[0, 0.05, 0]}>
        <mesh material={toon(PAL.yellow)}>
          <cylinderGeometry args={[0.2, 0.2, 0.14, 16, 1, true]} />
          <Ink w={0.012} />
        </mesh>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.cos(a) * 0.19, 0.12, Math.sin(a) * 0.19]} material={toon(PAL.yellow)}>
              <coneGeometry args={[0.05, 0.12, 6]} />
            </mesh>
          )
        })}
      </group>
    )
  // bob (bucket hat)
  return (
    <group>
      <mesh position={[0, 0.08, 0]} material={toon(color)}>
        <cylinderGeometry args={[0.22, 0.28, 0.22, 18]} />
        <Ink w={0.015} />
      </mesh>
      <mesh position={[0, -0.02, 0]} material={toon(accent)}>
        <cylinderGeometry args={[0.4, 0.4, 0.03, 20]} />
      </mesh>
    </group>
  )
}

/** Casque de DJ : arceau + deux écouteurs. */
function Headphones({ width, y, color }: { width: number; y: number; color: string }) {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.06, 0]} material={toon(PAL.ink)}>
        <torusGeometry args={[width, 0.03, 8, 24, Math.PI]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * width, 0, 0]} rotation={[0, 0, (s * Math.PI) / 2]}>
          <mesh material={toon(color)}>
            <cylinderGeometry args={[0.11, 0.11, 0.08, 18]} />
            <Ink w={0.012} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Accessoire tenu en main selon le rôle. */
function HeldProp({ role, accent }: { role: Member['role']; accent: string }) {
  if (role === 'guitar' || role === 'bass') {
    const long = role === 'bass'
    return (
      <group position={[0, -0.05, 0.3]} rotation={[0, 0, 0.9]}>
        <mesh scale={[1, 1.25, 0.35]} material={toon(accent)}>
          <sphereGeometry args={[0.2, 16, 12]} />
          <Ink w={0.015} />
        </mesh>
        <mesh position={[0, 0.5 + (long ? 0.1 : 0), 0]} material={toon(PAL.woodDark)}>
          <boxGeometry args={[0.07, long ? 0.75 : 0.6, 0.04]} />
        </mesh>
        <mesh position={[0, 0.03, 0.08]} material={toon(PAL.ink)}>
          <circleGeometry args={[0.06, 12]} />
        </mesh>
      </group>
    )
  }
  if (role === 'sax')
    return (
      <group position={[0.05, 0.05, 0.32]} rotation={[0.3, 0, 0.2]}>
        <mesh material={toon(PAL.yellow)}>
          <cylinderGeometry args={[0.045, 0.07, 0.6, 10]} />
          <Ink w={0.012} />
        </mesh>
        <mesh position={[0.06, -0.33, 0]} rotation={[0, 0, -1.2]} material={toon(PAL.yellow)}>
          <coneGeometry args={[0.12, 0.2, 14, 1, true]} />
        </mesh>
      </group>
    )
  if (role === 'chef')
    return (
      <group position={[0.42, -0.1, 0.3]} rotation={[0.6, 0, 0]}>
        <mesh material={toon('#c9cbe0')}>
          <boxGeometry args={[0.12, 0.02, 0.18]} />
        </mesh>
        <mesh position={[0, 0, -0.2]} material={toon(PAL.woodDark)}>
          <boxGeometry args={[0.03, 0.03, 0.25]} />
        </mesh>
      </group>
    )
  return null
}

/** Mascotte invitée générique (ni crew, ni ressemblance avec une vraie personne). */
export function GuestModel({ rig, member, role }: { rig: Rig; member: Member; role?: Member['role'] }) {
  const { main, accent, skin } = member.look
  const d = DIM[member.shape]
  const blob = member.shape === 'blob'
  return (
    <group ref={rig.root}>
      <Limb gref={rig.legL} position={[-0.13, d.hip, 0]} len={d.leg} r={0.08} color={accent} end="shoe" endColor={PAL.ink} />
      <Limb gref={rig.legR} position={[0.13, d.hip, 0]} len={d.leg} r={0.08} color={accent} end="shoe" endColor={PAL.ink} />
      <group ref={rig.body} position={[0, d.hip + (blob ? 0.32 : d.body[1] / 2 + 0.2), 0]}>
        {member.shape === 'box' ? (
          <RoundedBox args={[0.6, 0.62, 0.42]} radius={0.13} smoothness={3} material={toon(main)}>
            <Ink w={0.022} />
          </RoundedBox>
        ) : blob ? (
          <mesh material={toon(main)} scale={[1, 0.95, 0.92]}>
            <sphereGeometry args={[d.body[0], 24, 18]} />
            <Ink w={0.025} />
          </mesh>
        ) : (
          <mesh material={toon(main)}>
            <capsuleGeometry args={[d.body[0], d.body[1], 6, 16]} />
            <Ink w={0.022} />
          </mesh>
        )}
        {/* bande décorative */}
        {!blob && (
          <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={toon(accent)}>
            <torusGeometry args={[member.shape === 'box' ? 0.3 : d.body[0] + 0.005, 0.03, 6, 24]} />
          </mesh>
        )}
        <Limb gref={rig.armL} position={[-d.shoulder, 0.15, 0]} len={0.3} r={0.065} color={main} end="mitten" endColor={skin} />
        <Limb gref={rig.armR} position={[d.shoulder, 0.15, 0]} len={0.3} r={0.065} color={main} end="mitten" endColor={skin} />
        <group ref={rig.prop}>
          <HeldProp role={role ?? member.role} accent={accent} />
        </group>
        <group ref={rig.head} position={[0, d.headY, 0]}>
          {!blob &&
            (member.shape === 'box' ? (
              <RoundedBox args={[0.52, 0.46, 0.44]} radius={0.15} smoothness={4} material={toon(skin)}>
                <Ink w={0.02} />
              </RoundedBox>
            ) : (
              <mesh material={toon(skin)}>
                <sphereGeometry args={[d.head, 22, 16]} />
                <Ink w={0.02} />
              </mesh>
            ))}
          <Eye rig={rig} r={0.075} position={[-0.11, 0.04, blob ? 0.38 : 0.22]} />
          <Eye rig={rig} r={0.075} position={[0.11, 0.04, blob ? 0.38 : 0.22]} />
          <Smile r={0.06} position={[0, -0.09, blob ? 0.42 : member.shape === 'box' ? 0.23 : d.head * 0.92]} />
          <Cheek position={[-0.18, -0.05, blob ? 0.38 : 0.2]} rotation={[0, -0.4, 0]} />
          <Cheek position={[0.18, -0.05, blob ? 0.38 : 0.2]} rotation={[0, 0.4, 0]} />
          {/* casque de DJ quand il ou elle mixe */}
          {role === 'dj' && (
            <Headphones width={blob ? 0.52 : member.shape === 'box' ? 0.31 : d.head + 0.04} y={blob ? 0.05 : 0.02} color={accent} />
          )}
          {member.hat && (
            <group position={[0, blob ? 0.28 : member.shape === 'box' ? 0.2 : d.head * 0.72, 0]}>
              <Hat type={member.hat} color={accent} accent={main} />
            </group>
          )}
        </group>
      </group>
    </group>
  )
}

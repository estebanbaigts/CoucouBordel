import { useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Performer } from './Performer'
import { Static } from '../Static'
import { toon } from '../materials'
import { Ink } from '../Ink'
import { DrumKit, Keyboard, Congas, DJTable, MicStand, Grill } from './Gear'
import { MAIN_STAGE } from '../boat/MainRoom'
import { HOLD_BOOTH } from '../boat/Hold'
import { BOOTH, GRILL, HOLD, UPPER } from '../boat/layout'
import { stageById, ROOFTOP_GUEST, type Act, type Role } from '../../config/stages'
import { useStore } from '../../state/store'
import type { Spot } from '../characters/hop'
import { useRoomVisibility } from '../boat/roomOpen'

const X0 = MAIN_STAGE.x0
const Y = MAIN_STAGE.top
/** Les musiciens de la Main Room sont un peu plus petits : la salle a un plafond. */
const MAIN_SCALE = 0.8

/** Emplacement sur la Main Stage pour chaque rôle (face au public, vers +x). */
const MAIN_SLOT: Record<Role, [number, number]> = {
  drums: [X0 + 0.45, 0],
  keys: [X0 + 0.9, -1.1],
  guitar: [X0 + 2.15, 0.6],
  bass: [X0 + 2.15, -0.45],
  sax: [X0 + 2.15, 0.05],
  perc: [X0 + 1.2, 1.05],
  dj: [X0 + 1.05, 0],
  chef: [X0 + 1.5, 0],
  host: [X0 + 2.0, 0],
}
const FACE = Math.PI / 2
/** hauteur de l'estrade des DJ sur la Main Stage */
const DJ_RISER = 0.2

/** Matériel de l'artiste (affiché avec lui pendant son passage). */
function ActGear({ act }: { act: Act }) {
  const roles = new Set(act.members.map((m) => m.role))
  const djs = act.members.filter((m) => m.role === 'dj').length
  return (
    <group>
      {roles.has('drums') && <DrumKit position={[X0 + 0.7, Y, 0]} />}
      {roles.has('keys') && <Keyboard position={[X0 + 1.35, Y, -1.1]} />}
      {roles.has('perc') && <Congas position={[X0 + 1.62, Y, 1.05]} />}
      {roles.has('dj') && (
        <>
          {/* estrade : les DJ dépassent de la table, même les plus petits */}
          <mesh position={[X0 + 1.05, Y + DJ_RISER / 2, 0]} material={toon('#2b2f6b')}>
            <boxGeometry args={[0.9, DJ_RISER, djs > 1 ? 2.1 : 1.2]} />
            <Ink w={0.015} />
          </mesh>
          <DJTable wide={djs > 1} position={[X0 + 1.7, Y, 0]} />
        </>
      )}
      {(roles.has('sax') || roles.has('guitar')) && <MicStand position={[X0 + 2.5, Y, 0.05]} />}
    </group>
  )
}

/** Un artiste de la Main Stage : il apparaît / disparaît avec un petit saut quand c'est son tour. */
function MainAct({ act, active }: { act: Act; active: boolean }) {
  const g = useRef<THREE.Group>(null!)
  const k = useRef(active ? 1 : 0)
  useFrame((_, dt) => {
    k.current += ((active ? 1 : 0) - k.current) * Math.min(1, dt * 3.5)
    const v = k.current
    g.current.visible = v > 0.01
    // surgit avec un léger dépassement (effet ressort)
    const pop = v < 1 ? v + Math.sin(v * Math.PI) * 0.15 : 1
    g.current.scale.set(1, Math.max(0.001, pop), 1)
    g.current.position.y = (1 - v) * 0.6
  })
  const djs = act.members.filter((o) => o.role === 'dj')
  return (
    <group ref={g}>
      <Static>
        <ActGear act={act} />
      </Static>
      {act.members.map((m, i) => {
        let [x, z] = MAIN_SLOT[m.role]
        // B2B : deux DJ côte à côte derrière la même table
        if (m.role === 'dj') z = djs.length > 1 ? (djs.indexOf(m) === 0 ? 0.6 : -0.6) : 0
        const seated = m.role === 'drums' ? -0.28 : m.role === 'dj' ? DJ_RISER : 0
        return <Performer key={m.name} member={m} spot={{ pos: [x, Y + seated, z], rotY: FACE }} scale={MAIN_SCALE} phase={i} />
      })}
    </group>
  )
}

/** MAIN ROOM : les artistes se succèdent sur scène (index piloté par l'audio). */
export function MainStageActs() {
  const current = useStore((s) => s.stageAct.main)
  const stage = stageById('main')
  const inside = useRoomVisibility('main')
  return (
    <group ref={inside}>
      {stage.acts.map((act, i) => (
        <MainAct key={act.id} act={act} active={i === current % stage.acts.length} />
      ))}
    </group>
  )
}

/** CONTRE-SOIRÉE : Polysonic Festival à la cabine du fond de cale. */
export function ContreActs() {
  const act = stageById('contre').acts[0]
  const inside = useRoomVisibility('contre')
  return (
    <group ref={inside}>
      {act.members.map((m) => (
        <Performer key={m.name} member={m} spot={{ pos: [HOLD_BOOTH.x - 0.62, HOLD.floor + 0.05, 0], rotY: FACE }} />
      ))}
    </group>
  )
}

/** Emplacement de celui ou celle qui mixe au rooftop. */
export const ROOFTOP_BOOTH_SPOT: Spot = { pos: [BOOTH.x - 0.75, UPPER.top, 0], rotY: FACE }

/** ROOFTOP : le Champion du monde du barbecue, aux platines ou au barbecue. */
export function RooftopGuest() {
  const dj = useStore((s) => s.rooftopDJ)
  const act = stageById('rooftop').acts.find((a) => a.id === ROOFTOP_GUEST)!
  const atBooth = dj === ROOFTOP_GUEST
  const grillSpot: Spot = { pos: [GRILL.x - 0.62, UPPER.top, GRILL.z], rotY: FACE }
  return (
    <group>
      <Grill position={[GRILL.x, UPPER.top, GRILL.z]} />
      <Performer
        member={act.members[0]}
        spot={atBooth ? ROOFTOP_BOOTH_SPOT : grillSpot}
        spotKey={atBooth ? 'booth' : 'grill'}
        role={atBooth ? 'dj' : 'chef'}
      />
    </group>
  )
}

/** Invités sans scène, installés sur le flamant rose (repère du flamant). */
export function FlamantHosts() {
  const stage = stageById('flamant')
  return (
    <group>
      {stage.acts.map((act, i) => (
        <Performer
          key={act.id}
          member={act.members[0]}
          spot={{ pos: [0.1, 0.25, i ? -0.72 : 0.72], rotY: -Math.PI / 2 }}
          scale={0.55}
          phase={i * 3}
        />
      ))}
    </group>
  )
}

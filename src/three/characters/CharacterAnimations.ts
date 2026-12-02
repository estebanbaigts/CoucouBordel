import type { Rig } from './rig'
import type { CrewMember } from '../../config/crew'
import type { Role } from '../../config/stages'

export type AnimCtx = {
  t: number
  /** temps musical en beats */
  bt: number
  pulse: number
  energy: number
  /** 0..1 lissé */
  hover: number
  /** secondes depuis la dernière animation spéciale (clic / bouton) */
  special: number
  dj: boolean
  pointer: { x: number; y: number }
  /** 0..1, pour le personnage qui marche */
  walk: number
  walkPhase: number
  /** temps (en beats) écoulés depuis le dernier drop */
  sinceDrop: number
  /** 0..1 lissé : personnage sélectionné (caméra sur lui) */
  focus: number
}

const S = Math.sin
const PI = Math.PI
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
/** Lève les bras latéralement (a en radians, positif = vers le haut). */
function raise(rig: Rig, l: number, r: number) {
  rig.armL.current!.rotation.z = -l
  rig.armR.current!.rotation.z = r
}

function reset(rig: Rig) {
  for (const k of ['root', 'body', 'head', 'armL', 'armR', 'legL', 'legR'] as const) {
    const o = rig[k].current
    if (!o) continue
    o.rotation.set(0, 0, 0)
    if (k === 'root') o.position.set(0, 0, 0)
    if (k === 'body' || k === 'root') o.scale.set(1, 1, 1)
  }
}

function pupils(rig: Rig, c: AnimCtx) {
  for (const p of rig.pupils) {
    if (!p.userData.base) p.userData.base = p.position.clone()
    const b = p.userData.base
    p.position.x = b.x + c.pointer.x * 0.028
    p.position.y = b.y + c.pointer.y * 0.022
  }
}

/** Respiration de base + clignement de squash. */
function breathe(rig: Rig, c: AnimCtx, k = 1) {
  const b = rig.body.current!
  const s = 1 + S(c.t * 2.2) * 0.025 * k
  b.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s))
}

/** Comportement d'un personnage : celui du crew ou un rôle de scène (invités, crew aux platines). */
export type Behaviour = CrewMember['behaviour'] | Role

const behaviours: Record<Behaviour, (rig: Rig, c: AnimCtx) => void> = {
  /** SOBERLAND : balaye l'horizon à la longue-vue, de temps en temps baisse la vue et salue. */
  lookout(rig, c) {
    breathe(rig, c)
    const cyc = c.t % 11
    const lowered = clamp01((cyc - 6.5) * 3) * clamp01((9.5 - cyc) * 3)
    rig.body.current!.rotation.y = S(c.t * 0.45) * 0.7 * (1 - lowered) * (1 - c.focus * 0.8)
    rig.head.current!.rotation.x = -0.08 + lowered * 0.15
    rig.root.current!.rotation.z = S(c.t * 1.1) * 0.04
    rig.prop.current!.rotation.x = lowered * 1.5
    const armR = rig.armR.current!
    armR.rotation.x = -2.05 * (1 - lowered) - 0.1
    armR.rotation.z = 0.55 * (1 - lowered) + 0.15
    const wave = Math.max(lowered, c.hover)
    rig.armL.current!.rotation.z = -wave * (2.6 + S(c.t * 11) * 0.35)
  },

  /** JUSTE LE LOVE : chorégraphie en 4 figures, calée sur le beat. */
  dance(rig, c) {
    const bt = c.bt
    const move = Math.floor(bt / 8) % 4
    const bounce = Math.abs(S(bt * PI))
    const root = rig.root.current!
    const body = rig.body.current!
    root.position.y = bounce * 0.13
    const sq = 1 - c.pulse * 0.1
    body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))
    rig.head.current!.rotation.x = S(bt * 2 * PI) * 0.12
    rig.head.current!.rotation.z = S(bt * PI) * 0.12
    rig.legL.current!.rotation.x = S(bt * PI) * 0.45
    rig.legR.current!.rotation.x = -S(bt * PI) * 0.45
    if (move === 0) {
      raise(rig, 2.3 + S(bt * PI) * 0.5, 2.3 - S(bt * PI) * 0.5)
    } else if (move === 1) {
      root.position.x = S((bt * PI) / 2) * 0.3
      raise(rig, 0.6, 0.6)
      rig.armL.current!.rotation.x = S(bt * PI) * 1.2
      rig.armR.current!.rotation.x = -S(bt * PI) * 1.2
    } else if (move === 2) {
      root.rotation.y = easeInOut((bt % 8) / 8) * PI * 2
      raise(rig, 1.5, 1.5)
    } else {
      // pose « disco » : un bras pointe le ciel, l'autre sur la hanche
      const flip = Math.floor(bt / 2) % 2 ? 1 : -1
      root.rotation.z = flip * 0.1
      if (flip > 0) {
        raise(rig, 0.5, 2.6)
        rig.armL.current!.rotation.x = -0.6
      } else {
        raise(rig, 2.6, 0.5)
        rig.armR.current!.rotation.x = -0.6
      }
    }
    const prop = rig.prop.current!
    prop.rotation.z = S(c.t * 9) * 0.35
    prop.rotation.x = S(c.t * 7) * 0.25
  },

  /**
   * Aux platines (crew et invités) : penché sur la table, les deux mains travaillent
   * (scratch à gauche, crossfader à droite), la tête suit le kick ; de temps en temps
   * une main au casque, et les bras en l'air sur les drops.
   */
  dj(rig, c) {
    breathe(rig, c, 0.5)
    const e = c.dj ? 1 : 0.45
    rig.head.current!.rotation.x = 0.2 + c.pulse * 0.35 * e
    rig.body.current!.rotation.x = 0.18 + c.pulse * 0.1 * e
    rig.body.current!.rotation.y = S((c.bt * PI) / 2) * 0.15
    rig.root.current!.position.y = Math.abs(S(c.bt * PI)) * 0.04 * e
    const handsUp = c.dj && (Math.floor(c.bt / 4) % 8 === 7 || c.sinceDrop < 8)
    if (handsUp) {
      raise(rig, 2.7 + S(c.bt * PI * 2) * 0.2, 2.7 - S(c.bt * PI * 2) * 0.2)
      rig.root.current!.position.y = Math.abs(S(c.bt * PI)) * 0.2
    } else {
      // main gauche : scratch sur la platine (va-et-vient rapide)
      const armL = rig.armL.current!
      armL.rotation.x = -1.35 + S(c.t * (c.dj ? 13 : 4)) * 0.18
      armL.rotation.z = -0.35 + S(c.t * (c.dj ? 6.5 : 2)) * 0.15
      // main droite : crossfader, ou au casque une mesure sur quatre
      const armR = rig.armR.current!
      if (Math.floor(c.bt / 4) % 4 === 3) {
        armR.rotation.z = 2.3
        armR.rotation.x = -0.3
      } else {
        armR.rotation.x = -1.3 + Math.max(0, S(c.bt * PI)) * 0.2
        armR.rotation.z = 0.15 + S(c.bt * PI * 0.5) * 0.25
      }
    }
    rig.legL.current!.rotation.x = c.dj ? Math.max(0, S(c.bt * PI)) * 0.3 : 0
  },

  /** ANFYBZ : dandine en marchant, regarde la mer quand il s'arrête. */
  wander(rig, c) {
    breathe(rig, c, 1 - c.walk)
    const p = c.walkPhase
    const w = c.walk
    rig.legL.current!.rotation.x = S(p) * 0.6 * w
    rig.legR.current!.rotation.x = -S(p) * 0.6 * w
    rig.root.current!.rotation.z = S(p) * 0.14 * w
    rig.root.current!.position.y = Math.abs(S(p)) * 0.06 * w
    rig.armL.current!.rotation.x = -S(p) * 0.7 * w
    rig.armR.current!.rotation.x = S(p) * 0.7 * w
    raise(rig, 0.25, 0.25)
    rig.head.current!.rotation.y = (1 - w) * S(c.t * 0.7) * 0.6
    rig.prop.current!.rotation.z = S(c.t * 3) * 0.05
  },

  /** GALUDGI : jongle en cascade avec trois cadeaux. */
  juggle(rig, c) {
    breathe(rig, c)
    const prop = rig.prop.current!
    const speed = 1.15
    let top = 0
    prop.children.forEach((g, i) => {
      const p = (c.t * speed + i / 3) % 1
      let x, y
      if (p < 0.68) {
        const s = p / 0.68
        x = -0.42 + 0.84 * s
        y = 0.82 + 4 * 0.85 * s * (1 - s)
      } else {
        const s = (p - 0.68) / 0.32
        x = 0.42 - 0.84 * s
        y = 0.82 + S(s * PI) * 0.12
      }
      g.position.set(x, y, 0.55)
      g.rotation.set(c.t * 4 + i, c.t * 3, 0)
      top = Math.max(top, y)
    })
    const toss = (c.t * speed * 3) % 1
    rig.armL.current!.rotation.x = -1.1 + (toss < 0.3 ? S((toss / 0.3) * PI) * -0.5 : 0)
    rig.armR.current!.rotation.x = -1.1 + (toss > 0.5 && toss < 0.8 ? S(((toss - 0.5) / 0.3) * PI) * -0.3 : 0)
    raise(rig, 0.35, 0.35)
    rig.head.current!.rotation.x = -0.25 - (top - 1.2) * 0.3
    rig.root.current!.position.y = Math.abs(S(c.t * speed * 3 * PI)) * 0.03
  },

  /** Batterie : assis, les deux bras frappent en alternance. */
  drums(rig, c) {
    const hitL = Math.max(0, S(c.bt * PI * 2))
    const hitR = Math.max(0, S(c.bt * PI * 2 + PI))
    rig.armL.current!.rotation.x = -1.1 + hitL * 0.7
    rig.armR.current!.rotation.x = -1.1 + hitR * 0.7
    raise(rig, 0.45, 0.45)
    rig.head.current!.rotation.x = 0.12 + c.pulse * 0.25
    rig.body.current!.rotation.x = 0.1
    rig.legR.current!.rotation.x = -0.4 - c.pulse * 0.4
    rig.legL.current!.rotation.x = -0.6
  },

  /** Guitare : main droite qui gratte en croches, main gauche sur le manche. */
  guitar(rig, c) {
    breathe(rig, c)
    rig.armR.current!.rotation.x = -0.7 + S(c.bt * PI * 4) * 0.35
    rig.armR.current!.rotation.z = 0.3
    rig.armL.current!.rotation.x = -1.2
    rig.armL.current!.rotation.z = -0.9
    rig.body.current!.rotation.z = S(c.bt * PI * 0.5) * 0.1
    rig.head.current!.rotation.x = S(c.bt * PI * 2) * 0.15
    rig.legR.current!.rotation.x = -Math.max(0, S(c.bt * PI)) * 0.3
  },

  /** Basse : plus posé, le corps balance sur les temps. */
  bass(rig, c) {
    breathe(rig, c)
    rig.armR.current!.rotation.x = -0.6 + S(c.bt * PI * 2) * 0.25
    rig.armR.current!.rotation.z = 0.25
    rig.armL.current!.rotation.x = -1.3
    rig.armL.current!.rotation.z = -1.0
    rig.root.current!.rotation.z = S(c.bt * PI) * 0.08
    rig.head.current!.rotation.x = 0.1 + c.pulse * 0.2
  },

  /** Claviers : mains qui rebondissent sur le clavier, tête qui suit. */
  keys(rig, c) {
    breathe(rig, c, 0.5)
    rig.armL.current!.rotation.x = -1.25 + Math.max(0, S(c.bt * PI * 2)) * 0.25
    rig.armR.current!.rotation.x = -1.25 + Math.max(0, S(c.bt * PI * 2 + 2)) * 0.25
    raise(rig, 0.25, 0.25)
    rig.body.current!.rotation.x = 0.15
    rig.head.current!.rotation.z = S(c.bt * PI * 0.5) * 0.2
    rig.head.current!.rotation.x = 0.15 + c.pulse * 0.15
  },

  /** Saxophone : bras levés vers la bouche, le corps part en arrière sur les phrases. */
  sax(rig, c) {
    breathe(rig, c)
    rig.armL.current!.rotation.x = -1.6
    rig.armR.current!.rotation.x = -1.3
    raise(rig, 0.35, 0.2)
    const phrase = (c.bt % 8) / 8
    rig.body.current!.rotation.x = -0.25 * S(phrase * PI)
    rig.root.current!.rotation.z = S(c.bt * PI * 0.5) * 0.08
    rig.legL.current!.rotation.x = -Math.max(0, S(c.bt * PI)) * 0.25
  },

  /** Percussions : frappes rapides en doubles-croches. */
  perc(rig, c) {
    rig.armL.current!.rotation.x = -0.9 + Math.max(0, S(c.bt * PI * 4)) * 0.6
    rig.armR.current!.rotation.x = -0.9 + Math.max(0, S(c.bt * PI * 4 + PI * 0.7)) * 0.6
    raise(rig, 0.4, 0.4)
    rig.root.current!.position.y = Math.abs(S(c.bt * PI)) * 0.05
    rig.head.current!.rotation.x = c.pulse * 0.25
  },

  /** Barbecue : retourne les saucisses à la spatule, salue de temps en temps. */
  chef(rig, c) {
    breathe(rig, c)
    const flip = (c.t * 0.6) % 1
    rig.armR.current!.rotation.x = -0.9 - (flip < 0.15 ? S((flip / 0.15) * PI) * 1.2 : 0)
    rig.armR.current!.rotation.z = 0.2
    const wave = S(c.t * 0.3) > 0.85 ? 1 : 0
    rig.armL.current!.rotation.z = -(0.3 + wave * (2.3 + S(c.t * 11) * 0.3))
    rig.head.current!.rotation.x = 0.2 - wave * 0.25
    rig.root.current!.rotation.z = S(c.bt * PI) * 0.05
  },

  /** Animateur·rice : parle avec les mains et danse sur place. */
  host(rig, c) {
    breathe(rig, c)
    rig.root.current!.position.y = Math.abs(S(c.bt * PI)) * 0.06
    raise(rig, 0.6 + S(c.t * 2.1) * 0.5, 1.0 + S(c.t * 1.7 + 1) * 0.8)
    rig.armL.current!.rotation.x = -0.6 + S(c.t * 2.5) * 0.4
    rig.armR.current!.rotation.x = -0.8 + S(c.t * 3.1) * 0.4
    rig.head.current!.rotation.y = S(c.t * 0.9) * 0.4
    rig.head.current!.rotation.z = S(c.bt * PI) * 0.1
  },
}

/** Applique le comportement + réactions (survol, clic). */
export function animateCharacter(rig: Rig, behaviour: Behaviour, c: AnimCtx) {
  if (!rig.root.current || !rig.body.current || !rig.armL.current) return
  reset(rig)
  behaviours[behaviour](rig, c)
  pupils(rig, c)

  const root = rig.root.current
  // survol : petit saut + tête qui se tourne vers nous
  if (c.hover > 0.01) {
    root.position.y += Math.abs(S(c.t * 9)) * 0.1 * c.hover
    rig.head.current!.rotation.y *= 1 - c.hover
    rig.head.current!.rotation.z += S(c.t * 5) * 0.12 * c.hover
  }
  // animation spéciale : saut vrillé façon cartoon
  const D = 1.5
  if (c.special < D) {
    const s = c.special / D
    const jump = S(s * PI)
    root.position.y += jump * 0.75
    root.rotation.y += easeInOut(s) * PI * 2
    const squash = s < 0.12 ? 1 - S((s / 0.12) * PI) * 0.25 : s > 0.88 ? 1 - S(((s - 0.88) / 0.12) * PI) * 0.25 : 1 + jump * 0.08
    root.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash))
    raise(rig, 2.6 * jump + 0.2, 2.6 * jump + 0.2)
  }
}

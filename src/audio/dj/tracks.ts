import type { BassType, KickTone, LeadType, PercKind, StabType } from './instruments'

/**
 * Générateur de morceaux : chaque appel produit un morceau différent
 * (tonalité, rythmes, basse, accords, sons, titre) à partir d'un style.
 * Les motifs sont écrits sur 16 pas (une mesure en doubles-croches) :
 * 'x' = coup, 'X' = coup accentué, '.' = silence.
 * Basses / mélodies : chiffre = degré de la gamme (0 = tonique, 7 = octave), '.' = silence.
 */

export type Style = 'house' | 'acid' | 'disco' | 'tech' | 'garage' | 'trance' | 'afro'

export type Layer = 'kick' | 'hat' | 'ohat' | 'clap' | 'perc' | 'shaker' | 'bass' | 'stab' | 'pad' | 'lead' | 'vox'

export type Track = {
  title: string
  /** artiste à qui le morceau est attribué sur la scène (programmation) */
  artist?: string
  style: Style
  /** note MIDI de la tonique (octave de la basse) */
  root: number
  scale: number[]
  swing: number
  kick: { pattern: string; tone: KickTone }
  hat: string
  ohat: string
  clap: string
  perc: { pattern: string; kind: PercKind; pitches: number[] }
  shaker: string
  bass: { pattern: string; type: BassType; gate: number; cutoff: number }
  /** degrés des accords, une valeur par mesure (boucle de 4) */
  chords: number[]
  stab: { pattern: string; type: StabType }
  lead: { pattern: string; type: LeadType; octave: number }
  vox: { pattern: string; vowel: 'a' | 'o' | 'e' }
  /** accord à 4 sons (septième) */
  sevenths: boolean
}

export type Rng = () => number

export function makeRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]

const MINOR = [0, 2, 3, 5, 7, 8, 10]
const DORIAN = [0, 2, 3, 5, 7, 9, 10]
const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10]

const FOUR = 'x...x...x...x...'

type StyleDef = {
  scales: number[][]
  kick: { pattern: string; tone: KickTone }[]
  hat: string[]
  ohat: string[]
  clap: string[]
  perc: { pattern: string; kind: PercKind }[]
  shaker: string[]
  bass: { pattern: string; type: BassType; gate: number; cutoff: number }[]
  chords: number[][]
  stab: { pattern: string; type: StabType }[]
  lead: { pattern: string; type: LeadType; octave: number }[]
  vox: string[]
  swing: [number, number]
  sevenths: number
}

const STYLES: Record<Style, StyleDef> = {
  house: {
    scales: [MINOR, DORIAN],
    kick: [{ pattern: FOUR, tone: 'house' }],
    hat: ['..x...x...x...x.', '..x.x.x...x.x.x.'],
    ohat: ['..x...x...x...x.', '................'],
    clap: ['....x.......x...'],
    perc: [
      { pattern: '...x.....x....x.', kind: 'rim' },
      { pattern: '.x.....x..x.....', kind: 'conga' },
    ],
    shaker: ['xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx'],
    bass: [
      { pattern: '..0...0...0..3.0', type: 'organ', gate: 1, cutoff: 700 },
      { pattern: '0..0..0.3..3..5.', type: 'pluck', gate: 1.5, cutoff: 600 },
      { pattern: '..0.0...0..7.0..', type: 'sub', gate: 1, cutoff: 500 },
    ],
    chords: [
      [0, 5, 3, 4],
      [0, 0, 5, 6],
      [1, 4, 0, 0],
    ],
    stab: [
      { pattern: '...x..x....x..x.', type: 'organ' },
      { pattern: 'x..x..x...x..x..', type: 'piano' },
    ],
    lead: [
      { pattern: '7.4.5.7.....4.2.', type: 'bell', octave: 2 },
      { pattern: '....7...9.7.....', type: 'pluck', octave: 2 },
    ],
    vox: ['....a.......o...', '..........a.a...'],
    swing: [0, 0.08],
    sevenths: 0.7,
  },
  acid: {
    scales: [MINOR, PHRYGIAN],
    kick: [
      { pattern: FOUR, tone: 'punchy' },
      { pattern: FOUR, tone: 'rumble' },
    ],
    hat: ['..x...x...x...x.', 'x.x.x.x.x.x.x.x.'],
    ohat: ['..x...x...x...x.'],
    clap: ['....x.......x...', '....x.......x..x'],
    perc: [{ pattern: '..x...x.x.....x.', kind: 'cowbell' }],
    shaker: ['x.x.x.x.x.x.x.x.'],
    bass: [
      { pattern: '0070031007003170', type: 'acid', gate: 0.8, cutoff: 500 },
      { pattern: '00.70.30.0071.30', type: 'acid', gate: 0.8, cutoff: 420 },
      { pattern: '0.0.7.0.3.0.7.10', type: 'acid', gate: 0.7, cutoff: 600 },
    ],
    chords: [
      [0, 0, 0, 0],
      [0, 0, 1, 0],
    ],
    stab: [{ pattern: 'x.....x.........', type: 'saw' }],
    lead: [{ pattern: '................', type: 'square', octave: 2 }],
    vox: ['................', '........e.......'],
    swing: [0, 0.04],
    sevenths: 0,
  },
  disco: {
    scales: [MAJOR, DORIAN],
    kick: [{ pattern: FOUR, tone: 'soft' }],
    hat: ['x.x.x.x.x.x.x.x.'],
    ohat: ['..x...x...x...x.'],
    clap: ['....x.......x...'],
    perc: [{ pattern: 'x..x..x...x..x..', kind: 'conga' }],
    shaker: ['xxxxxxxxxxxxxxxx'],
    bass: [
      { pattern: '07070707.7070707', type: 'octave', gate: 0.8, cutoff: 1100 },
      { pattern: '0.7.0.7.4.b.4.b.', type: 'octave', gate: 0.8, cutoff: 1100 },
    ],
    chords: [
      [0, 3, 4, 3],
      [1, 4, 0, 5],
      [0, 5, 1, 4],
    ],
    stab: [
      { pattern: '..x...x...x...x.', type: 'brass' },
      { pattern: 'x..x..x.........', type: 'piano' },
    ],
    lead: [
      { pattern: '9.7.4.7.9...7...', type: 'square', octave: 2 },
      { pattern: '4.5.7...4.5.9...', type: 'pluck', octave: 2 },
    ],
    vox: ['....o.......a...', '..a...a.........'],
    swing: [0.04, 0.12],
    sevenths: 0.8,
  },
  tech: {
    scales: [MINOR, PHRYGIAN],
    kick: [
      { pattern: FOUR, tone: 'rumble' },
      { pattern: 'x...x...x...x..x', tone: 'punchy' },
    ],
    hat: ['..x...x...x...x.', '..xx..x...xx..x.'],
    ohat: ['..x...x...x...x.', '......x.......x.'],
    clap: ['....x.......x...', '............x...'],
    perc: [
      { pattern: '..x..x....x..x..', kind: 'rim' },
      { pattern: 'x.....x...x.....', kind: 'tom' },
    ],
    shaker: ['.xxx.xxx.xxx.xxx'],
    bass: [
      { pattern: '..0...0...0...0.', type: 'reese', gate: 1.6, cutoff: 400 },
      { pattern: '..0..0..0...0.1.', type: 'sub', gate: 1, cutoff: 300 },
    ],
    chords: [
      [0, 0, 0, 0],
      [0, 0, 5, 0],
    ],
    stab: [
      { pattern: '......x.......x.', type: 'saw' },
      { pattern: '...x.........x..', type: 'pluck' },
    ],
    lead: [{ pattern: '0..0..0...3..0..', type: 'pluck', octave: 3 }],
    vox: ['........e.......', '................'],
    swing: [0, 0.03],
    sevenths: 0.2,
  },
  garage: {
    scales: [MINOR, DORIAN],
    kick: [
      { pattern: 'x.........x.....', tone: 'punchy' },
      { pattern: 'x......x..x.....', tone: 'punchy' },
    ],
    hat: ['..x...x...x...x.', 'x.x.x.x.x.x.x.x.'],
    ohat: ['......x.......x.'],
    clap: ['....x.......x...'],
    perc: [{ pattern: '...x..x....x..x.', kind: 'rim' }],
    shaker: ['x.xxx.xxx.xxx.xx'],
    bass: [
      { pattern: '0.....0.3...5...', type: 'reese', gate: 2.4, cutoff: 650 },
      { pattern: '0...0..3..0...5.', type: 'sub', gate: 2, cutoff: 500 },
    ],
    chords: [
      [0, 5, 3, 6],
      [1, 4, 0, 5],
    ],
    stab: [
      { pattern: '.x..x...x..x..x.', type: 'organ' },
      { pattern: 'x..x...x..x.....', type: 'pluck' },
    ],
    lead: [{ pattern: '7...4.5.......4.', type: 'bell', octave: 2 }],
    vox: ['..a...o...a.....', '....e.....e.....'],
    swing: [0.14, 0.22],
    sevenths: 0.9,
  },
  trance: {
    scales: [MINOR],
    kick: [{ pattern: FOUR, tone: 'punchy' }],
    hat: ['..x...x...x...x.'],
    ohat: ['..x...x...x...x.'],
    clap: ['....x.......x...'],
    perc: [{ pattern: '................', kind: 'clave' }],
    shaker: ['x.x.x.x.x.x.x.x.'],
    bass: [
      { pattern: '.000.000.000.000', type: 'pluck', gate: 0.8, cutoff: 800 },
      { pattern: '.0.0.0.0.0.0.0.0', type: 'pluck', gate: 0.8, cutoff: 900 },
    ],
    chords: [
      [0, 5, 2, 6],
      [0, 3, 5, 4],
    ],
    stab: [{ pattern: '................', type: 'saw' }],
    lead: [
      { pattern: '7.4.2.4.7.4.2.4.', type: 'supersaw', octave: 2 },
      { pattern: '0.4.7.9.7.4.0.4.', type: 'supersaw', octave: 2 },
    ],
    vox: ['................', '....o...........'],
    swing: [0, 0],
    sevenths: 0,
  },
  afro: {
    scales: [DORIAN, MINOR],
    kick: [{ pattern: FOUR, tone: 'soft' }],
    hat: ['..x...x...x...x.', 'x.xx..x.x.xx..x.'],
    ohat: ['......x.......x.'],
    clap: ['....x.......x...', '.......x....x...'],
    perc: [
      { pattern: 'x.x..x.x..x.x...', kind: 'conga' },
      { pattern: 'x..x..x...x..x..', kind: 'clave' },
      { pattern: '..x...x.x...x.x.', kind: 'tom' },
    ],
    shaker: ['xxxxxxxxxxxxxxxx'],
    bass: [
      { pattern: '0..0...3..0.4...', type: 'sub', gate: 1.4, cutoff: 500 },
      { pattern: '0...3...4..3.0..', type: 'pluck', gate: 1.2, cutoff: 600 },
    ],
    chords: [
      [0, 3, 0, 4],
      [0, 6, 5, 6],
    ],
    stab: [{ pattern: '..x..x..x..x..x.', type: 'pluck' }],
    lead: [{ pattern: '4.2.0...4.2.3.2.', type: 'bell', octave: 2 }],
    vox: ['a.......o.......', '....a...a.......'],
    swing: [0.06, 0.14],
    sevenths: 0.6,
  },
}

const PERC_PITCHES = [
  [0, 3, 7],
  [0, 5, 0, 7],
  [0, 2, 0, 5],
]

const WORDS_A = [
  'Bouée',
  'Flamant',
  'Hublot',
  'Mazette',
  'Sillage',
  'Écume',
  'Vigie',
  'Tuba',
  'Pompon',
  'Guirlande',
  'Ancre',
  'Moussaillon',
  'Marée',
  'Coquillage',
  'Mouette',
  'Phare',
]
const WORDS_B: Record<Style, string[]> = {
  house: ['House', 'Club', 'Groove', 'Paradis'],
  acid: ['Acid', '303', 'Turbo', 'Électrique'],
  disco: ['Disco', 'Fever', 'Paillettes', 'Boogie'],
  tech: ['Nocturne', 'Machine', 'Profondeur', 'Tunnel'],
  garage: ['Garage', 'Bounce', '2-Step', 'Express'],
  trance: ['Mirage', 'Horizon', 'Euphorie', 'Lumière'],
  afro: ['Tropical', 'Soleil', 'Tambour', 'Cosmique'],
}

export const ALL_STYLES = Object.keys(STYLES) as Style[]

/** Tonalités compatibles entre morceaux voisins (pour des enchaînements harmonieux). */
const ROOTS = [33, 34, 36, 38, 40, 41, 43] // La, Si♭, Do, Ré, Mi, Fa, Sol (octave 1)

export function makeTrack(style: Style, r: Rng, prevRoot?: number): Track {
  const S = STYLES[style]
  // enchaînement harmonique : on reste proche de la tonalité précédente
  const candidates = prevRoot === undefined ? ROOTS : ROOTS.filter((x) => [0, 5, 7, 2, 10].includes((((x - prevRoot) % 12) + 12) % 12))
  const lead = pick(r, S.lead)
  return {
    title: `${pick(r, WORDS_A)} ${pick(r, WORDS_B[style])}`,
    style,
    root: pick(r, candidates.length ? candidates : ROOTS),
    scale: pick(r, S.scales),
    swing: S.swing[0] + r() * (S.swing[1] - S.swing[0]),
    kick: pick(r, S.kick),
    hat: pick(r, S.hat),
    ohat: pick(r, S.ohat),
    clap: pick(r, S.clap),
    perc: { ...pick(r, S.perc), pitches: pick(r, PERC_PITCHES) },
    shaker: pick(r, S.shaker),
    bass: pick(r, S.bass),
    chords: pick(r, S.chords),
    stab: pick(r, S.stab),
    lead,
    vox: { pattern: pick(r, S.vox), vowel: pick(r, ['a', 'o', 'e'] as const) },
    sevenths: r() < S.sevenths,
  }
}

/** Fréquence MIDI d'un degré de la gamme (les degrés ≥ 7 montent d'octave). */
export function degreeToMidi(track: Track, degree: number, octave = 0) {
  const n = track.scale.length
  const o = Math.floor(degree / n)
  const d = ((degree % n) + n) % n
  return track.root + 12 * (octave + o) + track.scale[d]
}

/** Accord (triade ou septième) bâti sur un degré, octave moyenne. */
export function chordMidi(track: Track, degree: number, octave = 2) {
  const tones = track.sevenths ? [0, 2, 4, 6] : [0, 2, 4]
  return tones.map((t) => degreeToMidi(track, degree + t, octave))
}

/** Lit un caractère de motif mélodique : chiffre (0-9) ou lettre a-b pour 10-11. */
export function noteAt(pattern: string, step: number): number | null {
  const ch = pattern[step % 16]
  if (!ch || ch === '.') return null
  const n = parseInt(ch, 36)
  return Number.isNaN(n) ? null : n
}

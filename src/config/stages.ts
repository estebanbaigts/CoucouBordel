import type { Style } from '../audio/dj/tracks'

/**
 * Scènes du bateau et line-up — données configurables.
 *
 * Les noms viennent du line-up fourni. Les mascottes des invités sont génériques
 * (aucune ressemblance physique) ; `style` est le style du set GÉNÉRÉ joué en
 * attendant leurs vrais sons : renseignez `soundcloud` (URL d'un son ou d'une
 * playlist SoundCloud publique) pour faire jouer leur musique à la place.
 */

export type StageId = 'rooftop' | 'main' | 'contre' | 'flamant'

/** Rôle sur scène : détermine la position, l'accessoire et l'animation. */
export type Role = 'dj' | 'drums' | 'guitar' | 'bass' | 'keys' | 'sax' | 'perc' | 'chef' | 'host'

export type Member = {
  name: string
  role: Role
  /** couleurs de la mascotte */
  look: { main: string; accent: string; skin: string }
  /** silhouette */
  shape: 'bean' | 'box' | 'blob' | 'tall'
  hat?: 'cap' | 'beanie' | 'toque' | 'crown' | 'bucket'
}

export type Act = {
  id: string
  name: string
  members: Member[]
  /** style du set généré tant qu'aucun son n'est fourni */
  style: Style
  /** URL SoundCloud (son ou playlist publique) — vide = set généré */
  soundcloud: string
}

export type Stage = {
  id: StageId
  name: string
  where: string
  /** ordre de passage */
  acts: Act[]
  /** nombre de morceaux joués par chaque artiste avant de passer la main */
  tracksPerAct: number
}

const m = (
  name: string,
  role: Role,
  main: string,
  accent: string,
  shape: Member['shape'],
  hat?: Member['hat'],
  skin = '#ffd9b8',
): Member => ({
  name,
  role,
  look: { main, accent, skin },
  shape,
  hat,
})

export const STAGES: Stage[] = [
  {
    id: 'rooftop',
    name: 'Rooftop',
    where: 'Sur le toit, en plein air',
    tracksPerAct: 99, // au rooftop, c'est le public qui choisit qui mixe
    acts: [
      {
        id: 'champion-bbq',
        name: 'Champion du monde du barbecue',
        members: [m('Champion du monde du barbecue', 'chef', '#ffffff', '#e8332a', 'bean', 'toque')],
        style: 'disco',
        soundcloud: '',
      },
    ],
  },
  {
    id: 'main',
    name: 'Main Room',
    where: 'La grande salle du pont',
    tracksPerAct: 2,
    acts: [
      {
        id: 'iowaa',
        name: 'IOWAA (live band)',
        members: [
          m('IOWAA (batterie)', 'drums', '#ff7a1a', '#2346ff', 'blob', 'cap'),
          m('IOWAA (guitare)', 'guitar', '#ffd23f', '#e8332a', 'tall', 'bucket'),
          m('IOWAA (basse)', 'bass', '#36c46b', '#16124a', 'bean', 'beanie'),
          m('IOWAA (claviers)', 'keys', '#ff5fa8', '#ffd23f', 'box'),
        ],
        style: 'afro',
        soundcloud: '',
      },
      {
        id: 'scolcab-camporeale',
        name: 'Scolcab B2B Camporeale',
        members: [m('Scolcab', 'dj', '#6fd0ff', '#e8332a', 'tall', 'cap'), m('Camporeale', 'dj', '#ff5fa8', '#16124a', 'blob', 'bucket')],
        style: 'house',
        soundcloud: '',
      },
      {
        id: 'jam-zeph',
        name: 'Jam session (curated by Zeph)',
        members: [
          m('Zeph', 'keys', '#ffd23f', '#2346ff', 'box', 'crown'),
          m('Jam session (saxophone)', 'sax', '#e8332a', '#ffd23f', 'tall', 'beanie'),
          m('Jam session (percussions)', 'perc', '#36c46b', '#ff5fa8', 'blob'),
        ],
        style: 'garage',
        soundcloud: '',
      },
    ],
  },
  {
    id: 'contre',
    name: 'Contre-soirée',
    where: 'Dans la coque, sous le pont',
    tracksPerAct: 99,
    acts: [
      {
        id: 'polysonic',
        name: 'Polysonic Festival',
        members: [m('Polysonic Festival', 'dj', '#16124a', '#ff2a4a', 'bean', 'beanie', '#c9d8ff')],
        style: 'tech',
        soundcloud: '',
      },
    ],
  },
  {
    id: 'flamant',
    name: 'Le Flamant',
    where: 'Le flamant rose remorqué derrière le bateau',
    tracksPerAct: 99,
    acts: [
      {
        id: 'marche-hiver',
        name: 'Marché d’hiver',
        members: [m('Marché d’hiver', 'host', '#ffd23f', '#36c46b', 'blob', 'beanie')],
        style: 'disco',
        soundcloud: '',
      },
      {
        id: 'drag-quizz',
        name: 'Drag Quizz',
        members: [m('Drag Quizz', 'host', '#ff5fa8', '#ffd23f', 'tall', 'crown')],
        style: 'disco',
        soundcloud: '',
      },
    ],
  },
]

export const stageById = (id: StageId) => STAGES.find((s) => s.id === id)!

/** Artiste du rooftop qui n'est pas du crew (DJ par défaut). */
export const ROOFTOP_GUEST = 'champion-bbq'

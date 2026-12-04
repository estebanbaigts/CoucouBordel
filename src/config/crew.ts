/**
 * COUCOU BORDEL CREW — données configurables.
 *
 * ⚠️ Aucune biographie, aucun genre musical et aucun réseau social n'a été inventé.
 * Remplissez `music`, `bio`, `links` et `soundcloud` avec les infos validées par chaque membre.
 * `rooftopStyle` est le style du set généré quand le membre mixe au rooftop sans lien SoundCloud :
 * c'est un réglage du site, pas une description de sa musique.
 * Les personnages 3D sont des mascottes originales : ils ne représentent PAS
 * l'apparence physique des DJs. Ajustez `look` une fois les références reçues.
 */
import type { Style } from '../audio/dj/tracks'

export type CrewId = 'soberland' | 'justelelove' | 'max' | 'anfybz' | 'galudgi'

export type SocialLink = { label: string; url: string }

export type CrewMember = {
  id: CrewId
  name: string
  /** Rôle de la mascotte dans la scène (purement narratif, pas une bio). */
  boatRole: string
  /** Ce que fait le personnage sur le bateau — sert à choisir son animation. */
  behaviour: 'lookout' | 'dance' | 'dj' | 'wander' | 'juggle'
  /** Univers musical — À RENSEIGNER par le collectif. */
  music: string[]
  bio: string
  links: SocialLink[]
  /**
   * Playlist SoundCloud (URL publique) jouée quand ce membre mixe au rooftop.
   * Vide = set généré dans `rooftopStyle`.
   */
  soundcloud: string
  /** Style du set généré quand ce membre mixe au rooftop (un style différent par membre). */
  rooftopStyle: Style
  /** Couleurs de la figurine. */
  look: { main: string; accent: string; skin: string }
  /**
   * Modèle Blender facultatif (.glb déposé dans public/models/), qui remplace la mascotte
   * dessinée en code. Exemple : { url: 'models/soberland.glb', scale: 1 }. Voir docs/BLENDER.md.
   */
  model?: { url: string; scale?: number }
}

export const CREW: CrewMember[] = [
  {
    id: 'soberland',
    name: 'SOBERLAND',
    boatRole: 'La vigie, qui scrute l’horizon à la longue-vue',
    behaviour: 'lookout',
    music: [],
    bio: '',
    links: [],
    soundcloud: '',
    rooftopStyle: 'house',
    look: { main: '#ffd23f', accent: '#e8332a', skin: '#c08457' },
  },
  {
    id: 'justelelove',
    name: 'JUSTE LE LOVE',
    boatRole: 'Le cœur du dancefloor, qui ne s’arrête jamais de danser',
    behaviour: 'dance',
    music: [],
    bio: '',
    links: [],
    soundcloud: '',
    rooftopStyle: 'disco',
    look: { main: '#ff5fa8', accent: '#ffe7f1', skin: '#ff8fc0' },
  },
  {
    id: 'max',
    name: 'MÄX',
    boatRole: 'Le hype-man du rooftop, avec les deux pompons du bonnet en guise de tréma',
    behaviour: 'dj',
    music: [],
    bio: '',
    links: [],
    soundcloud: '',
    rooftopStyle: 'acid',
    look: { main: '#ff7a1a', accent: '#2346ff', skin: '#ffe2b8' },
  },
  {
    id: 'anfybz',
    name: 'ANFYBZ',
    boatRole: 'L’amphibien du pont, qui fait sa ronde avec sa bouée',
    behaviour: 'wander',
    music: [],
    bio: '',
    links: [],
    soundcloud: '',
    rooftopStyle: 'afro',
    look: { main: '#36c46b', accent: '#ffd23f', skin: '#7fe3a0' },
  },
  {
    id: 'galudgi',
    name: 'GALUDGI',
    boatRole: 'Sur le toit, jongle avec les cadeaux',
    behaviour: 'juggle',
    music: [],
    bio: '',
    links: [],
    soundcloud: '',
    rooftopStyle: 'trance',
    look: { main: '#2a4bff', accent: '#e8332a', skin: '#4f7bff' },
  },
]

export const crewById = (id: CrewId) => CREW.find((c) => c.id === id)!

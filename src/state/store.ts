import { create } from 'zustand'
import type { CrewId } from '../config/crew'
import type { StageNowPlaying } from '../audio/AudioManager'
import { ROOFTOP_GUEST, type StageId } from '../config/stages'
import { initialQuality, type Quality } from './quality'

export type Phase = 'loading' | 'intro' | 'explore' | 'final'
export type CamMode = 'intro' | 'overview' | 'close' | 'top' | 'free' | 'focus' | 'final' | 'flamant' | Room

/** Les trois scènes dans lesquelles on peut entrer. */
export type Room = 'rooftop' | 'main' | 'contre'
export const ROOMS: Room[] = ['rooftop', 'main', 'contre']

/** Salle visitée (null = vue extérieure). */
export const roomOf = (m: CamMode): Room | null => ((ROOMS as string[]).includes(m) ? (m as Room) : null)
export type Panel = null | 'crew' | 'events' | 'stages'
export type TimeOfDay = 'day' | 'sunset' | 'night'

type State = {
  phase: Phase
  camMode: CamMode
  panel: Panel
  selected: CrewId | null
  hovered: string | null
  tod: TimeOfDay
  djActive: boolean
  soundOn: boolean
  reducedMotion: boolean
  crewRevealed: boolean
  /** Incrémenté pour déclencher l'animation spéciale du perso sélectionné. */
  specialTick: number
  /** Horodatages des dernières interactions objets (clé = id objet). */
  pokes: Record<string, number>
  quality: Quality
  sceneReady: boolean
  /** morceau en cours du DJ set (null si rien ne joue) */
  nowPlaying: StageNowPlaying | null
  setNowPlaying: (n: StageNowPlaying | null) => void
  /** qui mixe au rooftop : id d'un membre du crew ou d'un invité du rooftop */
  rooftopDJ: string
  setRooftopDJ: (id: string) => void
  /** index de l'artiste en cours sur chaque scène (ordre du line-up) */
  stageAct: Record<StageId, number>
  setStageAct: (stage: StageId, index: number) => void
  setSceneReady: () => void

  setPhase: (p: Phase) => void
  setCamMode: (m: CamMode) => void
  setPanel: (p: Panel) => void
  select: (id: CrewId | null) => void
  setHovered: (id: string | null) => void
  setTod: (t: TimeOfDay) => void
  toggleDJ: (v?: boolean) => void
  toggleSound: () => void
  revealCrew: () => void
  special: () => void
  poke: (id: string) => void
  setQuality: (q: Quality) => void
}

const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useStore = create<State>((set, get) => ({
  phase: 'loading',
  camMode: 'intro',
  panel: null,
  selected: null,
  hovered: null,
  tod: 'day',
  djActive: false,
  soundOn: false,
  reducedMotion: !!prefersReduced,
  crewRevealed: false,
  specialTick: 0,
  pokes: {},
  quality: initialQuality(),
  sceneReady: false,
  nowPlaying: null,
  setNowPlaying: (nowPlaying) => set({ nowPlaying }),
  rooftopDJ: ROOFTOP_GUEST,
  setRooftopDJ: (rooftopDJ) => set({ rooftopDJ }),
  stageAct: { rooftop: 0, main: 0, contre: 0, flamant: 0 },
  setStageAct: (stage, index) => set({ stageAct: { ...get().stageAct, [stage]: index } }),
  setSceneReady: () => set({ sceneReady: true }),

  setPhase: (phase) => set({ phase }),
  setCamMode: (camMode) => set({ camMode, ...(camMode !== 'focus' ? { selected: null } : {}) }),
  setPanel: (panel) => set({ panel }),
  select: (selected) =>
    set(selected ? { selected, camMode: 'focus', specialTick: get().specialTick + 1 } : { selected: null, camMode: 'overview' }),
  setHovered: (hovered) => set({ hovered }),
  setTod: (tod) => set({ tod }),
  toggleDJ: (v) => set({ djActive: v ?? !get().djActive }),
  toggleSound: () => set({ soundOn: !get().soundOn }),
  revealCrew: () => set({ crewRevealed: true }),
  special: () => set({ specialTick: get().specialTick + 1 }),
  poke: (id) => set({ pokes: { ...get().pokes, [id]: performance.now() / 1000 } }),
  setQuality: (quality) => set({ quality }),
}))

/** Secondes écoulées depuis la dernière interaction avec un objet (Infinity si jamais). */
export const sincePoke = (id: string) => {
  const t = useStore.getState().pokes[id]
  return t === undefined ? Infinity : performance.now() / 1000 - t
}

import type { Layer, Rng } from './tracks'

export type SectionName = 'intro' | 'groove' | 'break' | 'build' | 'drop' | 'outro'

export type Section = {
  name: SectionName
  bars: number
  layers: Layer[]
  /** énergie 0..1 (pilote les visuels : lumières, persos) */
  energy: number
}

const ALL: Layer[] = ['kick', 'hat', 'ohat', 'clap', 'perc', 'shaker', 'bass', 'stab', 'lead', 'vox']

/**
 * Structure d'un morceau. Varie à chaque génération :
 * nombre de drops, longueur du break, éléments présents dans le groove…
 */
export function makeArrangement(r: Rng): Section[] {
  const groove: Layer[] = ['kick', 'hat', 'ohat', 'clap', 'perc', 'shaker', 'bass']
  if (r() < 0.5) groove.push('stab')
  const breakLayers: Layer[] = ['pad', 'lead', 'vox', ...(r() < 0.5 ? (['shaker'] as Layer[]) : [])]
  const build: Layer[] = ['hat', 'pad', 'lead', 'shaker']
  const s: Section[] = [
    { name: 'intro', bars: 16, layers: ['kick', 'hat', 'perc', 'shaker'], energy: 0.55 },
    { name: 'groove', bars: 16, layers: groove, energy: 0.75 },
    { name: 'break', bars: r() < 0.5 ? 8 : 16, layers: breakLayers, energy: 0.3 },
    { name: 'build', bars: 8, layers: build, energy: 0.6 },
    { name: 'drop', bars: 16, layers: ALL, energy: 1 },
  ]
  if (r() < 0.55) {
    // deuxième vague : break court + nouvelle montée + drop
    s.push({ name: 'groove', bars: 8, layers: groove.filter((l) => l !== 'bass' || r() < 0.5), energy: 0.7 })
    s.push({ name: 'break', bars: 8, layers: breakLayers, energy: 0.3 })
    s.push({ name: 'build', bars: 8, layers: build, energy: 0.6 })
    s.push({ name: 'drop', bars: 16, layers: ALL, energy: 1 })
  }
  s.push({ name: 'outro', bars: 16, layers: ['kick', 'hat', 'ohat', 'perc', 'shaker', 'bass'], energy: 0.6 })
  return s
}

export const totalBars = (a: Section[]) => a.reduce((n, s) => n + s.bars, 0)

/** Section et mesure locale à une mesure donnée du morceau. */
export function sectionAt(a: Section[], bar: number): { section: Section; index: number; barIn: number; start: number } | null {
  let start = 0
  for (let i = 0; i < a.length; i++) {
    if (bar < start + a[i].bars) return { section: a[i], index: i, barIn: bar - start, start }
    start += a[i].bars
  }
  return null
}

/** Mesure de début de la première section d'un nom donné (pour démarrer un morceau sur son groove ou son drop). */
export function barOf(a: Section[], name: SectionName) {
  let start = 0
  for (const s of a) {
    if (s.name === name) return start
    start += s.bars
  }
  return 0
}

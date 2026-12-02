/**
 * Paliers de qualité graphique.
 * Le palier de départ dépend de l'appareil ; ensuite la résolution s'ajuste en continu
 * selon les fps réels, et le palier baisse si ça ne suffit pas (voir BoatScene).
 */
export type Quality = 'high' | 'medium' | 'low'

export type QualitySettings = {
  /** densité de pixels maximale (plafonnée à celle de l'écran) */
  dprMax: number
  /** ombres portées du soleil */
  shadows: boolean
  /** épaisseur minimale d'un contour « encre » pour être dessiné (les plus fins coûtent sans se voir) */
  inkMin: number
  /** subdivisions de la mer */
  oceanSegments: number
  /** octaves du bruit de la mer */
  oceanOctaves: number
  /** nombre de flocons */
  snowflakes: number
  /** lumières de fête (ponctuelles) */
  partyLights: boolean
  /** objets qui flottent autour du bateau */
  floaters: number
}

export const QUALITY: Record<Quality, QualitySettings> = {
  high: {
    dprMax: 1.75,
    shadows: true,
    inkMin: 0.012,
    oceanSegments: 240,
    oceanOctaves: 4,
    snowflakes: 1400,
    partyLights: true,
    floaters: 14,
  },
  medium: {
    dprMax: 1.5,
    shadows: false,
    inkMin: 0.02,
    oceanSegments: 160,
    oceanOctaves: 3,
    snowflakes: 900,
    partyLights: true,
    floaters: 10,
  },
  low: { dprMax: 1.5, shadows: false, inkMin: 0.03, oceanSegments: 110, oceanOctaves: 2, snowflakes: 500, partyLights: false, floaters: 6 },
}

export const LOWER: Record<Quality, Quality> = { high: 'medium', medium: 'low', low: 'low' }

/** Téléphone ou tablette (écran tactile et petit côté d'écran modeste). */
export function isMobileDevice() {
  if (typeof window === 'undefined') return false
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  return !!touch && Math.min(window.screen.width, window.screen.height) < 900
}

/** Palier imposé par l'URL (?quality=high|medium|low) : il ne change plus ensuite. */
export function forcedQuality(): Quality | null {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search).get('quality')
  return q === 'high' || q === 'medium' || q === 'low' ? q : null
}

/** Palier de départ selon l'appareil (ou celui imposé par l'URL). */
export function initialQuality(): Quality {
  if (typeof window === 'undefined') return 'high'
  const forced = forcedQuality()
  if (forced) return forced
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const memory = nav.deviceMemory ?? 4
  if (isMobileDevice()) return cores >= 8 && memory >= 6 ? 'medium' : 'low'
  return cores <= 4 ? 'medium' : 'high'
}

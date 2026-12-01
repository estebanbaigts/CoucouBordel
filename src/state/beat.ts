import { DEFAULT_BPM } from '../config/audio'

/** Horloge musicale partagée (mise à jour par <BeatClock/>). */
export const beat = {
  bpm: DEFAULT_BPM,
  /** temps en beats depuis le début */
  t: 0,
  /** 1 au moment du kick, décroît jusqu'au prochain */
  pulse: 0,
  /** intensité globale : faible au repos, forte quand la cabine DJ est lancée */
  energy: 0.25,
  /** temps (en beats) du dernier drop, pour les réactions visuelles */
  dropAt: -999,
}

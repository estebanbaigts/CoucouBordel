/**
 * Réglages audio.
 *
 * La musique de chaque scène est configurée artiste par artiste :
 * - src/config/stages.ts : `soundcloud` de chaque invité ;
 * - src/config/crew.ts : `soundcloud` (playlist) de chaque membre du crew.
 * Un lien SoundCloud vide = set généré en Web Audio dans le style de l'artiste
 * (src/audio/dj) : aucun sample, aucune musique commerciale.
 */

/** Tempo de l'horloge visuelle quand le tempo réel est inconnu (SoundCloud, son coupé). */
export const DEFAULT_BPM = 124

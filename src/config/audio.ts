/**
 * Extraits musicaux — UNIQUEMENT des fichiers fournis et autorisés par le collectif.
 * Déposez les fichiers dans /public/audio puis référencez-les ici.
 * Ils sont alors enchaînés en fondu (8 s) et `bpm` sert à caler les lumières.
 *
 * Tant que la liste est vide, la cabine DJ joue un DJ set génératif synthétisé
 * en Web Audio (src/audio/dj) : aucun sample, aucune musique commerciale.
 */
export type Track = { title: string; artist: string; src: string; bpm?: number }

export const TRACKS: Track[] = []

/** Tempo utilisé pour les extraits sans `bpm` et pour l'horloge visuelle au repos. */
export const DEFAULT_BPM = 124

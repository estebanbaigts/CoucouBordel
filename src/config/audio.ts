/**
 * Extraits musicaux — UNIQUEMENT des fichiers fournis et autorisés par le collectif.
 * Déposez les fichiers dans /public/audio puis référencez-les ici.
 * Tant que la liste est vide, la cabine DJ joue un petit beat synthétisé
 * (généré en Web Audio, aucun sample commercial).
 */
export type Track = { title: string; artist: string; src: string; bpm?: number }

export const TRACKS: Track[] = []

export const DEFAULT_BPM = 124

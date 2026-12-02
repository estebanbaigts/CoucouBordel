/**
 * Repères de mise en place du bateau (coordonnées locales du bateau, x vers la proue).
 * Source unique : la coque, les salles, les décors, les personnages, la mer et la
 * caméra se placent tous à partir de ces valeurs.
 */

/** Longueur de la coque et demi-largeur (bau). */
export const HULL_LENGTH = 20
export const HALF_LENGTH = HULL_LENGTH / 2
export const HALF_BEAM = 2.6
export const DECK_Y = 1.0
/** Dessus du plancher du pont principal. */
export const DECK_TOP = 1.1

/** Grande cabine du pont = MAIN ROOM. */
export const CABIN = { x0: -7.2, x1: 3.2, hz: 1.8, y0: DECK_TOP, y1: 3.2 }
/** Toit de la cabine = ROOFTOP. */
export const UPPER = { x0: -7.5, x1: 3.65, hz: 2.05, top: 3.4 }
/** Timonerie, à l'arrière du rooftop. */
export const WHEEL = { x0: -7.15, x1: -4.75, hz: 1.3, y0: 3.4, y1: 5.2, roofTop: 5.65 }
/** Salle dans la coque = CONTRE-SOIRÉE. Le plafond est le dessous du pont. */
export const HOLD = { x0: -6.6, x1: 4.6, floor: -1.45, ceil: 0.96, hz: 2.05 }

export const MAST = { x: 7.0, top: 8.8, nestY: 6.0 }
/** Cabine DJ du rooftop. */
export const BOOTH = { x: 2.75, y: UPPER.top }
/** Barbecue du rooftop (Champion du monde du barbecue). */
export const GRILL = { x: 0.6, z: 1.15 }
export const FUNNEL = { x: -3.9, z: -1.2 }

/** Pont avant (dancefloor de plein air). */
export const FRONT = { dance: 5.3, speakers: 4.15 }
/** Pont arrière. */
export const STERN = { pole: -9.25, tree: -8.45, gifts: -8.55, bollard: -8.6 }
/** Pointe de l'étrave et point d'amarrage de la remorque du flamant. */
export const BOW_TIP = HALF_LENGTH - 0.2

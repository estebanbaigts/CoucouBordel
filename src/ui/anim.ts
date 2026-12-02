import gsap from 'gsap'

type Targets = gsap.TweenTarget
type Vars = gsap.TweenVars

/**
 * Animation d'entrée robuste : part de `from` et revient TOUJOURS à l'état normal
 * (valeurs finales explicites), puis rend la main au CSS.
 *
 * Contrairement à gsap.from(), qui prend la position actuelle comme destination,
 * elle ne peut pas rester figée à mi-chemin si l'élément était déjà en train de
 * bouger (transition CSS, panneau rouvert, double montage de React en dev).
 */
export function enter(targets: Targets, from: Vars, opts: Vars = {}) {
  // la transition CSS (survol) est coupée pendant l'entrée pour ne pas se battre avec GSAP
  const to: Vars = { clearProps: 'transform,opacity,transition', ...opts }
  for (const k of Object.keys(from)) {
    if (k === 'x' || k === 'y' || k === 'rotate' || k === 'xPercent' || k === 'yPercent') to[k] = 0
    else if (k === 'opacity' || k === 'scale') to[k] = 1
  }
  return gsap.fromTo(targets, { ...from, transition: 'none' }, to)
}

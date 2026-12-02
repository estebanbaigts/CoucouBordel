import * as THREE from 'three'

/** Un emplacement sur le bateau : position (repère du bateau) et orientation. */
export type Spot = { pos: [number, number, number]; rotY: number }

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)

/**
 * Saut cartoon d'un emplacement à un autre (passage de relais aux platines) :
 * arc parabolique dont la hauteur dépend de la distance.
 */
export class Hop {
  private from = new THREE.Vector3()
  private to = new THREE.Vector3()
  private fromRot = 0
  private toRot = 0
  private start = -1
  private key = ''
  private height = 1
  readonly duration: number

  constructor(duration = 1.4) {
    this.duration = duration
  }

  /** Change de destination ; la première fois, le personnage est posé directement. */
  retarget(key: string, spot: Spot, obj: THREE.Object3D, now: number) {
    if (key === this.key) return
    this.to.set(...spot.pos)
    this.toRot = spot.rotY
    if (this.key === '') {
      obj.position.copy(this.to)
      obj.rotation.y = this.toRot
    } else {
      this.from.copy(obj.position)
      this.fromRot = obj.rotation.y
      this.start = now
      this.height = 1.1 + this.from.distanceTo(this.to) * 0.22
    }
    this.key = key
  }

  /** Applique le saut en cours. Renvoie sa progression (0..1), ou -1 si aucun saut. */
  apply(obj: THREE.Object3D, now: number) {
    if (this.start < 0) return -1
    const p = Math.min(1, (now - this.start) / this.duration)
    const e = ease(p)
    obj.position.lerpVectors(this.from, this.to, e)
    obj.position.y += Math.sin(p * Math.PI) * this.height
    // la vrille est jouée par l'animation du personnage ; ici on tourne juste vers la destination
    obj.rotation.y = THREE.MathUtils.lerp(this.fromRot, this.toRot, e)
    if (p >= 1) {
      obj.rotation.y = this.toRot
      this.start = -1
    }
    return p
  }
}

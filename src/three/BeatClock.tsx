import { useFrame } from '@react-three/fiber'
import { beat } from '../state/beat'
import { useStore } from '../state/store'
import { audio } from '../audio/AudioManager'

/** Avance l'horloge musicale ; se cale sur l'audio quand il joue. */
export function BeatClock() {
  useFrame((_, dt) => {
    const st = useStore.getState()
    const synced = audio.beatTime()
    if (synced !== null) beat.t = synced
    else beat.t += (Math.min(dt, 0.05) * beat.bpm) / 60
    const frac = beat.t % 1
    beat.pulse = Math.exp(-frac * 7)
    const target = st.djActive ? 1 : st.reducedMotion ? 0.1 : 0.3
    beat.energy += (target - beat.energy) * Math.min(1, dt * 2)
  }, -1)
  return null
}

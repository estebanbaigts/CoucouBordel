import { DEFAULT_BPM } from '../config/audio'
import type { NowPlaying } from './dj/DJSet'
import type { SectionName } from './dj/arrangement'
import type { StageId } from '../config/stages'
import { GeneratedPlayer, SoundCloudPlayer, type StagePlayer, type StageSource } from './StagePlayers'

/** Morceau en cours, avec la scène qui le joue. */
export type StageNowPlaying = NowPlaying & { stage: StageId }

const MASTER_LEVEL = 0.55

/** Courbe tanh normalisée : transparente à bas niveau, arrondit les crêtes. */
export function softClipCurve(n = 1024) {
  const c = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    c[i] = Math.tanh(x * 1.5) / Math.tanh(1.5)
  }
  return c
}

/**
 * Point d'entrée audio du site : on entend la scène où l'on se trouve.
 * Chaque scène joue soit le lien SoundCloud de l'artiste en cours, soit un DJ set
 * génératif dans son style (voir ./dj). Passer d'une salle à l'autre fait un fondu
 * « à travers le mur ». Rien ne joue sans action explicite (son coupé par défaut).
 */
class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  /** entrée du master (compresseur) */
  private bus: AudioNode | null = null
  /** scène écoutée et son lecteur */
  private current: { key: string; stage: StageId; player: StagePlayer } | null = null
  private listener: (n: StageNowPlaying | null) => void = () => {}

  get playing() {
    return this.current !== null
  }

  /** Abonnement aux changements de morceau / section (pour l'interface). */
  onNowPlaying(fn: (n: StageNowPlaying | null) => void) {
    this.listener = fn
  }

  private ensure() {
    if (!this.ctx) {
      const ctx = new AudioContext()
      // master : compresseur de bus puis limiteur, pour un son plein sans saturer
      const glue = ctx.createDynamicsCompressor()
      glue.threshold.value = -16
      glue.ratio.value = 3
      glue.attack.value = 0.01
      glue.release.value = 0.2
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -8
      limiter.ratio.value = 20
      limiter.attack.value = 0.001
      limiter.release.value = 0.12
      this.master = ctx.createGain()
      this.master.gain.value = MASTER_LEVEL
      // écrêtage doux de sécurité : le signal ne dépasse jamais 0 dBFS
      const safety = ctx.createWaveShaper()
      safety.curve = softClipCurve()
      glue.connect(limiter).connect(this.master).connect(safety).connect(ctx.destination)
      this.ctx = ctx
      this.bus = glue
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  /**
   * Fait jouer une scène. `key` identifie la source : tant qu'elle ne change pas, rien ne
   * se passe ; sinon l'ancienne source s'étouffe (« à travers le mur ») et la nouvelle entre.
   */
  playStage(stage: StageId, source: StageSource, key: string, from: SectionName = 'groove') {
    if (this.current?.key === key) return
    const ctx = this.ensure()
    this.current?.player.stop()
    const info = (n: NowPlaying) => {
      if (this.current?.player === player) this.listener({ ...n, stage })
    }
    const player: StagePlayer =
      source.kind === 'soundcloud'
        ? new SoundCloudPlayer(source.url, source.artist, info, () => this.listener(null))
        : new GeneratedPlayer(ctx, this.bus!, source.programmer, info)
    this.current = { key, stage, player }
    player.start(from)
  }

  stop() {
    this.current?.player.stop()
    this.current = null
    this.listener(null)
  }

  /** Morceau suivant sur la scène écoutée. */
  skip() {
    this.current?.player.skip()
  }

  get bpm() {
    return this.current?.player.bpm ?? DEFAULT_BPM
  }

  /** Temps musical (en temps) de la source qui joue, ou null si inconnu. */
  beatTime(): number | null {
    return this.current?.player.beatTime() ?? null
  }

  /** Énergie du moment (0..1) : break calme, drop à fond. */
  energy(): number {
    return this.current?.player.energy() ?? 0.8
  }

  /** Corne de brume (clic sur la cheminée). */
  horn() {
    const ctx = this.ensure()
    const t = ctx.currentTime
    for (const fr of [110, 138.6]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = fr
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = 600
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.18, t + 0.08)
      g.gain.setValueAtTime(0.18, t + 0.9)
      g.gain.linearRampToValueAtTime(0, t + 1.2)
      o.connect(f).connect(g).connect(ctx.destination)
      o.start(t)
      o.stop(t + 1.25)
    }
  }

  /** « Ho ho ho » du Père Noël : trois syllabes de voix grave filtrée en « o ». */
  hohoho() {
    const ctx = this.ensure()
    const t0 = ctx.currentTime
    ;[0, 0.32, 0.64].forEach((d, i) => {
      const t = t0 + d
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(i === 2 ? 98 : 110, t)
      o.frequency.exponentialRampToValueAtTime(i === 2 ? 82 : 92, t + 0.25)
      const g = ctx.createGain()
      g.gain.value = 0
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.35, t + 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28)
      for (const f of [450, 800]) {
        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.value = f
        bp.Q.value = 6
        o.connect(bp).connect(g)
      }
      g.connect(ctx.destination)
      o.start(t)
      o.stop(t + 0.3)
    })
  }

  /** Petit « pop » d'interaction. */
  blip(freq = 660) {
    const ctx = this.ensure()
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(freq * 1.8, t + 0.08)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.12, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.16)
  }
}

export const audio = new AudioManager()

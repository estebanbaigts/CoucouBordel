import { TRACKS, DEFAULT_BPM, type Track as FileTrack } from '../config/audio'
import { DJSet, type NowPlaying } from './dj/DJSet'

/**
 * Point d'entrée audio du site.
 * - Si des extraits autorisés sont fournis (config/audio.ts), ils sont enchaînés en fondu.
 * - Sinon, un DJ set génératif est synthétisé en direct (voir ./dj) : morceaux tous
 *   différents, montées, drops, effets et transitions de DJ. Aucun sample.
 * Rien ne joue sans action explicite de l'utilisateur (son coupé par défaut).
 */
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

class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  /** entrée du master (compresseur) */
  private bus: AudioNode | null = null
  private set: DJSet | null = null
  private files: FilePlaylist | null = null
  private listener: (n: NowPlaying | null) => void = () => {}
  playing = false

  /** Abonnement aux changements de morceau / section (pour l'interface). */
  onNowPlaying(fn: (n: NowPlaying | null) => void) {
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

  play() {
    if (this.playing) return
    const ctx = this.ensure()
    this.playing = true
    this.master!.gain.cancelScheduledValues(ctx.currentTime)
    this.master!.gain.setValueAtTime(MASTER_LEVEL, ctx.currentTime)
    if (TRACKS.length) {
      this.files = new FilePlaylist(ctx, this.bus!, TRACKS)
      this.files.start()
      return
    }
    this.set = new DJSet(ctx, this.bus!, (n) => this.listener(n))
    this.set.start()
  }

  stop() {
    if (!this.playing || !this.ctx) return
    this.playing = false
    const t = this.ctx.currentTime
    this.master!.gain.setTargetAtTime(0, t, 0.08)
    const set = this.set
    const files = this.files
    this.set = null
    this.files = null
    set?.stop()
    files?.stop()
    this.listener(null)
  }

  /** Morceau suivant. */
  skip() {
    this.set?.skip()
    this.files?.skip()
  }

  get bpm() {
    return this.set?.bpm ?? this.files?.bpm ?? DEFAULT_BPM
  }

  /** Temps musical (en temps) de la source qui joue, ou null si rien ne joue. */
  beatTime(): number | null {
    if (!this.playing) return null
    return this.set?.beatTime() ?? this.files?.beatTime() ?? null
  }

  /** Énergie du moment (0..1) : break calme, drop à fond. */
  energy(): number {
    return this.set?.energy() ?? 0.8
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

/** Enchaînement des extraits fournis, avec fondu enchaîné de 8 secondes. */
class FilePlaylist {
  private i = 0
  private el: HTMLAudioElement | null = null
  private next: HTMLAudioElement | null = null
  private timer: number | null = null
  bpm = DEFAULT_BPM

  constructor(
    private ctx: AudioContext,
    private out: AudioNode,
    private tracks: FileTrack[],
  ) {}

  private open(track: FileTrack) {
    const el = new Audio(track.src)
    el.crossOrigin = 'anonymous'
    this.ctx.createMediaElementSource(el).connect(this.out)
    return el
  }

  start() {
    this.el = this.open(this.tracks[0])
    this.bpm = this.tracks[0].bpm ?? DEFAULT_BPM
    void this.el.play()
    this.timer = window.setInterval(() => this.check(), 250)
  }

  private check() {
    const el = this.el
    if (!el || this.next || !el.duration) return
    if (el.duration - el.currentTime < 8) this.crossfade()
  }

  private crossfade() {
    const cur = this.el!
    this.i = (this.i + 1) % this.tracks.length
    const nxt = this.open(this.tracks[this.i])
    this.next = nxt
    nxt.volume = 0
    void nxt.play()
    const t0 = performance.now()
    const id = window.setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / 8000)
      nxt.volume = k
      cur.volume = 1 - k
      if (k >= 1) {
        clearInterval(id)
        cur.pause()
        this.el = nxt
        this.next = null
        this.bpm = this.tracks[this.i].bpm ?? DEFAULT_BPM
      }
    }, 50)
  }

  skip() {
    if (!this.next) this.crossfade()
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
    this.el?.pause()
    this.next?.pause()
  }

  beatTime() {
    return this.el ? (this.el.currentTime * this.bpm) / 60 : null
  }
}

export const audio = new AudioManager()

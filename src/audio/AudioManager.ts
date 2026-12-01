import { TRACKS, DEFAULT_BPM, type Track } from '../config/audio'
import { beat } from '../state/beat'

/**
 * Gestion audio :
 * - si des extraits autorisés sont fournis (config/audio.ts), ils sont joués ;
 * - sinon, petit groove house synthétisé en Web Audio (kick / hat / basse),
 *   100 % généré — aucune musique commerciale.
 * Rien ne joue sans action explicite de l'utilisateur (son coupé par défaut).
 */
class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private el: HTMLAudioElement | null = null
  private track: Track | null = null
  private timer: number | null = null
  private nextStep = 0
  private step = 0
  private startAt = 0
  private bpm = DEFAULT_BPM
  playing = false

  private ensure() {
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.5
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') this.ctx.resume()
    return this.ctx
  }

  play() {
    if (this.playing) return
    this.playing = true
    if (TRACKS.length) {
      this.track = TRACKS[Math.floor(Math.random() * TRACKS.length)]
      this.bpm = this.track.bpm ?? DEFAULT_BPM
      this.el = new Audio(this.track.src)
      this.el.loop = true
      this.el.play().catch(() => (this.playing = false))
      return
    }
    const ctx = this.ensure()
    this.bpm = DEFAULT_BPM
    // aligne le synthé sur la phase actuelle de l'horloge visuelle
    this.startAt = ctx.currentTime + 0.05 - (beat.t * 60) / this.bpm
    this.step = Math.ceil(beat.t * 4)
    this.nextStep = this.startAt + (this.step * 60) / this.bpm / 4
    this.timer = window.setInterval(() => this.schedule(), 25)
  }

  stop() {
    this.playing = false
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.el?.pause()
    this.el = null
  }

  /** Temps musical (en beats) de la source audio, ou null si rien ne joue. */
  beatTime(): number | null {
    if (!this.playing) return null
    if (this.el) return (this.el.currentTime * this.bpm) / 60
    if (this.ctx) return ((this.ctx.currentTime - this.startAt) * this.bpm) / 60
    return null
  }

  private schedule() {
    const ctx = this.ctx!
    const sixteenth = 60 / this.bpm / 4
    while (this.nextStep < ctx.currentTime + 0.12) {
      const s = this.step % 16
      if (s % 4 === 0) this.kick(this.nextStep)
      if (s % 4 === 2) this.hat(this.nextStep, 0.22)
      if (s % 2 === 1) this.hat(this.nextStep, 0.05)
      if (s === 4 || s === 12) this.clap(this.nextStep)
      const bass = [0, 0, 7, 0, 0, 10, 0, 7, 0, 0, 3, 0, 5, 0, 7, 0][s]
      if (s % 4 !== 0 && s % 2 === 0) this.bass(this.nextStep, 45 * Math.pow(2, bass / 12))
      this.nextStep += sixteenth
      this.step++
    }
  }

  private kick(t: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(150, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12)
    g.gain.setValueAtTime(0.9, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.4)
  }
  private noise(t: number, dur: number, hp: number, gain: number) {
    const ctx = this.ctx!
    const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    const f = ctx.createBiquadFilter()
    f.type = 'highpass'
    f.frequency.value = hp
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(f).connect(g).connect(this.master!)
    src.start(t)
  }
  private hat(t: number, gain: number) {
    this.noise(t, 0.05, 7000, gain)
  }
  private clap(t: number) {
    this.noise(t, 0.18, 1500, 0.25)
  }
  private bass(t: number, freq: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.value = freq
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(900, t)
    f.frequency.exponentialRampToValueAtTime(120, t + 0.18)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.25, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    o.connect(f).connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.22)
  }

  /** Corne de brume (clic sur la cheminée), seulement si le son est activé. */
  horn() {
    const ctx = this.ensure()
    const t = ctx.currentTime
    ;[110, 138.6].forEach((fr) => {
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
      o.connect(f).connect(g).connect(this.master!)
      o.start(t)
      o.stop(t + 1.25)
    })
  }

  /** Petit « pop » d'interface. */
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
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + 0.16)
  }
}

export const audio = new AudioManager()

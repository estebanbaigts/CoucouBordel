import { DJSet, type NowPlaying, type Programmer } from './dj/DJSet'
import type { SectionName } from './dj/arrangement'
import { DEFAULT_BPM } from '../config/audio'

/** Ce qu'une scène fait jouer : un set généré (programmé) ou un lien SoundCloud. */
export type StageSource = { kind: 'generated'; programmer: Programmer } | { kind: 'soundcloud'; url: string; artist: string }

/** Interface commune aux lecteurs de scène. */
export interface StagePlayer {
  readonly bpm: number
  start(from: SectionName): void
  /** fondu de sortie (son étouffé « à travers le mur ») puis arrêt */
  stop(): void
  skip(): void
  /** temps musical en temps, ou null si inconnu (SoundCloud) */
  beatTime(): number | null
  energy(): number
}

const FADE = 1.4

/** Set généré, avec un filtre passe-bas pour les fondus d'une salle à l'autre. */
export class GeneratedPlayer implements StagePlayer {
  private set: DJSet
  private gain: GainNode
  private muffle: BiquadFilterNode

  constructor(
    private ctx: AudioContext,
    out: AudioNode,
    programmer: Programmer,
    onInfo: (n: NowPlaying) => void,
  ) {
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    this.muffle = ctx.createBiquadFilter()
    this.muffle.type = 'lowpass'
    this.muffle.frequency.value = 400
    this.muffle.connect(this.gain).connect(out)
    this.set = new DJSet(ctx, this.muffle, onInfo, programmer)
  }

  get bpm() {
    return this.set.bpm
  }

  start(from: SectionName) {
    const t = this.ctx.currentTime
    this.set.start(true, from)
    this.gain.gain.setValueAtTime(0, t)
    this.gain.gain.linearRampToValueAtTime(1, t + FADE)
    this.muffle.frequency.setValueAtTime(400, t)
    this.muffle.frequency.exponentialRampToValueAtTime(20000, t + FADE)
  }

  stop() {
    const t = this.ctx.currentTime
    this.gain.gain.cancelScheduledValues(t)
    this.gain.gain.setValueAtTime(this.gain.gain.value, t)
    this.gain.gain.linearRampToValueAtTime(0, t + FADE)
    this.muffle.frequency.cancelScheduledValues(t)
    this.muffle.frequency.setValueAtTime(this.muffle.frequency.value, t)
    this.muffle.frequency.exponentialRampToValueAtTime(300, t + FADE)
    window.setTimeout(
      () => {
        this.set.stop()
        this.gain.disconnect()
      },
      FADE * 1000 + 200,
    )
  }

  skip() {
    this.set.skip()
  }

  beatTime() {
    return this.set.beatTime()
  }

  energy() {
    return this.set.energy()
  }
}

/* ───────────── SoundCloud ───────────── */

type SCWidget = {
  bind(event: string, cb: () => void): void
  play(): void
  pause(): void
  next(): void
  setVolume(v: number): void
  getCurrentSound(cb: (s: { title?: string } | null) => void): void
}
type SCApi = { Widget: ((el: HTMLIFrameElement) => SCWidget) & { Events: Record<string, string> } }

let scApi: Promise<SCApi> | null = null
/** Charge l'API du lecteur SoundCloud (une seule fois, uniquement si un lien est configuré). */
function loadSoundCloud(): Promise<SCApi> {
  scApi ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://w.soundcloud.com/player/api.js'
    s.async = true
    s.onload = () => resolve((window as unknown as { SC: SCApi }).SC)
    s.onerror = () => reject(new Error('SoundCloud indisponible'))
    document.head.appendChild(s)
  })
  return scApi
}

/**
 * Lecteur SoundCloud officiel (iframe cachée) pour les liens fournis par les artistes.
 * Le son ne passe pas par Web Audio (iframe d'un autre domaine) : pas de filtre ni de
 * synchro au beat, mais des fondus de volume.
 */
export class SoundCloudPlayer implements StagePlayer {
  readonly bpm = DEFAULT_BPM
  private frame: HTMLIFrameElement
  private widget: SCWidget | null = null
  private volume = 0
  private fadeTimer: number | null = null
  private stopped = false

  constructor(
    url: string,
    private artist: string,
    private onInfo: (n: NowPlaying) => void,
    private onError: () => void,
  ) {
    this.frame = document.createElement('iframe')
    this.frame.allow = 'autoplay'
    this.frame.title = `SoundCloud : ${artist}`
    this.frame.className = 'sc-frame'
    this.frame.src = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&auto_play=false&visual=false&show_comments=false`
    document.body.appendChild(this.frame)
  }

  start() {
    loadSoundCloud()
      .then((SC) => {
        if (this.stopped) return
        const w = SC.Widget(this.frame)
        this.widget = w
        w.bind(SC.Widget.Events.READY, () => {
          w.setVolume(0)
          w.play()
          this.fadeTo(100)
        })
        w.bind(SC.Widget.Events.PLAY, () =>
          w.getCurrentSound((s) =>
            this.onInfo({
              title: s?.title ?? 'SoundCloud',
              artist: this.artist,
              style: 'house',
              section: 'groove',
              transition: null,
              source: 'soundcloud',
            }),
          ),
        )
      })
      .catch(this.onError)
  }

  private fadeTo(target: number, done?: () => void) {
    if (this.fadeTimer) clearInterval(this.fadeTimer)
    this.fadeTimer = window.setInterval(
      () => {
        this.volume += Math.sign(target - this.volume) * 5
        if (Math.abs(target - this.volume) <= 5) this.volume = target
        this.widget?.setVolume(this.volume)
        if (this.volume === target) {
          clearInterval(this.fadeTimer!)
          this.fadeTimer = null
          done?.()
        }
      },
      (FADE * 1000) / 20,
    )
  }

  stop() {
    this.stopped = true
    this.fadeTo(0, () => {
      this.widget?.pause()
      this.frame.remove()
    })
    if (!this.widget) this.frame.remove()
  }

  skip() {
    this.widget?.next()
  }

  beatTime() {
    return null
  }

  energy() {
    return 0.8
  }
}

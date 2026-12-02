import { Deck, type Buses } from './Deck'
import { makeArrangement, barOf, type SectionName } from './arrangement'
import { ALL_STYLES, makeRng, makeTrack, type Rng, type Style, type Track } from './tracks'
import * as I from './instruments'

export type Transition = 'blend' | 'filter' | 'echo' | 'slam'

/** Journal du set : morceaux lancés et transitions (utile pour le debug et les tests). */
export type SetEvent = { time: number; kind: 'track' | 'transition'; title: string; style: Style; transition?: Transition }

export type NowPlaying = {
  title: string
  artist?: string
  style: Style
  section: SectionName
  transition: Transition | null
  /** 'soundcloud' quand c'est le vrai son de l'artiste qui joue */
  source?: 'generated' | 'soundcloud'
}

/** Programmation d'une scène : style et artiste du prochain morceau. */
export type Programmer = () => { style: Style; artist: string }

const LOOKAHEAD = 0.15

/**
 * DJ set génératif : deux platines, une horloge maître, une file de morceaux
 * tous différents, et des transitions variées (fondu avec échange des basses,
 * balayage de filtre, coupure sur écho, enchaînement direct sur le drop).
 */
export class DJSet {
  readonly bpm: number
  private rng: Rng
  private decks: [Deck, Deck]
  private cur = 0
  private step = 0
  private nextTime = 0
  private startAt = 0
  private timer: number | null = null
  private transition: { type: Transition; from: number; to: number; startStep: number; endStep: number } | null = null
  private skipRequested = false
  private recentStyles: Style[] = []
  private lastInfo = ''
  private delayFb: GainNode
  readonly history: SetEvent[] = []

  constructor(
    private ctx: AudioContext,
    out: AudioNode,
    private onInfo: (n: NowPlaying) => void,
    /** si fourni, impose le style (et l'artiste) de chaque morceau */
    private programmer?: Programmer,
  ) {
    this.rng = makeRng(Date.now())
    this.bpm = 120 + Math.floor(this.rng() * 7) // 120 → 126 bpm, différent à chaque set

    // bus d'effets partagés
    const master = ctx.createGain()
    master.connect(out)
    const delay = ctx.createDelay(2)
    delay.delayTime.value = (60 / this.bpm) * 0.75 // croche pointée
    this.delayFb = ctx.createGain()
    this.delayFb.gain.value = 0.42
    const delayTone = ctx.createBiquadFilter()
    delayTone.type = 'bandpass'
    delayTone.frequency.value = 1600
    delayTone.Q.value = 0.5
    const delayIn = ctx.createGain()
    delayIn.connect(delay).connect(delayTone).connect(this.delayFb).connect(delay)
    delayTone.connect(master)
    const verb = ctx.createConvolver()
    verb.buffer = I.makeImpulse(ctx)
    const verbIn = ctx.createGain()
    const verbOut = ctx.createGain()
    verbOut.gain.value = 0.7
    verbIn.connect(verb).connect(verbOut).connect(master)
    const fx = ctx.createGain()
    fx.gain.value = 0.8
    fx.connect(master)
    fx.connect(verbIn)

    const buses: Buses = { master, delay: delayIn, verb: verbIn, fx }
    this.decks = [new Deck(ctx, buses, this.rng), new Deck(ctx, buses, this.rng)]
  }

  get sixteenth() {
    return 60 / this.bpm / 4
  }

  /**
   * Lance le set. `realtime: false` = pas d'horloge (rendu hors-ligne via scheduleUntil).
   * `from` : section où démarre le premier morceau (ex. 'groove' quand on entre dans une salle).
   */
  start(realtime = true, from: SectionName = 'intro') {
    this.startAt = this.ctx.currentTime + 0.1
    this.nextTime = this.startAt
    this.step = 0
    const d = this.decks[0]
    const track = this.nextTrack()
    const arr = makeArrangement(this.rng)
    d.load(track, arr, 0, barOf(arr, from))
    d.fader.gain.setValueAtTime(1, this.startAt)
    this.history.push({ time: this.startAt, kind: 'track', title: track.title, style: track.style })
    if (realtime) {
      this.timer = window.setInterval(() => this.tick(), 25)
      this.tick()
    }
  }

  stop() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    this.decks.forEach((d) => d.unload())
  }

  /** Passe au morceau suivant (transition rapide au début de la mesure suivante). */
  skip() {
    // pendant une transition, la demande est gardée et appliquée juste après
    this.skipRequested = true
  }

  /** Temps musical écoulé, en temps (beats). */
  beatTime() {
    return ((this.ctx.currentTime - this.startAt) * this.bpm) / 60
  }

  /** Énergie actuelle (0..1) du morceau principal, pour les visuels. */
  energy() {
    const info = this.leadDeck().info(this.currentStep())
    return info?.energy ?? 0.6
  }

  private currentStep() {
    return Math.max(0, Math.floor((this.ctx.currentTime - this.startAt) / this.sixteenth))
  }

  /** Platine « principale » : celle qui sort, puis celle qui entre à mi-transition. */
  private leadDeck() {
    const tr = this.transition
    if (tr && this.currentStep() >= (tr.startStep + tr.endStep) / 2) return this.decks[tr.to]
    return this.decks[this.cur]
  }

  /** Choisit un style différent des derniers joués, puis génère le morceau. */
  private nextTrack(): Track {
    const prevRoot = this.decks?.[this.cur]?.track?.root
    if (this.programmer) {
      const { style, artist } = this.programmer()
      return { ...makeTrack(style, this.rng, prevRoot), artist }
    }
    const options = ALL_STYLES.filter((s) => !this.recentStyles.includes(s))
    const style = options[Math.floor(this.rng() * options.length)]
    this.recentStyles = [...this.recentStyles, style].slice(-3)
    return makeTrack(style, this.rng, prevRoot)
  }

  private tick() {
    const now = this.ctx.currentTime
    // en retard (onglet en arrière-plan, navigateur surchargé) : on avance sans jouer
    // les pas déjà passés, mais on traite quand même les débuts de mesure, sinon les
    // transitions et le « Suivant » ne se déclencheraient jamais
    if (this.nextTime < now - 0.2) {
      while (this.nextTime < now - 0.05) {
        if (this.step % 16 === 0) this.onBar(this.step, this.nextTime)
        for (const d of this.decks) d.advance(this.step)
        this.step++
        this.nextTime += this.sixteenth
      }
    }
    this.scheduleUntil(now + LOOKAHEAD)
    this.emitInfo()
  }

  /** Planifie toutes les notes jusqu'à l'instant `time` (secondes du contexte audio). */
  scheduleUntil(time: number) {
    while (this.nextTime < time) {
      if (this.step % 16 === 0) this.onBar(this.step, this.nextTime)
      for (const d of this.decks) d.schedule(this.step, this.nextTime, this.sixteenth)
      this.step++
      this.nextTime += this.sixteenth
    }
  }

  private emitInfo() {
    const lead = this.leadDeck()
    const info = lead.info(this.currentStep())
    if (!info) return
    const n: NowPlaying = {
      title: info.track.title,
      artist: info.track.artist,
      style: info.track.style,
      section: info.section,
      transition: this.transition?.type ?? null,
    }
    const key = JSON.stringify(n)
    if (key !== this.lastInfo) {
      this.lastInfo = key
      this.onInfo(n)
    }
  }

  /** Décisions prises en début de mesure : démarrer / terminer une transition. */
  private onBar(step: number, t: number) {
    const tr = this.transition
    if (tr && step >= tr.endStep) {
      const old = this.decks[tr.from]
      old.unload()
      old.fader.gain.cancelScheduledValues(t)
      old.fader.gain.setValueAtTime(0, t)
      old.reset(t)
      this.cur = tr.to
      this.transition = null
    }
    if (this.transition) return

    const deck = this.decks[this.cur]
    if (!deck.loaded) {
      // sécurité : rien ne joue → on relance un morceau
      deck.load(this.nextTrack(), makeArrangement(this.rng), step)
      deck.reset(t)
      deck.fader.gain.setValueAtTime(1, t)
      return
    }
    const bar = deck.barAt(step)
    const outroStart = deck.lengthBars - 16
    if (this.skipRequested) {
      this.skipRequested = false
      this.begin(this.rng() < 0.5 ? 'echo' : 'slam', step, t)
    } else if (bar === outroStart) {
      const r = this.rng()
      this.begin(r < 0.4 ? 'blend' : r < 0.7 ? 'filter' : r < 0.85 ? 'echo' : 'slam', step, t)
    }
  }

  private begin(type: Transition, step: number, t: number) {
    const from = this.cur
    const to = 1 - from
    const A = this.decks[from]
    const B = this.decks[to]
    const bar = this.sixteenth * 16
    const track = this.nextTrack()
    const arr = makeArrangement(this.rng)
    this.history.push({ time: t, kind: 'transition', title: track.title, style: track.style, transition: type })
    B.reset(t)
    B.fader.gain.cancelScheduledValues(t)
    B.fader.gain.setValueAtTime(0, t)
    A.fader.gain.cancelScheduledValues(t)
    A.fader.gain.setValueAtTime(1, t)

    if (type === 'blend') {
      // 16 mesures : B entre sans ses basses, échange des basses à mi-parcours, A s'efface
      B.load(track, arr, step)
      B.fader.gain.linearRampToValueAtTime(1, t + bar * 8)
      B.lowShelf.gain.setValueAtTime(-30, t)
      B.lowShelf.gain.setValueAtTime(0, t + bar * 8)
      A.lowShelf.gain.setValueAtTime(0, t)
      A.lowShelf.gain.setValueAtTime(-30, t + bar * 8)
      A.fader.gain.setValueAtTime(1, t + bar * 8)
      A.fader.gain.linearRampToValueAtTime(0, t + bar * 16)
      this.transition = { type, from, to, startStep: step, endStep: step + 16 * 16 }
    } else if (type === 'filter') {
      // A se vide par le passe-haut pendant que B s'ouvre par le passe-bas
      B.load(track, arr, step)
      B.lp.frequency.setValueAtTime(260, t)
      B.lp.frequency.exponentialRampToValueAtTime(20000, t + bar * 12)
      B.fader.gain.linearRampToValueAtTime(1, t + bar * 4)
      A.hp.frequency.setValueAtTime(20, t)
      A.hp.frequency.exponentialRampToValueAtTime(2400, t + bar * 14)
      A.fader.gain.setValueAtTime(1, t + bar * 12)
      A.fader.gain.linearRampToValueAtTime(0, t + bar * 16)
      this.transition = { type, from, to, startStep: step, endStep: step + 16 * 16 }
    } else if (type === 'echo') {
      // A part dans un écho qui s'étire, B arrive directement sur son groove
      A.delaySend.gain.setValueAtTime(0.95, t)
      this.delayFb.gain.setValueAtTime(0.62, t)
      this.delayFb.gain.setValueAtTime(0.42, t + bar * 3)
      A.fader.gain.setValueAtTime(1, t + this.sixteenth * 4)
      A.fader.gain.linearRampToValueAtTime(0, t + this.sixteenth * 6)
      B.load(track, arr, step + 16, barOf(arr, 'groove'))
      B.fader.gain.setValueAtTime(1, t + bar)
      this.transition = { type, from, to, startStep: step, endStep: step + 16 * 2 }
    } else {
      // une mesure de tension (montée + passe-haut) puis B tombe sur son drop
      I.riser(this.ctx, A.input, t, bar)
      A.hp.frequency.setValueAtTime(20, t)
      A.hp.frequency.exponentialRampToValueAtTime(1500, t + bar - 0.02)
      A.fader.gain.setValueAtTime(1, t + bar - 0.02)
      A.fader.gain.linearRampToValueAtTime(0, t + bar)
      B.load(track, arr, step + 16, barOf(arr, 'drop'))
      B.fader.gain.setValueAtTime(1, t + bar)
      this.transition = { type, from, to, startStep: step, endStep: step + 16 * 2 }
    }
  }
}

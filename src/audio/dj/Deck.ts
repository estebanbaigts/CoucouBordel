import * as I from './instruments'
import { chordMidi, degreeToMidi, noteAt, type Rng, type Track } from './tracks'
import { sectionAt, totalBars, type Section } from './arrangement'

/** Bus partagés fournis par le DJ set. */
export type Buses = { master: AudioNode; delay: AudioNode; verb: AudioNode; fx: AudioNode }

const hit = (p: string, s: number) => p[s] === 'x' || p[s] === 'X'

/**
 * Une platine : joue un morceau généré, pas à pas, dans sa propre chaîne
 *   instruments → EQ grave (échange de basses) → passe-haut → passe-bas → fader → master
 * avec deux envois (écho, réverb) pour les effets et les transitions.
 */
export class Deck {
  readonly input: GainNode
  readonly clapBus: GainNode
  readonly lowShelf: BiquadFilterNode
  readonly hp: BiquadFilterNode
  readonly lp: BiquadFilterNode
  readonly fader: GainNode
  readonly delaySend: GainNode
  readonly clapDelay: GainNode
  readonly verbSend: GainNode

  track: Track | null = null
  arrangement: Section[] = []
  /** pas global (doubles-croches depuis le début du set) où la mesure 0 du morceau tombe */
  private origin = 0
  /** rien n'est joué avant ce pas (morceau lancé directement sur son groove ou son drop) */
  private startStep = 0
  private stutterBar = -1
  private lastBassStep = -9

  constructor(
    private ctx: AudioContext,
    private buses: Buses,
    private rng: Rng,
  ) {
    this.input = ctx.createGain()
    this.clapBus = ctx.createGain()
    this.lowShelf = ctx.createBiquadFilter()
    this.lowShelf.type = 'lowshelf'
    this.lowShelf.frequency.value = 220
    this.hp = ctx.createBiquadFilter()
    this.hp.type = 'highpass'
    this.hp.frequency.value = 20
    this.lp = ctx.createBiquadFilter()
    this.lp.type = 'lowpass'
    this.lp.frequency.value = 20000
    this.lp.Q.value = 1.2
    this.fader = ctx.createGain()
    this.fader.gain.value = 0
    this.delaySend = ctx.createGain()
    this.delaySend.gain.value = 0
    this.clapDelay = ctx.createGain()
    this.clapDelay.gain.value = 0
    this.verbSend = ctx.createGain()
    this.verbSend.gain.value = 0.12

    this.clapBus.connect(this.input)
    this.clapBus.connect(this.clapDelay).connect(buses.delay)
    this.input.connect(this.lowShelf).connect(this.hp).connect(this.lp).connect(this.fader).connect(buses.master)
    this.fader.connect(this.delaySend).connect(buses.delay)
    this.fader.connect(this.verbSend).connect(buses.verb)
  }

  /** Charge un morceau qui démarre au pas global `step`, à partir de la mesure `fromBar`. */
  load(track: Track, arrangement: Section[], step: number, fromBar = 0) {
    this.track = track
    this.arrangement = arrangement
    this.origin = step - fromBar * 16
    this.startStep = step
    this.stutterBar = -1
  }

  get loaded() {
    return this.track !== null
  }

  /** Mesure du morceau à un pas global donné. */
  barAt(step: number) {
    return Math.floor((step - this.origin) / 16)
  }

  get lengthBars() {
    return totalBars(this.arrangement)
  }

  info(step: number) {
    if (!this.track) return null
    const s = sectionAt(this.arrangement, this.barAt(step))
    if (!s) return null
    const p = s.section.name === 'build' ? s.barIn / s.section.bars : 0
    return { track: this.track, section: s.section.name, energy: s.section.name === 'build' ? 0.55 + p * 0.45 : s.section.energy }
  }

  unload() {
    this.track = null
  }

  /** Remet la chaîne à plat (après une transition). */
  reset(t: number) {
    for (const [p, v] of [
      [this.lowShelf.gain, 0],
      [this.hp.frequency, 20],
      [this.lp.frequency, 20000],
      [this.delaySend.gain, 0],
      [this.clapDelay.gain, 0],
      [this.verbSend.gain, 0.12],
    ] as const) {
      p.cancelScheduledValues(t)
      p.setValueAtTime(v, t)
    }
  }

  /** Avance d'un pas sans rien jouer (rattrapage) : détecte seulement la fin du morceau. */
  advance(step: number) {
    if (this.track && step >= this.startStep && !sectionAt(this.arrangement, this.barAt(step))) this.track = null
  }

  /** Joue tout ce qui tombe sur le pas global `step` à l'instant `t`. */
  schedule(step: number, t: number, sixteenth: number) {
    const tr = this.track
    if (!tr) return
    if (step < this.startStep) return
    const local = step - this.origin
    const bar = Math.floor(local / 16)
    const s = local % 16
    const where = sectionAt(this.arrangement, bar)
    if (!where) {
      this.track = null
      return
    }
    const { section, barIn } = where
    const barDur = sixteenth * 16
    const ctx = this.ctx
    const out = this.input
    const has = (l: string) => section.layers.includes(l as never)
    const r = this.rng

    if (s === 0) this.onBar(section, barIn, bar, t, barDur, sixteenth)

    const lastBarOfBuild = section.name === 'build' && barIn === section.bars - 1
    // silence juste avant le drop : le dernier temps de la montée est vide
    if (lastBarOfBuild && s >= 12) return

    const tt = s % 2 === 1 ? t + tr.swing * sixteenth : t
    const vel = () => 0.85 + r() * 0.15
    const chordDeg = tr.chords[bar % tr.chords.length]

    // rafale (stutter) : le dernier temps d'une phrase est répété en doubles-croches
    if (bar === this.stutterBar && s >= 12) {
      I.clap(ctx, this.clapBus, t, 0.5 + (s - 12) * 0.15)
      I.hat(ctx, out, t, false, 0.8)
      if (s % 2 === 0) I.kick(ctx, out, t, tr.kick.tone, 0.7)
      return
    }

    // batterie
    if (has('kick') && hit(tr.kick.pattern, s)) I.kick(ctx, out, t, tr.kick.tone)
    if (section.name === 'build' && barIn < section.bars / 2 && s % 4 === 0) I.kick(ctx, out, t, tr.kick.tone, 0.8)
    if (has('hat') && hit(tr.hat, s)) I.hat(ctx, out, tt, false, vel())
    if (has('ohat') && hit(tr.ohat, s)) I.hat(ctx, out, tt, true, vel())
    if (has('clap') && hit(tr.clap, s)) I.clap(ctx, this.clapBus, tt, vel())
    if (has('shaker') && hit(tr.shaker, s)) I.shaker(ctx, out, tt, s % 4 === 2 ? 1 : 0.6)
    if (has('perc') && hit(tr.perc.pattern, s)) I.perc(ctx, out, tt, tr.perc.kind, vel(), tr.perc.pitches[s % tr.perc.pitches.length])

    // roulement de caisse claire de la montée : de plus en plus serré
    if (section.name === 'build') {
      const p = barIn / section.bars
      const every = p < 0.5 ? 4 : p < 0.75 ? 2 : 1
      if (s % every === 0) I.snare(ctx, out, t, 0.25 + p * 0.75)
    }

    // basse (suit la fondamentale de l'accord)
    if (has('bass')) {
      const d = noteAt(tr.bass.pattern, s)
      if (d !== null) {
        const midi = degreeToMidi(tr, d + chordDeg, 0)
        const acid = tr.bass.type === 'acid'
        const slide = acid && step - this.lastBassStep === 1 && r() < 0.3
        const cutoff = acid ? tr.bass.cutoff * (1.1 + Math.sin(bar * 0.35) * 0.8) : tr.bass.cutoff
        I.bass(ctx, out, tt, I.mtof(midi), sixteenth * tr.bass.gate, tr.bass.type, {
          cutoff,
          accent: acid && r() < 0.25,
          slideFrom: slide ? I.mtof(midi + (r() < 0.5 ? 12 : -12)) : undefined,
        })
        this.lastBassStep = step
      }
    }

    // accords plaqués
    if (has('stab') && hit(tr.stab.pattern, s)) I.stab(ctx, out, tt, chordMidi(tr, chordDeg, 2).map(I.mtof), sixteenth * 1.6, tr.stab.type)

    // nappe : un accord tenu par mesure
    if (has('pad') && s === 0)
      I.pad(
        ctx,
        out,
        t,
        chordMidi(tr, chordDeg, 2).map(I.mtof),
        barDur,
        section.name === 'build' ? 900 + (barIn / section.bars) * 3000 : 1300,
      )

    // mélodie (filtre qui s'ouvre pendant la montée)
    if (has('lead')) {
      const d = noteAt(tr.lead.pattern, s)
      if (d !== null && (section.name !== 'break' || bar % 2 === 0)) {
        const cutoff = section.name === 'build' ? 800 + (barIn / section.bars) * 4500 : section.name === 'break' ? 1500 : 3500
        I.lead(ctx, out, tt, I.mtof(degreeToMidi(tr, d, tr.lead.octave)), sixteenth * 1.8, tr.lead.type, cutoff)
      }
    }

    // « voix »
    if (has('vox')) {
      const v = tr.vox.pattern[s]
      if (v && v !== '.') I.vox(ctx, out, tt, I.mtof(degreeToMidi(tr, chordDeg + 4, 2)), sixteenth * 2.5, v as 'a' | 'o' | 'e')
    }
  }

  /** Automatisations et événements en début de mesure. */
  private onBar(section: Section, barIn: number, bar: number, t: number, barDur: number, sixteenth: number) {
    const ctx = this.ctx
    const r = this.rng
    const fx = this.buses.fx

    if (barIn === 0) {
      if (section.name === 'break') {
        // fin du drop : descente + bain de réverb + filtre qui se referme
        I.downlifter(ctx, fx, t, barDur * 2)
        this.verbSend.gain.cancelScheduledValues(t)
        this.verbSend.gain.setValueAtTime(0.5, t)
        this.verbSend.gain.linearRampToValueAtTime(0.18, t + barDur * 4)
        this.lp.frequency.cancelScheduledValues(t)
        this.lp.frequency.setValueAtTime(20000, t)
        this.lp.frequency.exponentialRampToValueAtTime(2600, t + barDur)
      }
      if (section.name === 'build') {
        I.riser(ctx, fx, t, barDur * section.bars)
        this.lp.frequency.cancelScheduledValues(t)
        this.lp.frequency.setValueAtTime(2600, t)
        this.lp.frequency.exponentialRampToValueAtTime(20000, t + barDur * section.bars)
        this.hp.frequency.cancelScheduledValues(t)
        this.hp.frequency.setValueAtTime(20, t)
        this.hp.frequency.exponentialRampToValueAtTime(380, t + barDur * section.bars - sixteenth * 4)
      }
      if (section.name === 'drop') {
        this.hp.frequency.cancelScheduledValues(t)
        this.hp.frequency.setValueAtTime(20, t)
        this.lp.frequency.cancelScheduledValues(t)
        this.lp.frequency.setValueAtTime(20000, t)
        this.verbSend.gain.cancelScheduledValues(t)
        this.verbSend.gain.setValueAtTime(0.12, t)
        I.impact(ctx, fx, t)
        if (r() < 0.22) I.airhorn(ctx, fx, t + barDur * 0.5, sixteenth * 4)
      }
    }

    // effets ponctuels, décidés à chaque début de phrase de 4 mesures
    if ((section.name === 'drop' || section.name === 'groove') && barIn % 4 === 0 && barIn + 4 <= section.bars) {
      const roll = r()
      const phraseEnd = t + barDur * 3
      if (roll < 0.2) {
        // écho sur le dernier clap de la phrase
        const at = phraseEnd + sixteenth * 12
        this.clapDelay.gain.setValueAtTime(0, at - 0.01)
        this.clapDelay.gain.setValueAtTime(0.9, at)
        this.clapDelay.gain.setValueAtTime(0, at + sixteenth * 4)
      } else if (roll < 0.34) {
        this.stutterBar = bar + 3
      } else if (roll < 0.46) {
        // creux de filtre sur 4 mesures
        this.lp.frequency.cancelScheduledValues(t)
        this.lp.frequency.setValueAtTime(20000, t)
        this.lp.frequency.exponentialRampToValueAtTime(650, t + barDur * 2)
        this.lp.frequency.exponentialRampToValueAtTime(20000, t + barDur * 4 - 0.02)
      } else if (roll < 0.56) {
        // envoi d'écho sur tout le deck pendant un temps
        const at = phraseEnd + sixteenth * 8
        this.delaySend.gain.setValueAtTime(0, at - 0.01)
        this.delaySend.gain.linearRampToValueAtTime(0.6, at + 0.02)
        this.delaySend.gain.setValueAtTime(0.6, at + sixteenth * 4)
        this.delaySend.gain.linearRampToValueAtTime(0, at + sixteenth * 8)
      }
    }
  }
}

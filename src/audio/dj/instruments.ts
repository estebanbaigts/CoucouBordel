/**
 * Instruments synthétisés (Web Audio, aucun sample).
 * Chaque fonction joue UNE note / UN coup à l'instant `t` vers `out`.
 */

export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

let noiseBuf: AudioBuffer | null = null
function noise(ctx: BaseAudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return noiseBuf
}

function env(ctx: BaseAudioContext, out: AudioNode, t: number, peak: number, attack: number, decay: number) {
  const g = ctx.createGain()
  // un GainNode vaut 1 jusqu'à son premier événement : on le coupe dès maintenant
  g.gain.value = 0
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  g.connect(out)
  return g
}

function noiseHit(
  ctx: BaseAudioContext,
  out: AudioNode,
  t: number,
  o: { type: BiquadFilterType; freq: number; q?: number; peak: number; attack?: number; decay: number },
) {
  const src = ctx.createBufferSource()
  src.buffer = noise(ctx)
  const f = ctx.createBiquadFilter()
  f.type = o.type
  f.frequency.value = o.freq
  f.Q.value = o.q ?? 0.7
  src.connect(f).connect(env(ctx, out, t, o.peak, o.attack ?? 0.001, o.decay))
  src.start(t, Math.random() * 1.5)
  src.stop(t + (o.attack ?? 0.001) + o.decay + 0.05)
}

function osc(ctx: BaseAudioContext, type: OscillatorType, freq: number, t: number, dur: number, out: AudioNode, detune = 0) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.detune.value = detune
  o.connect(out)
  o.start(t)
  o.stop(t + dur + 0.05)
  return o
}

/* ───────────── BATTERIE ───────────── */

export type KickTone = 'house' | 'punchy' | 'rumble' | 'soft'

export function kick(ctx: BaseAudioContext, out: AudioNode, t: number, tone: KickTone = 'house', vel = 1) {
  const p = { house: [150, 48, 0.32], punchy: [190, 52, 0.22], rumble: [130, 40, 0.5], soft: [110, 50, 0.25] }[tone]
  const o = ctx.createOscillator()
  o.frequency.setValueAtTime(p[0], t)
  o.frequency.exponentialRampToValueAtTime(p[1], t + 0.09)
  const g = env(ctx, out, t, 0.95 * vel, 0.002, p[2])
  if (tone === 'rumble') {
    // queue grondante : saturation + passe-bas
    const ws = ctx.createWaveShaper()
    const curve = new Float32Array(256)
    for (let i = 0; i < 256; i++) curve[i] = Math.tanh(((i / 255) * 2 - 1) * 4)
    ws.curve = curve
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 160
    const tail = env(ctx, out, t + 0.05, 0.07 * vel, 0.02, 0.45)
    o.connect(ws).connect(lp).connect(tail)
  }
  o.connect(g)
  o.start(t)
  o.stop(t + p[2] + 0.6)
  noiseHit(ctx, out, t, { type: 'highpass', freq: 3000, peak: 0.25 * vel, decay: 0.012 })
}

export function clap(ctx: BaseAudioContext, out: AudioNode, t: number, vel = 1) {
  for (let i = 0; i < 3; i++) noiseHit(ctx, out, t + i * 0.011, { type: 'bandpass', freq: 1300, q: 1.4, peak: 0.45 * vel, decay: 0.03 })
  noiseHit(ctx, out, t + 0.033, { type: 'bandpass', freq: 1200, q: 1, peak: 0.4 * vel, decay: 0.18 })
}

export function snare(ctx: BaseAudioContext, out: AudioNode, t: number, vel = 1) {
  noiseHit(ctx, out, t, { type: 'bandpass', freq: 2200, q: 0.8, peak: 0.5 * vel, decay: 0.12 })
  osc(ctx, 'triangle', 190, t, 0.08, env(ctx, out, t, 0.35 * vel, 0.001, 0.07))
}

export function hat(ctx: BaseAudioContext, out: AudioNode, t: number, open = false, vel = 1) {
  noiseHit(ctx, out, t, { type: 'highpass', freq: open ? 7000 : 8500, peak: (open ? 0.22 : 0.18) * vel, decay: open ? 0.22 : 0.035 })
}

export function shaker(ctx: BaseAudioContext, out: AudioNode, t: number, vel = 1) {
  noiseHit(ctx, out, t, { type: 'bandpass', freq: 6500, q: 1.2, peak: 0.12 * vel, attack: 0.012, decay: 0.05 })
}

export type PercKind = 'conga' | 'rim' | 'cowbell' | 'tom' | 'clave'

export function perc(ctx: BaseAudioContext, out: AudioNode, t: number, kind: PercKind, vel = 1, pitch = 0) {
  if (kind === 'rim' || kind === 'clave') {
    const f = kind === 'rim' ? 1700 : 2500
    osc(ctx, 'square', f, t, 0.03, env(ctx, out, t, 0.12 * vel, 0.001, kind === 'rim' ? 0.02 : 0.04))
    return
  }
  if (kind === 'cowbell') {
    const g = env(ctx, out, t, 0.09 * vel, 0.001, 0.18)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 800
    bp.connect(g)
    osc(ctx, 'square', 540, t, 0.2, bp)
    osc(ctx, 'square', 800, t, 0.2, bp)
    return
  }
  const base = (kind === 'conga' ? 330 : 140) * Math.pow(2, pitch / 12)
  const o = osc(ctx, 'sine', base, t, 0.3, env(ctx, out, t, 0.35 * vel, 0.001, kind === 'conga' ? 0.16 : 0.28))
  o.frequency.exponentialRampToValueAtTime(base * 0.75, t + 0.15)
}

/* ───────────── BASSES ───────────── */

export type BassType = 'sub' | 'pluck' | 'acid' | 'octave' | 'reese' | 'organ'

/** Compensation de volume par type (mesurée), pour que tous les morceaux sonnent aussi fort. */
const BASS_LEVEL: Record<BassType, number> = { sub: 1, pluck: 1.45, acid: 1.9, octave: 0.72, reese: 1.05, organ: 1.85 }

/** Gain intermédiaire appliquant un niveau de compensation. */
function level(ctx: BaseAudioContext, out: AudioNode, k: number) {
  const g = ctx.createGain()
  g.gain.value = k
  g.connect(out)
  return g
}

export function bass(
  ctx: BaseAudioContext,
  dest: AudioNode,
  t: number,
  freq: number,
  dur: number,
  type: BassType,
  o: { cutoff?: number; accent?: boolean; slideFrom?: number } = {},
) {
  const out = level(ctx, dest, BASS_LEVEL[type])
  const v = o.accent ? 1.25 : 1
  if (type === 'sub') {
    osc(ctx, 'sine', freq, t, dur, env(ctx, out, t, 0.55 * v, 0.005, dur + 0.05))
    return
  }
  if (type === 'organ') {
    const g = env(ctx, out, t, 0.32 * v, 0.004, dur)
    osc(ctx, 'sine', freq, t, dur, g)
    osc(ctx, 'sine', freq * 2, t, dur, env(ctx, g, t, 0.3, 0.004, dur * 0.6))
    return
  }
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  const g = env(ctx, out, t, (type === 'reese' ? 0.3 : 0.36) * v, 0.004, dur + (type === 'acid' ? 0.04 : 0.08))
  lp.connect(g)
  const cut = o.cutoff ?? 900
  if (type === 'acid') {
    // TB-303 : dent de scie, filtre résonant, enveloppe de filtre et glissés
    lp.Q.value = 14
    lp.frequency.setValueAtTime(cut * (o.accent ? 3.2 : 2), t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur + 0.05)
    const s = osc(ctx, 'sawtooth', o.slideFrom ?? freq, t, dur, lp)
    if (o.slideFrom) s.frequency.exponentialRampToValueAtTime(freq, t + 0.06)
    return
  }
  lp.Q.value = type === 'pluck' ? 4 : 1
  lp.frequency.setValueAtTime(cut * 2.2, t)
  lp.frequency.exponentialRampToValueAtTime(Math.max(100, cut * 0.4), t + Math.min(dur, 0.25))
  if (type === 'reese') {
    lp.frequency.setValueAtTime(cut, t)
    osc(ctx, 'sawtooth', freq, t, dur, lp, -12)
    osc(ctx, 'sawtooth', freq, t, dur, lp, 12)
  } else if (type === 'octave') {
    osc(ctx, 'sawtooth', freq, t, dur, lp)
    osc(ctx, 'square', freq, t, dur, lp, 5)
  } else osc(ctx, 'sawtooth', freq, t, dur, lp)
  osc(ctx, 'sine', freq / 2, t, dur, env(ctx, out, t, 0.25 * v, 0.005, dur))
}

/* ───────────── HARMONIE / MÉLODIE ───────────── */

export type StabType = 'organ' | 'piano' | 'saw' | 'pluck' | 'brass'

export function stab(ctx: BaseAudioContext, out: AudioNode, t: number, freqs: number[], dur: number, type: StabType, cutoff = 2400) {
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(cutoff * 1.6, t)
  lp.frequency.exponentialRampToValueAtTime(cutoff * 0.5, t + dur)
  const decay = type === 'piano' ? dur * 1.8 : type === 'pluck' ? 0.18 : dur
  const g = env(ctx, out, t, 0.16 / Math.sqrt(freqs.length), 0.004, decay)
  lp.connect(g)
  for (const f of freqs) {
    if (type === 'organ') {
      osc(ctx, 'square', f, t, decay, lp)
      osc(ctx, 'sine', f * 2, t, decay, lp)
    } else if (type === 'piano') {
      osc(ctx, 'triangle', f, t, decay, lp)
      osc(ctx, 'sine', f * 2, t, decay * 0.5, lp)
    } else if (type === 'brass') {
      osc(ctx, 'sawtooth', f, t, decay, lp, -6)
      osc(ctx, 'sawtooth', f, t, decay, lp, 6)
    } else {
      osc(ctx, 'sawtooth', f, t, decay, lp, -8)
      osc(ctx, 'sawtooth', f, t, decay, lp, 8)
    }
  }
}

export function pad(ctx: BaseAudioContext, out: AudioNode, t: number, freqs: number[], dur: number, bright = 1400) {
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = bright
  const g = ctx.createGain()
  const peak = 0.09 / Math.sqrt(freqs.length)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(peak, t + dur * 0.35)
  g.gain.setValueAtTime(peak, t + dur * 0.8)
  g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.1)
  lp.connect(g).connect(out)
  for (const f of freqs) for (const d of [-14, 0, 14]) osc(ctx, 'sawtooth', f, t, dur * 1.15, lp, d)
}

export type LeadType = 'pluck' | 'square' | 'supersaw' | 'bell'

const LEAD_LEVEL: Record<LeadType, number> = { pluck: 1.9, square: 1.1, supersaw: 0.75, bell: 0.9 }

export function lead(ctx: BaseAudioContext, dest: AudioNode, t: number, freq: number, dur: number, type: LeadType, cutoff = 3000) {
  const out = level(ctx, dest, LEAD_LEVEL[type])
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 2
  lp.frequency.setValueAtTime(cutoff, t)
  lp.frequency.exponentialRampToValueAtTime(Math.max(300, cutoff * 0.25), t + dur + 0.1)
  const g = env(ctx, out, t, type === 'supersaw' ? 0.07 : 0.1, 0.003, type === 'bell' ? 0.6 : dur + 0.06)
  lp.connect(g)
  if (type === 'supersaw') for (const d of [-18, -7, 0, 7, 18]) osc(ctx, 'sawtooth', freq, t, dur, lp, d)
  else if (type === 'bell') {
    osc(ctx, 'sine', freq, t, 0.6, lp)
    osc(ctx, 'sine', freq * 3.01, t, 0.25, env(ctx, lp, t, 0.4, 0.001, 0.2))
  } else osc(ctx, type === 'square' ? 'square' : 'sawtooth', freq, t, dur, lp)
}

/** « Voix » synthétique : dent de scie filtrée par deux formants (ah / oh / eh). */
export function vox(ctx: BaseAudioContext, out: AudioNode, t: number, freq: number, dur: number, vowel: 'a' | 'o' | 'e') {
  const F = { a: [800, 1150], o: [450, 800], e: [400, 2000] }[vowel]
  const g = env(ctx, out, t, 0.22, 0.015, dur)
  for (const f of F) {
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = f
    bp.Q.value = 9
    bp.connect(g)
    const o = osc(ctx, 'sawtooth', freq, t, dur, bp)
    o.frequency.setValueAtTime(freq * 0.97, t)
    o.frequency.linearRampToValueAtTime(freq, t + 0.05)
  }
}

/* ───────────── FX ───────────── */

/** Montée de bruit filtré (+ dent de scie qui monte) sur `dur` secondes. */
export function riser(ctx: BaseAudioContext, out: AudioNode, t: number, dur: number) {
  const src = ctx.createBufferSource()
  src.buffer = noise(ctx)
  src.loop = true
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 2
  bp.frequency.setValueAtTime(300, t)
  bp.frequency.exponentialRampToValueAtTime(9000, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.22, t + dur)
  g.gain.linearRampToValueAtTime(0, t + dur + 0.02)
  src.connect(bp).connect(g).connect(out)
  src.start(t)
  src.stop(t + dur + 0.05)
  const s = osc(ctx, 'sawtooth', 110, t, dur, g)
  s.frequency.exponentialRampToValueAtTime(880, t + dur)
}

/** Descente de bruit après un drop. */
export function downlifter(ctx: BaseAudioContext, out: AudioNode, t: number, dur: number) {
  const src = ctx.createBufferSource()
  src.buffer = noise(ctx)
  src.loop = true
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.setValueAtTime(7000, t)
  bp.frequency.exponentialRampToValueAtTime(200, t + dur)
  src.connect(bp).connect(env(ctx, out, t, 0.18, 0.01, dur))
  src.start(t)
  src.stop(t + dur + 0.05)
}

/** Impact de drop : crash + boom sub qui descend. */
export function impact(ctx: BaseAudioContext, out: AudioNode, t: number) {
  noiseHit(ctx, out, t, { type: 'highpass', freq: 4500, peak: 0.3, decay: 1.6 })
  const o = osc(ctx, 'sine', 90, t, 1.2, env(ctx, out, t, 0.7, 0.003, 1.1))
  o.frequency.exponentialRampToValueAtTime(28, t + 1.1)
}

/** Corne de fête (« da-da-da-daaa »), très cliché, utilisée avec parcimonie. */
export function airhorn(ctx: BaseAudioContext, out: AudioNode, t: number, beat: number) {
  const hits = [0, 0.25, 0.5, 1].map((b) => t + b * beat)
  hits.forEach((h, i) => {
    const dur = i === 3 ? beat * 1.4 : beat * 0.18
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 2600
    lp.connect(env(ctx, out, h, 0.12, 0.01, dur))
    for (const f of [466, 587, 698]) {
      const o = osc(ctx, 'sawtooth', f * 0.94, h, dur, lp)
      o.frequency.linearRampToValueAtTime(f, h + 0.04)
    }
  })
}

/** Réponse impulsionnelle de réverb générée (bruit décroissant). */
export function makeImpulse(ctx: BaseAudioContext, seconds = 2.8) {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
  }
  return buf
}

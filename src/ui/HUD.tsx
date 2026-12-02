import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { enter } from './anim'
import { useStore, roomOf, type CamMode, type TimeOfDay } from '../state/store'
import type { StageId } from '../config/stages'
import { currentArtist } from './StagesPanel'
import { SITE } from '../config/site'
import { Logo } from './Logo'
import { audio } from '../audio/AudioManager'
import type { SectionName } from '../audio/dj/arrangement'

const CAMS: { id: CamMode; label: string }[] = [
  { id: 'overview', label: 'Global' },
  { id: 'close', label: 'Proche' },
  { id: 'top', label: 'Dessus' },
  { id: 'rooftop', label: 'Rooftop' },
  { id: 'main', label: 'Main Room' },
  { id: 'contre', label: 'Contre-soirée' },
  { id: 'free', label: 'Libre' },
]
const SECTION_LABEL: Record<SectionName, string> = {
  intro: 'intro',
  groove: 'groove',
  break: 'break',
  build: 'ça monte…',
  drop: 'DROP',
  outro: 'outro',
}
const STAGE_LABEL: Record<StageId, string> = { rooftop: 'Rooftop', main: 'Main Room', contre: 'Contre-soirée', flamant: 'Le Flamant' }
const TRANSITION_LABEL = { blend: 'fondu', filter: 'filtre', echo: 'écho', slam: 'cut' } as const

const TODS: { id: TimeOfDay; label: string }[] = [
  { id: 'day', label: 'Jour' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'night', label: 'Nuit' },
]

/** Interface d'exploration : discrète, posée sur les bords, jamais devant le bateau. */
export function HUD() {
  const root = useRef<HTMLDivElement>(null!)
  const { panel, camMode, tod, djActive, soundOn, hovered, nowPlaying } = useStore()
  const room = roomOf(camMode)
  // rafraîchit le nom de l'artiste du bandeau quand il change
  useStore((s) => s.rooftopDJ + s.stageAct.main)
  const st = useStore.getState
  const [hint, setHint] = useState(true)

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (useStore.getState().reducedMotion) return
      enter('.hud-top > *', { y: -40, opacity: 0 }, { stagger: 0.08, duration: 0.7, ease: 'back.out(2)' })
      enter('.hud-bottom > *', { y: 40, opacity: 0 }, { stagger: 0.08, duration: 0.7, ease: 'back.out(2)', delay: 0.2 })
    }, root)
    const t = setTimeout(() => setHint(false), 7000)
    return () => {
      ctx.revert()
      clearTimeout(t)
    }
  }, [])

  const go = (p: 'explore' | 'crew' | 'events' | 'stages') => {
    if (p === 'explore') {
      st().setPanel(null)
      st().select(null)
    } else {
      if (p !== 'crew' && st().selected) st().select(null)
      st().setPanel(panel === p ? null : p)
    }
  }
  const objectHint: Record<string, string> = {
    booth: 'Lancer / couper la cabine DJ',
    santa: 'Le Père Noël : clique pour un looping',
    snowman: 'Le bonhomme de neige',
    disco: 'Boule à facettes : jour ↔ nuit',
    funnel: 'Corne de brume',
    tree: 'Secouer le sapin',
    flamingo: 'Le flamant remorqué',
    'gifts-roof': 'Ouvrir les cadeaux',
    'gifts-stern': 'Ouvrir les cadeaux',
  }
  const hoverLabel = hovered && !/^(crew|guest):/.test(hovered) ? (objectHint[hovered] ?? '✦') : null

  return (
    <div className="hud" ref={root}>
      <div className="hud-top">
        <button className="hud-logo" onClick={() => go('explore')} aria-label="Retour à l'exploration">
          <Logo size="sm" />
        </button>
        <nav className="hud-nav" aria-label="Navigation">
          <button className={!panel ? 'on' : ''} onClick={() => go('explore')}>
            Explore
          </button>
          <button className={panel === 'stages' ? 'on' : ''} onClick={() => go('stages')}>
            Stages
          </button>
          <button className={panel === 'crew' ? 'on' : ''} onClick={() => go('crew')}>
            The Crew
          </button>
          <button className={panel === 'events' ? 'on' : ''} onClick={() => go('events')}>
            Events
          </button>
          {SITE.instagram ? (
            <a href={SITE.instagram} target="_blank" rel="noreferrer">
              <span className="label-long">Instagram ↗</span>
              <span className="label-short">Insta ↗</span>
            </a>
          ) : (
            <button className="disabled" title="Lien Instagram à configurer dans src/config/site.ts" aria-disabled>
              <span className="label-long">Instagram</span>
              <span className="label-short">Insta</span>
            </button>
          )}
        </nav>
      </div>

      {hint && <div className="hud-hint">Glisse pour tourner · molette / pincer pour zoomer · clique sur les persos et les objets</div>}
      {hoverLabel && <div className="hud-object">{hoverLabel}</div>}

      {room && (
        <div className="room-banner" aria-live="polite">
          <span className="room-name">{STAGE_LABEL[room]}</span>
          <span className="room-artist">{currentArtist(room)}</span>
          <button onClick={() => st().setCamMode('overview')}>Sortir ↩</button>
        </div>
      )}

      {nowPlaying && (
        <div className={`now-playing ${nowPlaying.section === 'drop' ? 'is-drop' : ''}`} aria-live="polite">
          <span className="np-eq" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <span className="np-text">
            <span className="np-where">
              {STAGE_LABEL[nowPlaying.stage]}
              {nowPlaying.artist && ` · ${nowPlaying.artist}`}
            </span>
            <span className="np-title">{nowPlaying.title}</span>
          </span>
          <span className="np-meta">
            {nowPlaying.source === 'soundcloud'
              ? 'SoundCloud'
              : `${nowPlaying.style} · ${nowPlaying.transition ? `transition ${TRANSITION_LABEL[nowPlaying.transition]}` : SECTION_LABEL[nowPlaying.section]}`}
          </span>
          <button className="np-skip" onClick={() => audio.skip()} disabled={!!nowPlaying.transition} title="Morceau suivant (N)">
            Suivant ⏭
          </button>
        </div>
      )}

      <div className="hud-bottom">
        <div className="chip-group" role="group" aria-label="Caméra">
          <span className="chip-title">Caméra</span>
          {CAMS.map((c) => (
            <button
              key={c.id}
              className={camMode === c.id ? 'on' : ''}
              onClick={() => (st().selected && st().select(null), st().setCamMode(c.id))}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="chip-group right" role="group" aria-label="Ambiance">
          {TODS.map((t) => (
            <button key={t.id} className={tod === t.id ? 'on' : ''} onClick={() => st().setTod(t.id)}>
              {t.label}
            </button>
          ))}
          <button className={`dj ${djActive ? 'on' : ''}`} onClick={() => st().toggleDJ()}>
            {djActive ? '■ Stop DJ' : '▶ Lancer le DJ'}
          </button>
          <button className={soundOn ? 'on' : ''} onClick={() => st().toggleSound()} aria-pressed={soundOn}>
            {soundOn ? 'Son ON' : 'Son OFF'}
          </button>
          <button
            className="end"
            onClick={() => (st().setPanel(null), st().setPhase('final'), st().setCamMode('final'), st().setTod('night'))}
          >
            Fin ★
          </button>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { useStore, roomOf } from '../state/store'
import { stageById, type StageId } from '../config/stages'
import { CREW } from '../config/crew'
import { audio } from './AudioManager'
import type { StageSource } from './StagePlayers'
import type { Style } from './dj/tracks'

/** Sans son (ou ailleurs que dans la Main Room), les artistes se relaient quand même. */
const ROTATE_EVERY_MS = 150_000

/** Artiste qui mixe au rooftop : membre du crew ou invité. */
function rooftopArtist(): { name: string; style: Style; soundcloud: string } {
  const id = useStore.getState().rooftopDJ
  const crew = CREW.find((c) => c.id === id)
  if (crew) return { name: crew.name, style: crew.rooftopStyle, soundcloud: crew.soundcloud }
  const act = stageById('rooftop').acts.find((a) => a.id === id) ?? stageById('rooftop').acts[0]
  return { name: act.name, style: act.style, soundcloud: act.soundcloud }
}

/** Morceaux joués par l'artiste en cours de la Main Room, et dernier changement décidé par l'audio. */
const mainRotation = { count: 0, programmed: -1 }

/** Source à jouer pour une scène, et sa clé (une clé différente = on change de lecteur). */
function sourceFor(stage: StageId): { source: StageSource; key: string } {
  const st = useStore.getState()
  if (stage === 'rooftop') {
    const a = rooftopArtist()
    if (a.soundcloud) return { source: { kind: 'soundcloud', url: a.soundcloud, artist: a.name }, key: `rooftop:sc:${a.soundcloud}` }
    return {
      source: { kind: 'generated', programmer: () => ({ style: rooftopArtist().style, artist: rooftopArtist().name }) },
      key: 'rooftop:gen',
    }
  }
  const s = stageById(stage)
  const act = s.acts[st.stageAct[stage] % s.acts.length]
  if (act.soundcloud) return { source: { kind: 'soundcloud', url: act.soundcloud, artist: act.name }, key: `${stage}:sc:${act.id}` }
  const programmer = () => {
    const now = useStore.getState()
    let i = now.stageAct[stage] % s.acts.length
    if (stage === 'main') {
      // après `tracksPerAct` morceaux, l'artiste suivant monte sur scène pendant la transition
      if (mainRotation.count >= s.tracksPerAct) {
        i = (i + 1) % s.acts.length
        mainRotation.programmed = i
        mainRotation.count = 0
        now.setStageAct('main', i)
      }
      mainRotation.count++
    }
    return { style: s.acts[i].style, artist: s.acts[i].name }
  }
  return { source: { kind: 'generated', programmer }, key: `${stage}:gen` }
}

/**
 * Chef d'orchestre des scènes : choisit ce qu'on entend selon la salle où l'on est,
 * fait tourner les artistes et enchaîne quand le DJ du rooftop change.
 */
export function StageDirector() {
  const soundOn = useStore((s) => s.soundOn)
  const djActive = useStore((s) => s.djActive)
  const focus: StageId = useStore((s) => roomOf(s.camMode) ?? 'rooftop')
  const rooftopDJ = useStore((s) => s.rooftopDJ)
  const mainAct = useStore((s) => s.stageAct.main)
  const sourceKey = useStore(() => sourceFor(focus).key)

  useEffect(() => audio.onNowPlaying(useStore.getState().setNowPlaying), [])

  // la scène écoutée (le son ne joue que si l'utilisateur l'a activé ET lancé la fête)
  useEffect(() => {
    if (!soundOn || !djActive) {
      audio.stop()
      return
    }
    if (focus === 'main') mainRotation.count = 0
    const { source, key } = sourceFor(focus)
    audio.playStage(focus, source, key)
  }, [soundOn, djActive, focus, sourceKey])

  // nouveau DJ au rooftop : le set enchaîne tout de suite sur son style
  // (uniquement sur un vrai changement de DJ, pas quand on entre dans la salle)
  const prevDJ = useRef(rooftopDJ)
  useEffect(() => {
    if (prevDJ.current === rooftopDJ) return
    prevDJ.current = rooftopDJ
    if (useStore.getState().camMode === 'rooftop' || roomOf(useStore.getState().camMode) === null) audio.skip()
  }, [rooftopDJ])

  // artiste de la Main Room choisi à la main (ou par le minuteur) : on enchaîne aussi
  const prevAct = useRef(mainAct)
  useEffect(() => {
    if (prevAct.current === mainAct) return
    prevAct.current = mainAct
    if (mainAct === mainRotation.programmed) {
      mainRotation.programmed = -1
      return
    }
    mainRotation.count = 0
    if (useStore.getState().camMode === 'main') audio.skip()
  }, [mainAct])

  // rotation des artistes de la Main Room quand on ne l'écoute pas
  useEffect(() => {
    if (!djActive || (soundOn && focus === 'main')) return
    const id = window.setInterval(() => {
      const st = useStore.getState()
      st.setStageAct('main', (st.stageAct.main + 1) % stageById('main').acts.length)
    }, ROTATE_EVERY_MS)
    return () => clearInterval(id)
  }, [djActive, soundOn, focus])

  return null
}

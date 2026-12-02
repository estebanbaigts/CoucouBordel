import { useEffect } from 'react'
import { useStore } from '../state/store'
import { CREW } from '../config/crew'
import { audio } from '../audio/AudioManager'

/**
 * Gestion centralisée des interactions :
 * curseur au survol, raccourcis clavier, effets sonores (si son activé),
 * et liaison cabine DJ ↔ audio.
 */
export function InteractionManager() {
  const hovered = useStore((s) => s.hovered)
  const djActive = useStore((s) => s.djActive)
  const soundOn = useStore((s) => s.soundOn)

  useEffect(() => audio.onNowPlaying(useStore.getState().setNowPlaying), [])

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : ''
  }, [hovered])

  // audio : ne joue que si l'utilisateur a activé le son ET lancé la cabine
  useEffect(() => {
    if (soundOn && djActive) audio.play()
    else audio.stop()
  }, [soundOn, djActive])

  // effets sonores liés aux objets
  useEffect(
    () =>
      useStore.subscribe((s, prev) => {
        if (!s.soundOn) return
        for (const k in s.pokes) {
          if (s.pokes[k] === prev.pokes[k]) continue
          if (k === 'funnel') audio.horn()
          else if (k === 'santa') audio.hohoho()
          else audio.blip(400 + Math.random() * 500)
        }
      }),
    [],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState()
      if (st.phase !== 'explore') return
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === 'Escape') {
        if (st.selected) st.select(null)
        else st.setPanel(null)
      }
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= CREW.length) {
        st.setPanel('crew')
        st.select(CREW[n - 1].id)
      }
      if (e.key.toLowerCase() === 'n') audio.skip()
      if (e.key === ' ') {
        e.preventDefault()
        st.toggleDJ()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}

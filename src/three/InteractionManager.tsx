import { useEffect } from 'react'
import { useStore } from '../state/store'
import { CREW } from '../config/crew'
import { audio } from '../audio/AudioManager'

/**
 * Gestion centralisée des interactions :
 * curseur au survol, raccourcis clavier et effets sonores (si le son est activé).
 * La musique des scènes est pilotée par StageDirector.
 */
export function InteractionManager() {
  const hovered = useStore((s) => s.hovered)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : ''
  }, [hovered])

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

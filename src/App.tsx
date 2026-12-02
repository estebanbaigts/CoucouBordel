import { lazy, Suspense, useMemo } from 'react'
import { useStore } from './state/store'
import { hasWebGL } from './utils/webgl'
import { Intro } from './ui/Intro'
import { HUD } from './ui/HUD'
import { CrewPanel } from './ui/CrewPanel'
import { EventSection } from './ui/EventSection'
import { StagesPanel } from './ui/StagesPanel'
import { Final } from './ui/Final'
import { Fallback } from './ui/Fallback'
import { InteractionManager } from './three/InteractionManager'
import { StageDirector } from './audio/StageDirector'

// la scène 3D est chargée à part (three + r3f) : l'écran d'intro s'affiche tout de suite
const BoatScene = lazy(() => import('./three/BoatScene').then((m) => ({ default: m.BoatScene })))

export function App() {
  const webgl = useMemo(hasWebGL, [])
  const phase = useStore((s) => s.phase)
  const panel = useStore((s) => s.panel)
  if (!webgl) return <Fallback />
  return (
    <>
      <Suspense fallback={null}>
        <BoatScene />
      </Suspense>
      <div className="grain" aria-hidden />
      <InteractionManager />
      <StageDirector />
      {phase === 'explore' && <HUD />}
      {phase === 'explore' && panel === 'crew' && <CrewPanel />}
      {phase === 'explore' && panel === 'events' && <EventSection />}
      {phase === 'explore' && panel === 'stages' && <StagesPanel />}
      {phase === 'final' && <Final />}
      {(phase === 'loading' || phase === 'intro') && <Intro />}
    </>
  )
}

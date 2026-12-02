import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './App'
import './styles.css'
import gsap from 'gsap'

// Quand la 3D fait chuter le framerate, GSAP ralentit par défaut le temps de toutes
// ses animations (« lag smoothing ») : l'interface semblait alors figée à mi-chemin.
// On le désactive pour que chaque animation finisse toujours à l'heure.
gsap.ticker.lagSmoothing(0)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

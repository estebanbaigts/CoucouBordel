import { CREW } from '../config/crew'
import { EVENTS } from '../config/events'
import { SITE } from '../config/site'
import { Logo } from './Logo'

/** Version sans WebGL : même univers, en 2D. */
export function Fallback() {
  return (
    <main className="fallback">
      <Logo size="xl" />
      <p className="fb-note">Ton navigateur ne peut pas afficher le bateau en 3D — voici l'essentiel à bord.</p>
      <h2>The Crew</h2>
      <ul className="fb-crew">
        {CREW.map((c) => (
          <li key={c.id} style={{ ['--c' as any]: c.look.main }}>
            {c.name}
          </li>
        ))}
      </ul>
      <h2>Events</h2>
      {EVENTS.map((e) => (
        <article key={e.id} className="fb-event">
          {e.poster && <img src={e.poster} alt={e.name} />}
          <div>
            <h3>
              {e.name} {e.edition}
            </h3>
            <p>
              {e.date} — {e.venue}, {e.city} {e.hours && `· ${e.hours}`}
            </p>
            <p>{e.lineup.join(' · ')}</p>
          </div>
        </article>
      ))}
      <p className="final-sig">{SITE.signature}</p>
    </main>
  )
}

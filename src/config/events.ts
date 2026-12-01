/**
 * Événements COUCOU BORDEL — données configurables.
 * N'ajoutez que des événements confirmés par le collectif.
 * La seule entrée ci-dessous provient de l'affiche fournie.
 */
import winterPoster from '../assets/posters/winter-edition.webp'

export type CBEvent = {
  id: string
  name: string
  edition?: string
  presentedBy?: string
  /** Date lisible telle qu'annoncée (ex. "Samedi 5 décembre"). */
  date: string
  hours?: string
  venue: string
  city: string
  lineup: string[]
  poster?: string
  /** URL de billetterie — laisser vide tant qu'elle n'est pas communiquée. */
  ticketing?: string
}

export const EVENTS: CBEvent[] = [
  {
    id: 'festival-winter-edition',
    name: 'CoucouBordel Festival',
    edition: 'Winter Edition',
    presentedBy: 'La Grande Fête',
    date: 'Samedi 5 décembre',
    hours: '18:00 — 04:00',
    venue: 'Le Mazette',
    city: 'Paris',
    lineup: [
      'Scolcab B2B Camporeale',
      'IOWAA (live band)',
      'Polysonic Festival',
      'Marché d’hiver',
      'Jam session (curated by Zeph)',
      'Drag Quizz',
    ],
    poster: winterPoster,
    ticketing: '',
  },
]

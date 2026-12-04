# COUCOU BORDEL — The Boat

Site 3D interactif du collectif parisien **COUCOU BORDEL** : un bateau-fête de 20 m à explorer comme un petit jeu vidéo. Trois scènes dans lesquelles on peut entrer (Rooftop, Main Room, Contre-soirée), le line-up qui joue sur scène, les cinq mascottes du crew qui se relaient aux platines, des lutins partout, un Père Noël en traîneau, et un DJ set généré en direct.

![Le bateau, ses scènes et le Père Noël](docs/screenshots/hero.webp)

**Stack :** React 18 · TypeScript · Vite · Three.js · React Three Fiber · Drei · GSAP + ScrollTrigger · GLSL · Zustand

---

## Sommaire

- [Démarrer](#démarrer)
- [Scripts](#scripts)
- [Ce que contient l'expérience](#ce-que-contient-lexpérience)
- [Déploiement](#déploiement)
- [Configurer le contenu](#configurer-le-contenu)
- [Direction artistique](#direction-artistique)
- [Architecture](#architecture)
- [Performance et accessibilité](#performance-et-accessibilité)
- [Pistes suivantes](#pistes-suivantes)

---

## Démarrer

Prérequis : Node.js 18 ou plus récent.

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:5173.

## Scripts

| Commande               | Rôle                                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`          | Serveur de développement                                                                                                |
| `npm run build`        | Vérification TypeScript + build de production dans `dist/` (three, r3f et gsap en chunks séparés)                       |
| `npm run build:single` | Build autonome : **un seul fichier** `dist-single/index.html` (JS, CSS, polices, affiche inclus), à ouvrir sans serveur |
| `npm run preview`      | Sert le build de `dist/`                                                                                                |
| `npm run typecheck`    | Vérification TypeScript seule                                                                                           |
| `npm run format`       | Formatage Prettier (`format:check` pour vérifier)                                                                       |

## Déploiement

Le site est publié sur **GitHub Pages** : https://estebanbaigts.github.io/CoucouBordel/

Chaque push sur `main` déclenche [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), qui installe les dépendances, build le site avec le bon chemin de base (`BASE_PATH=/<nom-du-repo>/`) et le publie. On peut aussi le relancer à la main depuis l'onglet **Actions** (« Run workflow »).

Prérequis, une seule fois : dans **Settings → Pages**, la source doit être **GitHub Actions**.

---

## Ce que contient l'expérience

### Les étapes

1. **Intro** — écran bleu électrique, logo qui rebondit lettre par lettre, la vague se retire, la caméra plonge en spirale vers le bateau, le crew apparaît un par un, bouton **ENTER THE BOAT**.
2. **Explore** — le bateau est entièrement explorable. Interface discrète sur les bords : logo, Explore, Stages, The Crew, Events, Instagram.
3. **Stages** — les scènes du bateau : qui joue où, on entre dans les salles, on choisit qui mixe au rooftop (voir plus bas).
4. **The Crew** — sélection d'un membre → zoom caméra qui le suit, animation spéciale, fiche (univers musical, liens).
5. **Events** — panneau défilant avec l'affiche, la date, le lieu, le line-up et la billetterie (animations ScrollTrigger).
6. **Final** — vue globale de nuit, logo, signature « COUCOU C'EST NOUS, LE BORDEL C'EST VOUS », réseaux.

| Main Room                                     | Contre-soirée                                         | Rooftop                                   |
| --------------------------------------------- | ----------------------------------------------------- | ----------------------------------------- |
| ![Main Room](docs/screenshots/main-room.webp) | ![Contre-soirée](docs/screenshots/contre-soiree.webp) | ![Rooftop](docs/screenshots/rooftop.webp) |
| **Stages**                                    | **The Crew**                                          | **Le flamant**                            |
| ![Stages](docs/screenshots/stages.webp)       | ![Crew](docs/screenshots/crew.webp)                   | ![Flamant](docs/screenshots/flamant.webp) |
| **Events**                                    | **Final**                                             |                                           |
| ![Events](docs/screenshots/events.webp)       | ![Final](docs/screenshots/final.webp)                 |                                           |

### Les scènes

Le bateau compte trois scènes, plus le flamant rose remorqué. On entre dans une salle depuis l'onglet **Stages** ou les boutons de caméra : le mur côté caméra se lève comme un rideau de fer (Main Room) ou le flanc de la coque s'ouvre en coupe (Contre-soirée), façon maison de poupée.

| Scène             | Où                                            | Line-up                                                                    |
| ----------------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| **Rooftop**       | sur le toit, en plein air, à côté du barbecue | Champion du monde du barbecue — ou un membre du crew, au choix             |
| **Main Room**     | la grande salle du pont                       | IOWAA (live band), Scolcab B2B Camporeale, Jam session (curated by Zeph)   |
| **Contre-soirée** | une salle dans la coque, sous le pont         | Polysonic Festival                                                         |
| **Le flamant**    | le flamant rose remorqué                      | Marché d'hiver, Drag Quizz (les invités sans scène profitent de la balade) |

- **On entend la scène où l'on est** : dans une salle, son son ; dehors, le rooftop en plein air. Changer de salle fait un fondu « à travers le mur ».
- **Main Room** : les artistes se relaient (deux morceaux chacun) avec un changement de plateau — batterie, claviers, congas, table de B2B… On peut aussi faire monter un artiste sur scène depuis l'onglet Stages.
- **Rooftop** : on choisit qui mixe — le Champion du monde du barbecue ou l'un des cinq membres du crew, chacun avec son style. Celui qui part saute jusqu'à sa place, celui qui arrive bondit derrière les platines, et le set enchaîne sur son style. Depuis la fiche d'un membre du crew : « Faire mixer au rooftop ».
- **Les invités** sont des mascottes génériques (aucune ressemblance physique), avec leur nom au survol et l'animation de leur instrument.
- **Des lutins** dansent dans les salles et sur le pont, et lèvent les bras au drop. **Le Père Noël** tourne autour du bateau en traîneau ; un clic : « ho ho ho » et looping.

### Les cinq personnages

Mascottes **originales** : elles ne représentent pas l'apparence physique des DJs et pourront être retravaillées à partir de leurs références.

| Membre            | Silhouette                                                | Sur le bateau                                         |
| ----------------- | --------------------------------------------------------- | ----------------------------------------------------- |
| **SOBERLAND**     | ciré jaune, chapeau suroît, longue-vue                    | vigie dans le nid de pie, balaie l'horizon, salue     |
| **JUSTE LE LOVE** | tête en cœur, marinière rose, antenne-ressort             | danse sur le pont avant, 4 figures calées sur le beat |
| **MÄX**           | tête carrée, casque XXL, bonnet à deux pompons (le tréma) | hype-man du rooftop, à côté de la cabine DJ           |
| **ANFYBZ**        | amphibien, yeux sur le dessus, tuba, bouée, palmes        | fait sa ronde du pont, s'arrête pour regarder la mer  |
| **GALUDGI**       | boule bleue à visière lumineuse, bonnet de Noël           | jongle avec des cadeaux sur le toit de la timonerie   |

Tous ont des pupilles qui suivent le curseur, un saut et leur nom au survol, un saut vrillé et une fiche au clic. Quand l'un d'eux est choisi pour mixer au rooftop, il quitte sa place pour les platines et passe en mode DJ.

### Le DJ set génératif

Tant qu'aucun lien SoundCloud n'est renseigné pour l'artiste qui joue, chaque scène fait entendre un DJ set **composé et mixé en direct** dans le navigateur (Web Audio, aucun sample, aucune musique existante). Il est différent à chaque fois.

- **Le style de l'artiste** : chaque invité et chaque membre du crew a son style (dans la config) ; sinon, sept styles (house, acid, disco, tech, garage, trance, afro), chacun tiré avec sa tonalité, sa gamme, ses rythmes, sa basse, ses accords, sa mélodie, ses sons et un titre. Le tempo du set est tiré entre 120 et 126 BPM, et deux morceaux voisins restent dans des tonalités compatibles.
- **Une vraie structure** : intro → groove → break (nappes, voix, réverb) → montée (riser, roulement de caisse claire, filtre qui s'ouvre, silence d'un temps) → **drop** (impact, sub qui descend, parfois une corne) → parfois un deuxième break et un deuxième drop → outro.
- **Des transitions de DJ variées** entre deux platines virtuelles :
  - _fondu_ sur 16 mesures avec échange des basses à mi-parcours ;
  - _filtre_ : le morceau sortant se vide par le passe-haut pendant que le suivant s'ouvre ;
  - _écho_ : coupure dans un écho qui s'étire, le suivant entre sur son groove ;
  - _cut_ : une mesure de tension puis le suivant tombe directement sur son drop.
- **Des effets en cours de morceau** : écho sur un clap, rafales, creux de filtre, envoi d'écho, bain de réverb.
- **L'interface** affiche la scène, l'artiste, le morceau, son style et la section en cours, avec un bouton _Suivant_ (touche `N`). Les lumières suivent l'énergie (calmes pendant le break, à fond sur le drop) et le crew lève les bras au drop.

Le code est dans [`src/audio/`](src/audio) : `StageDirector.tsx` (ce qu'on entend selon la salle, rotation des artistes), `StagePlayers.ts` (set généré ou lecteur SoundCloud), et [`dj/`](src/audio/dj) — `instruments.ts` (synthés et percussions), `tracks.ts` (styles et générateur), `arrangement.ts` (structure), `Deck.ts` (une platine et sa chaîne d'effets), `DJSet.ts` (horloge, enchaînements, transitions, programmation).

### Interactions

- **Caméra** : Global · Proche · Dessus · Rooftop · Main Room · Contre-soirée · Libre (orbite, pan, `ZQSD` / `WASD` / flèches) · suivi de personnage. Au doigt : glisser pour tourner, pincer pour zoomer.
- **Objets cliquables** : cabine DJ (lance le show), Père Noël (looping), boule à facettes (jour ↔ nuit), cheminée (corne de brume et fumée), sapin, piles de cadeaux (confettis), flamant remorqué, objets flottants, vinyles volants, étoiles.
- **Ambiance** : Jour, Sunset, Nuit (guirlandes, hublots et reflets s'allument la nuit).
- **Clavier** : `1` à `5` sélectionnent le crew, `Espace` lance ou coupe le DJ, `N` passe au morceau suivant, `Échap` ferme.

---

## Configurer le contenu

Tout le contenu éditable est dans [`src/config/`](src/config). **Aucune information n'a été inventée** : ce qui n'est pas connu est laissé vide et l'interface affiche « À renseigner » ou un bouton grisé.

| Fichier                             | Contenu                                                                                                                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`crew.ts`](src/config/crew.ts)     | Nom, rôle sur le bateau, `music`, `bio`, `links`, couleurs, `soundcloud` (playlist jouée quand il mixe au rooftop) et `rooftopStyle` (style du set généré en attendant). `music`, `bio`, `links` et `soundcloud` sont vides. |
| [`stages.ts`](src/config/stages.ts) | Scènes et line-up : ordre de passage, membres de chaque artiste (rôle, couleurs, silhouette), `style` du set généré, `soundcloud`, nombre de morceaux par artiste. Les liens SoundCloud sont vides.                          |
| [`events.ts`](src/config/events.ts) | Événements : nom, date, horaires, lieu, line-up, affiche, `ticketing`. Seule l'édition d'hiver (infos de l'affiche) est présente, sans lien de billetterie.                                                                  |
| [`site.ts`](src/config/site.ts)     | Lien Instagram, autres réseaux, signature.                                                                                                                                                                                   |
| [`audio.ts`](src/config/audio.ts)   | Tempo par défaut de l'horloge visuelle.                                                                                                                                                                                      |

**Affiches** : déposer l'image dans `src/assets/posters/` et l'importer dans `events.ts`.

**Musique** : coller l'URL publique d'un son ou d'une playlist SoundCloud dans le champ `soundcloud` d'un artiste (`stages.ts`) ou d'un membre du crew (`crew.ts`). Quand cet artiste joue, c'est son vrai son qui passe, via le lecteur SoundCloud officiel (fondus de volume, mais pas de synchro des lumières au beat). Laissé vide, la scène joue le **DJ set génératif** dans le style indiqué. Le son est **coupé par défaut** : il ne démarre que si l'utilisateur active « Son » puis lance le DJ.

---

## Direction artistique

Référence principale : l'affiche _CoucouBordel Festival — Winter Edition_.

| Élément de l'affiche                                                     | Traduction dans le site                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Fond bleu électrique → bleu ciel, aplats saturés                         | Ciel en dégradé à bandes, mer en bandes peintes                          |
| Logo grotesque noir ultra-large + script crème incliné                   | Archivo étendu 125 % / 900 + Yellowtail                                  |
| Remorqueur trapu : coque verte, cabines crème / rouge, fenêtres en arche | Bateau modélisé dans ces proportions et ces couleurs                     |
| Neige épaisse qui coule des toits et rambardes                           | Couches de neige bombées avec coulures, neige bosselée sur les rambardes |
| Vagues tracées au pinceau, écume en traits                               | Shader : courbes de niveau « pinceau », écume sur les crêtes, sillage    |
| Étoiles noires cerclées de jaune, vinyles volants, panneaux roses        | Repris en 3D, cliquables                                                 |

**Palette** : `#2346ff` électrique · `#6fd0ff` ciel · `#fff1cf` crème · `#e8332a` rouge · `#ff7a1a` orange · `#ffd23f` jaune · `#ff5fa8` rose · `#159a7a` vert coque · `#16124a` encre.

**Rendu** : un dessin animé en volume. Matériaux toon à trois tons multipliés par une texture procédurale de coups de pinceau, contours « encre » sur les volumes principaux, grain papier en overlay. Interface en « stickers » (bord encre épais, ombre portée dure), jamais devant le bateau. Ni glassmorphism, ni dégradés violets génériques, ni esthétique SaaS.

---

## Architecture

```
src/
├── config/                 contenu éditable (crew, scènes et line-up, events, site, audio)
├── assets/                 polices (licence OFL) et affiches, inlinées par Vite
├── state/
│   ├── store.ts            état global : phase, caméra, panneau, sélection, ambiance, DJ
│   ├── env.ts              ambiance jour / sunset / nuit, tweenée par GSAP, lue à chaque frame
│   └── beat.ts             horloge musicale partagée (lumières, enceintes, danse)
├── audio/
│   ├── AudioManager.ts     point d'entrée : master, scène écoutée, fondus, bruitages
│   ├── StageDirector.tsx   ce qu'on entend selon la salle, rotation des artistes, relais au rooftop
│   ├── StagePlayers.ts     lecteur « set généré » et lecteur SoundCloud
│   └── dj/
│       ├── instruments.ts  batterie, basses, accords, nappes, mélodies, voix, FX (synthèse)
│       ├── tracks.ts       sept styles et générateur de morceaux
│       ├── arrangement.ts  structure des morceaux (intro, break, montée, drop…)
│       ├── Deck.ts         une platine : lecture pas à pas + chaîne d'effets
│       └── DJSet.ts        horloge maître, file de morceaux, transitions
├── three/
│   ├── BoatScene.tsx       Canvas, réglages de performance, ambiance
│   ├── OceanEnvironment.tsx  lumières, brouillard, mer, ciel, objets flottants
│   ├── ocean/
│   │   ├── waves.ts        houle partagée JS ↔ GLSL : le bateau flotte sur les vagues affichées
│   │   ├── Ocean.tsx       shader de la mer
│   │   └── Floaters.tsx    bouées, canards, cadeaux, ballons, flamant, poissons, gerbes, vinyles, étoiles, nuages
│   ├── Sky.tsx             dôme de ciel (soleil, lune, étoiles)
│   ├── BoatModel.tsx       assemblage du bateau + flottaison (tangage, roulis)
│   ├── boat/
│   │   ├── geometry.ts     coque lofée, contour de pont, texture de lattes, tubes, chaînettes
│   │   ├── layout.ts       repères de placement (source unique : salles, décors, persos, mer, caméra)
│   │   ├── Hull.tsx        coque, pont, liston, rambarde, hublots, lettrage, ancres, coupe de la coque
│   │   ├── Railing.tsx     rambarde instanciée et enneigée
│   │   ├── MainRoom.tsx    Main Room : murs (rideau de fer), scène, mur LED, dancefloor, bar
│   │   ├── Hold.tsx        Contre-soirée dans la coque : plancher et cloisons, néons, stroboscope
│   │   ├── Superstructure.tsx  rooftop, timonerie, cheminée, mât, panneaux
│   │   └── Decorations.tsx guirlandes, fanions, boule à facettes, sapin, cadeaux, enceintes
│   ├── DJBooth.tsx         platines, table de mixage, enceintes, câbles, LED, lyres
│   ├── DJCharacters.tsx    placement des personnages, survol / clic, ronde d'ANFYBZ
│   ├── characters/
│   │   ├── rig.ts          squelette commun
│   │   ├── parts.tsx       yeux, membres, bouches, cœur extrudé
│   │   ├── models.tsx      les cinq mascottes
│   │   ├── hop.ts          saut d'un emplacement à un autre (relais aux platines)
│   │   └── CharacterAnimations.ts  animations procédurales (crew + rôles de scène) et réactions
│   ├── guests/
│   │   ├── GuestModel.tsx  mascotte invitée paramétrable (silhouette, couleurs, chapeau)
│   │   ├── Gear.tsx        batterie, clavier, congas, table DJ, micro, barbecue
│   │   ├── Performer.tsx   un·e invité·e sur scène
│   │   ├── StageActs.tsx   placement des artistes sur chaque scène, changements de plateau
│   │   ├── Elves.tsx       la foule de lutins (instanciée)
│   │   └── Santa.tsx       le Père Noël en traîneau
│   ├── CameraController.tsx  vues, caméra libre, suivi, intro cinématique (GSAP)
│   ├── InteractionManager.tsx  curseur, raccourcis clavier, bruitages
│   ├── materials.ts        matériaux toon, texture pinceau, palette
│   ├── Ink.tsx             contours encre
│   └── interact.ts         gestionnaires de survol / clic des objets
└── ui/                     Intro, HUD, StagesPanel, CrewPanel, EventSection, Final, Fallback, Logo
```

### Modèles 3D

Tout est construit en code, sans fichier `.glb` : la coque est un loft de sections transversales (étrave relevée, poupe arrondie, couleurs de flottaison par sommet), les fenêtres en arche sont extrudées, la cheminée est tournée, la tête de JUSTE LE LOVE est un cœur extrudé, les guirlandes suivent des chaînettes. N'importe quel composant peut être remplacé plus tard par un modèle Blender.

**Remplacer une mascotte par un modèle Blender** : exporter un `.glb` aux pièces nommées (`body`, `head`, `armL`, `armR`, `legL`, `legR`…), le déposer dans `public/models/` et le déclarer dans `src/config/crew.ts` (champ `model`). Il reprend automatiquement toutes les animations. Mode d'emploi complet : [docs/BLENDER.md](docs/BLENDER.md).

---

## Performance et accessibilité

- Scène 3D chargée à part : l'écran d'intro s'affiche immédiatement.
- `PerformanceMonitor` : passage en qualité basse si le framerate chute (mer moins détaillée, pas d'ombres). Résolution plafonnée, plus basse sur mobile.
- Instancing pour les lutins, les poteaux, la neige, les ampoules, les fanions, les confettis, les gerbes d'eau et les boutons de la table de mixage.
- Textures procédurales (canvas) : aucune image lourde à télécharger.
- `prefers-reduced-motion` : intro instantanée, houle réduite, pas de rotation automatique, transitions immédiates.
- Sans WebGL : version 2D de secours (crew, events, signature).
- Contrôles tactiles et interface adaptée au mobile.

| Mobile                                  | Stages sur mobile                                     |
| --------------------------------------- | ----------------------------------------------------- |
| ![Mobile](docs/screenshots/mobile.webp) | ![Stages mobile](docs/screenshots/mobile-stages.webp) |

---

## Pistes suivantes

1. Renseigner les liens SoundCloud du crew et des invités, et les infos manquantes (univers musicaux, réseaux, billetterie).
2. Remplacer les mascottes par des modèles Blender (voir [docs/BLENDER.md](docs/BLENDER.md)) une fois les références des DJs reçues.
3. Compression KTX2 / Draco si des assets externes arrivent.
4. Ajouter les prochains events dès qu'ils sont annoncés.

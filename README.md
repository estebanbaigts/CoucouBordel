# COUCOU BORDEL — The Boat

Site 3D interactif du collectif parisien **COUCOU BORDEL** : un bateau-fête à explorer comme un petit jeu vidéo, avec les cinq mascottes du crew, une cabine DJ jouable, les events et un mot de la fin.

![Le bateau au lancement](docs/screenshots/intro.webp)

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
2. **Explore** — le bateau est entièrement explorable. Interface discrète sur les bords : logo, Explore, The Crew, Events, Instagram.
3. **The Crew** — sélection d'un membre → zoom caméra qui le suit, animation spéciale, fiche (univers musical, liens).
4. **Events** — panneau défilant avec l'affiche, la date, le lieu, le line-up et la billetterie (animations ScrollTrigger).
5. **Final** — vue globale de nuit, logo, signature « COUCOU C'EST NOUS, LE BORDEL C'EST VOUS », réseaux.

| Explore                                   | The Crew                                | Nuit + DJ                              |
| ----------------------------------------- | --------------------------------------- | -------------------------------------- |
| ![Explore](docs/screenshots/explore.webp) | ![Crew](docs/screenshots/crew.webp)     | ![Nuit](docs/screenshots/nuit-dj.webp) |
| **Events**                                | **Coucher de soleil, vue du dessus**    | **Final**                              |
| ![Events](docs/screenshots/events.webp)   | ![Sunset](docs/screenshots/sunset.webp) | ![Final](docs/screenshots/final.webp)  |

### Les cinq personnages

Mascottes **originales** : elles ne représentent pas l'apparence physique des DJs et pourront être retravaillées à partir de leurs références.

| Membre            | Silhouette                                                | Sur le bateau                                          |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------ |
| **SOBERLAND**     | ciré jaune, chapeau suroît, longue-vue                    | vigie dans le nid de pie, balaie l'horizon, salue      |
| **JUSTE LE LOVE** | tête en cœur, marinière rose, antenne-ressort             | danse sur le pont avant, 4 figures calées sur le beat  |
| **MÄX**           | tête carrée, casque XXL, bonnet à deux pompons (le tréma) | aux platines : hoche la tête, scratche, mains en l'air |
| **ANFYBZ**        | amphibien, yeux sur le dessus, tuba, bouée, palmes        | fait sa ronde du pont, s'arrête pour regarder la mer   |
| **GALUDGI**       | boule bleue à visière lumineuse, bonnet de Noël           | jongle avec des cadeaux sur le toit de la timonerie    |

Tous ont des pupilles qui suivent le curseur, un saut et leur nom au survol, un saut vrillé et une fiche au clic.

### Le DJ set génératif

Quand on lance la cabine avec le son activé, un DJ set est **composé et mixé en direct** dans le navigateur (Web Audio, aucun sample, aucune musique existante). Il est différent à chaque fois.

- **Des morceaux tous différents** : sept styles (house, acid, disco, tech, garage, trance, afro), chacun tiré avec sa tonalité, sa gamme, ses rythmes, sa basse, ses accords, sa mélodie, ses sons et un titre. Le tempo du set est tiré entre 120 et 126 BPM, et deux morceaux voisins restent dans des tonalités compatibles.
- **Une vraie structure** : intro → groove → break (nappes, voix, réverb) → montée (riser, roulement de caisse claire, filtre qui s'ouvre, silence d'un temps) → **drop** (impact, sub qui descend, parfois une corne) → parfois un deuxième break et un deuxième drop → outro.
- **Des transitions de DJ variées** entre deux platines virtuelles :
  - _fondu_ sur 16 mesures avec échange des basses à mi-parcours ;
  - _filtre_ : le morceau sortant se vide par le passe-haut pendant que le suivant s'ouvre ;
  - _écho_ : coupure dans un écho qui s'étire, le suivant entre sur son groove ;
  - _cut_ : une mesure de tension puis le suivant tombe directement sur son drop.
- **Des effets en cours de morceau** : écho sur un clap, rafales, creux de filtre, envoi d'écho, bain de réverb.
- **L'interface** affiche le morceau, son style et la section en cours, avec un bouton _Suivant_ (touche `N`). Les lumières suivent l'énergie (calmes pendant le break, à fond sur le drop) et le crew lève les bras au drop.

Le code est dans [`src/audio/dj/`](src/audio/dj) : `instruments.ts` (synthés et percussions), `tracks.ts` (styles et générateur), `arrangement.ts` (structure), `Deck.ts` (une platine et sa chaîne d'effets), `DJSet.ts` (horloge, enchaînements et transitions).

### Interactions

- **Caméra** : Global · Proche · Dessus · Cabine DJ · Libre (orbite, pan, `ZQSD` / `WASD` / flèches) · suivi de personnage. Au doigt : glisser pour tourner, pincer pour zoomer.
- **Objets cliquables** : cabine DJ (lance le show), boule à facettes (jour ↔ nuit), cheminée (corne de brume et fumée), sapin, piles de cadeaux (confettis), flamant remorqué, objets flottants, vinyles volants, étoiles.
- **Ambiance** : Jour, Sunset, Nuit (guirlandes, hublots et reflets s'allument la nuit).
- **Clavier** : `1` à `5` sélectionnent le crew, `Espace` lance ou coupe le DJ, `N` passe au morceau suivant, `Échap` ferme.

---

## Configurer le contenu

Tout le contenu éditable est dans [`src/config/`](src/config). **Aucune information n'a été inventée** : ce qui n'est pas connu est laissé vide et l'interface affiche « À renseigner » ou un bouton grisé.

| Fichier                             | Contenu                                                                                                                                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`crew.ts`](src/config/crew.ts)     | Nom, rôle sur le bateau, `music` (univers musical), `bio`, `links` (réseaux) et couleurs de chaque figurine. `music`, `bio` et `links` sont vides.          |
| [`events.ts`](src/config/events.ts) | Événements : nom, date, horaires, lieu, line-up, affiche, `ticketing`. Seule l'édition d'hiver (infos de l'affiche) est présente, sans lien de billetterie. |
| [`site.ts`](src/config/site.ts)     | Lien Instagram, autres réseaux, signature.                                                                                                                  |
| [`audio.ts`](src/config/audio.ts)   | Extraits musicaux **fournis et autorisés** par le collectif (voir ci-dessous).                                                                              |

**Affiches** : déposer l'image dans `src/assets/posters/` et l'importer dans `events.ts`.

**Audio** : déposer les fichiers dans `public/audio/` et les déclarer dans `audio.ts` (indiquer `bpm` pour caler les lumières sur la musique) : ils sont enchaînés en fondu. Tant que la liste est vide, la cabine joue le **DJ set génératif** décrit plus bas. Le son est **coupé par défaut** : il ne démarre que si l'utilisateur active « Son » puis lance le DJ.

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
├── config/                 contenu éditable (crew, events, site, audio)
├── assets/                 polices (licence OFL) et affiches, inlinées par Vite
├── state/
│   ├── store.ts            état global : phase, caméra, panneau, sélection, ambiance, DJ
│   ├── env.ts              ambiance jour / sunset / nuit, tweenée par GSAP, lue à chaque frame
│   └── beat.ts             horloge musicale partagée (lumières, enceintes, danse)
├── audio/
│   ├── AudioManager.ts     point d'entrée : master, DJ set ou extraits fournis, bruitages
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
│   │   ├── layout.ts       repères de placement
│   │   ├── Hull.tsx        coque, pont, liston, rambarde, hublots, lettrage, ancres
│   │   ├── Railing.tsx     rambarde instanciée et enneigée
│   │   ├── Superstructure.tsx  cabine, pont supérieur, timonerie, cheminée, mât, panneaux
│   │   └── Decorations.tsx guirlandes, fanions, boule à facettes, sapin, cadeaux, enceintes
│   ├── DJBooth.tsx         platines, table de mixage, enceintes, câbles, LED, lyres
│   ├── DJCharacters.tsx    placement des personnages, survol / clic, ronde d'ANFYBZ
│   ├── characters/
│   │   ├── rig.ts          squelette commun
│   │   ├── parts.tsx       yeux, membres, bouches, cœur extrudé
│   │   ├── models.tsx      les cinq mascottes
│   │   └── CharacterAnimations.ts  animations procédurales et réactions
│   ├── CameraController.tsx  vues, caméra libre, suivi, intro cinématique (GSAP)
│   ├── InteractionManager.tsx  curseur, raccourcis clavier, liaison audio
│   ├── materials.ts        matériaux toon, texture pinceau, palette
│   ├── Ink.tsx             contours encre
│   └── interact.ts         gestionnaires de survol / clic des objets
└── ui/                     Intro, HUD, CrewPanel, EventSection, Final, Fallback, Logo
```

### Modèles 3D

Tout est construit en code, sans fichier `.glb` : la coque est un loft de sections transversales (étrave relevée, poupe arrondie, couleurs de flottaison par sommet), les fenêtres en arche sont extrudées, la cheminée est tournée, la tête de JUSTE LE LOVE est un cœur extrudé, les guirlandes suivent des chaînettes. N'importe quel composant peut être remplacé plus tard par un modèle Blender.

Pour remplacer une mascotte, garder les groupes du rig (`root`, `body`, `head`, `armL`, `armR`, `legL`, `legR`, `prop`) : les animations continueront de fonctionner.

---

## Performance et accessibilité

- Scène 3D chargée à part : l'écran d'intro s'affiche immédiatement.
- `PerformanceMonitor` : passage en qualité basse si le framerate chute (mer moins détaillée, pas d'ombres). Résolution plafonnée, plus basse sur mobile.
- Instancing pour les poteaux, la neige, les ampoules, les fanions, les confettis, les gerbes d'eau et les boutons de la table de mixage.
- Textures procédurales (canvas) : aucune image lourde à télécharger.
- `prefers-reduced-motion` : intro instantanée, houle réduite, pas de rotation automatique, transitions immédiates.
- Sans WebGL : version 2D de secours (crew, events, signature).
- Contrôles tactiles et interface adaptée au mobile.

![Mobile](docs/screenshots/mobile.webp)

---

## Pistes suivantes

1. Remplacer les mascottes par des modèles Blender une fois les références des DJs reçues.
2. Ajouter les extraits audio autorisés (ils remplacent le set génératif) et un analyseur de fréquences pour piloter les lumières.
3. Compression KTX2 / Draco si des assets externes arrivent.
4. Ajouter les prochains events dès qu'ils sont annoncés.

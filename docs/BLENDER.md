# Remplacer une mascotte par un modèle Blender

Chaque membre du crew peut être remplacé par un personnage modélisé dans Blender. Le site charge le fichier `.glb`, le passe en rendu « dessin animé » et l'anime avec **les mêmes animations** que les mascottes actuelles (danse, vigie, DJ, ronde, jonglage, réactions au survol, saut au clic). Il n'y a pas d'animation à faire dans Blender.

## 1. Modéliser

- **Échelle** : 1 unité Blender = 1 mètre. Un personnage mesure environ **1,4 à 1,8 m**.
- **Orientation** : le personnage regarde vers **−Y** dans Blender (vue de face, touche `1` du pavé numérique), les pieds sur le sol, **centré sur l'origine du monde**.
- **Style** : formes simples et rondes, peu de détails fins. Un modèle **léger** (moins de 10 000 triangles) garde le site fluide sur téléphone.
- **Couleurs** : une couleur de base par matière (_Principled BSDF → Base Color_) suffit. Le site convertit tout en matières « toon ». Les textures peintes sont acceptées (_Base Color_ branchée sur une image).

## 2. Découper en pièces mobiles (le plus important)

Le site anime des **pièces nommées**. Chacune doit être un **objet séparé** (ou un os), avec exactement ce nom :

| Nom      | Pièce                         | Origine (point de pivot) à placer… |
| -------- | ----------------------------- | ---------------------------------- |
| `body`   | le torse                      | au milieu du torse                 |
| `head`   | la tête (+ cheveux, chapeau…) | au **cou**                         |
| `armL`   | bras gauche (+ main)          | à l'**épaule** gauche              |
| `armR`   | bras droit (+ main)           | à l'**épaule** droite              |
| `legL`   | jambe gauche (+ pied)         | à la **hanche** gauche             |
| `legR`   | jambe droite (+ pied)         | à la **hanche** droite             |
| `prop`   | accessoire animé (facultatif) | là où il doit pivoter              |
| `pupilL` | pupille gauche (facultatif)   | au centre de la pupille            |
| `pupilR` | pupille droite (facultatif)   | au centre de la pupille            |

**La hiérarchie** (dans l'_Outliner_, glisser un objet sur un autre avec `Shift` pour le rendre enfant) :

```
legL
legR
body
├── armL
├── armR
├── head
│   ├── pupilL
│   └── pupilR
└── prop
```

Tout autre objet (écharpe, bouton, ceinture…) peut exister : il suffit de le rendre **enfant** de la pièce qu'il doit suivre (une écharpe suit `body`, un chapeau suit `head`).

**Placer une origine** : sélectionner l'objet, mettre le curseur 3D à l'endroit voulu (`Shift + clic droit`), puis _Object → Set Origin → Origin to 3D Cursor_.

**Appliquer les rotations et les échelles** : tout sélectionner, `Ctrl + A` → **All Transforms**. Au repos, chaque pièce doit avoir une rotation de 0 et une échelle de 1 : le site part de cette pose. Les bras pendent le long du corps, les jambes droites.

> Une pièce manquante n'empêche pas le site de fonctionner (elle ne bouge simplement pas). La console du navigateur indique les noms introuvables.

## 3. Exporter

_File → Export → glTF 2.0 (.glb)_, avec :

- **Format** : glTF Binary (`.glb`)
- **Include → Limit to** : _Selected Objects_ (sélectionner le personnage avant)
- **Transform** : _+Y Up_ coché
- **Mesh** : _Apply Modifiers_ coché
- **Animation** : décoché (les animations viennent du site)

## 4. Brancher dans le site

1. Copier le fichier dans `public/models/`, par exemple `public/models/soberland.glb`.
2. Dans `src/config/crew.ts`, ajouter `model` au membre :

   ```ts
   {
     id: 'soberland',
     name: 'SOBERLAND',
     // …
     model: { url: 'models/soberland.glb', scale: 1 },
   },
   ```

   `scale` ajuste la taille si le personnage est trop grand ou trop petit.

3. Lancer `npm run dev` et vérifier : le personnage remplace la mascotte, danse et réagit au survol. Tant que le fichier charge, la mascotte actuelle reste affichée.
4. Committer et pousser : le site en ligne se met à jour tout seul.

## Problèmes fréquents

| Symptôme                                           | Cause probable                                                               |
| -------------------------------------------------- | ---------------------------------------------------------------------------- |
| Un bras tourne autour du torse au lieu de l'épaule | L'origine de `armL` / `armR` n'est pas à l'épaule.                           |
| Le personnage est couché ou tourne le dos          | Rotations non appliquées (`Ctrl + A`), ou orientation différente de −Y.      |
| Le personnage est géant ou minuscule               | Échelle de la scène : corriger dans Blender ou avec `scale` dans la config.  |
| Une pièce ne bouge pas                             | Nom mal orthographié (majuscules comprises : `armL`, pas `ArmL` ni `arm_l`). |
| Le site rame sur téléphone                         | Trop de triangles : _Modifier → Decimate_ dans Blender.                      |

Les invités des scènes (`src/config/stages.ts`) restent pour l'instant des mascottes générées en code ; le même système pourra leur être étendu.

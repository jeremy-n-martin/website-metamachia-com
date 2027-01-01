# Metamachia

**https://metamachia.com** : article scientifique interactif sur des populations de
réseaux de neurones en compétition. Faut-il s'entraîner contre ses ancêtres ?

La page présente l'étude du dossier `study/` (plan, programme Rust, rapport, résultats).
Sa figure 1 calcule une population neuve dans le navigateur, avec le protocole de l'étude.

Aucun serveur, aucun compte, aucun appel à une IA distante.

## Développer

Node.js 22 ou plus. TypeScript, aucune bibliothèque dans la page.

```sh
npm ci
npm test
npm run smoke    # joue le protocole entier dans Chrome, sans fenêtre
npm run dev      # http://127.0.0.1:8787, à ne pas exposer : il sert tout le dépôt
```

`npm run build` compile `src/` vers `assets/js/` et ajoute une empreinte aux
fichiers. `assets/js/` est versionné, car GitHub Pages publie `main` tel quel :
**tout ce qui est poussé sur `main` est en ligne.**

| Fichier                   | Rôle                                                                  |
| ------------------------- | --------------------------------------------------------------------- |
| `index.html`              | L'article                                                             |
| `src/main.ts`             | La figure 1 : population, mesures en direct, tournoi du visiteur      |
| `src/figures.ts`          | Les figures et les tableaux de l'étude                                |
| `src/draw.ts`             | Outils de dessin SVG, couleurs, bulles                                |
| `src/text.ts`             | Tout ce que le code écrit à l'écran, en français et en anglais        |
| `src/duel.ts`             | Le réseau et le duel, version de référence                            |
| `src/world-gpu.ts`        | La population en WebGL 2, même calcul en GLSL                         |
| `src/world.ts`            | Paramètres, et la population sur processeur (secours, `?cpu`)         |
| `src/fossils.ts`          | Tournoi entre époques, calcul des trois parts, lignées                |
| `src/attack.ts`           | L'attaquant optimisé, utilisé par `study/parade.js`                   |
| `scripts/study-data.mjs`  | Fabrique `src/study-data.ts` à partir de `study/results/`             |
| `scripts/share-image.mjs` | Refait les images de partage et l'icône (serveur `npm run dev` lancé) |

Le duel est écrit deux fois, en TypeScript et en GLSL. Modifier l'un oblige à
modifier l'autre.

La page anglaise `en/index.html` est fabriquée par `scripts/english.mjs` à partir de
`index.html` : ne pas la modifier à la main. Une phrase française sans traduction dans
`scripts/english-text.mjs` arrête la construction. `etude/` et `en/etude/` ne font que
renvoyer à l'accueil, où l'étude a pris place.

## La figure 1

Population de 256 × 256 cellules, 24 époques de 240 générations, paramètres de
référence (`DEFAULTS`). Changer un paramètre repart d'une population neuve : une
courbe ne mélange jamais deux réglages. Trois mesures se superposent aux trajectoires des
24 populations de référence (`study/trajectoires.mjs`) :

- victoires contre la génération 0, sur 64 réseaux par époque (256 dans l'étude) ;
- nombre efficace de lignées fondatrices, l'inverse de l'indice de Simpson ;
- part des cellules conquises à une génération donnée.

Les trois parts du tournoi sont calculées par `explain` (`src/fossils.ts`) quand les
24 époques sont jouées. Deux tournois séparés sont croisés pour que le hasard du tirage
ne passe pas pour des cycles.

Sans WebGL 2, la population passe à 64 × 64 cellules sur processeur, et la page le dit :
ce n'est plus le protocole de l'étude.

## Anciennes versions

- `monde-jouable` (étiquette git) : le monde plein écran, avec duel, double, guerre des
  prénoms et attaques.
- `atelier-recit` (étiquette git) : le créateur d'histoire. Ses histoires vivent dans le
  navigateur de leurs auteurs ; le pied de page propose de les récupérer quand il en trouve.

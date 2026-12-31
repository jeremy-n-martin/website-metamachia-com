# Metamachia

**https://metamachia.com** : un monde de réseaux de neurones en guerre, dans le
navigateur. Deviennent-ils meilleurs, ou tournent-ils en rond ?

Chaque case de la grille est un réseau de 52 poids. Les cases se battent en duel
avec leurs voisines, les gagnantes se copient, les copies ont parfois une erreur.
Le site garde des fossiles de chaque époque, les fait jouer les unes contre les
autres, et laisse le visiteur réveiller un ancêtre dans le monde présent.

Aucun serveur, aucun compte, aucun appel à une IA distante.

## Développer

Node.js 22 ou plus. TypeScript, aucune bibliothèque dans la page.

```sh
npm ci
npm test
npm run dev      # http://127.0.0.1:8787, à ne pas exposer : il sert tout le dépôt
```

`npm run build` compile `src/` vers `assets/js/` et ajoute une empreinte aux
fichiers. `assets/js/` est versionné, car GitHub Pages publie `main` tel quel :
**tout ce qui est poussé sur `main` est en ligne.**

| Fichier | Rôle |
| --- | --- |
| `src/duel.ts` | Le réseau et le duel, version de référence |
| `src/world-gpu.ts` | Le monde en WebGL 2, même calcul en GLSL |
| `src/world.ts` | Réglages, et le monde sur processeur (secours, `?cpu` pour l'essayer) |
| `src/fossils.ts` | Tournoi entre époques et calcul des trois parts |
| `src/lettering.ts` | Le titre, gravé comme un mur dans le monde |
| `src/text.ts` | Tout ce que le code écrit à l'écran, en français et en anglais |
| `scripts/share-image.mjs` | Refait l'image montrée quand on partage un lien |
| `src/main.ts`, `src/play.ts`, `src/charts.ts` | La page, le duel jouable, les dessins |

Le duel est écrit deux fois, en TypeScript et en GLSL. Modifier l'un oblige à
modifier l'autre.

## Les règles du monde

- **Duel** : huit manches. Chaque réseau choisit une direction sur un cercle. Le
  score est le sinus de l'angle entre les deux coups : un pierre-feuille-ciseaux
  continu, sans meilleur coup. Un réseau voit le dernier coup de l'autre, le sien,
  et une mémoire privée de deux nombres.
- **Conquête** : une case affronte huit rivales. Si leur avance moyenne dépasse un
  seuil, la meilleure s'y copie. Sans cette règle collective, le monde n'est que du bruit.
- **Mutation** : à chaque copie, chaque poids a une très faible chance de changer.

Réglages retenus (`DEFAULTS`) après comparaison de dizaines de combinaisons. La
portée des attaques décide de presque tout : labyrinthes à 1, spirales vers 3 ou 4,
et à 12 un seul empire prend presque tout un petit monde. C'est aussi pourquoi les
cases sont plus fines sur téléphone.

## Ce que mesure le tableau

Les écarts entre époques sont coupés en trois parts orthogonales : le niveau qui
monte avec le temps (progrès), les écarts de niveau sans direction (hauts et bas),
les cycles (manège). Voir `explain` dans `src/fossils.ts`. Deux tournois séparés
sont croisés pour que le hasard du tirage ne passe pas pour des cycles.

Sur six mondes de 24 époques aux réglages par défaut, les cycles pesaient de 36 à
58 % et le progrès de 0 à 30 %. C'est une expérience miniature, pas une preuve.

## L'ancien site

Le créateur d'histoire (« La frise narrative ») est conservé sous l'étiquette git
`atelier-recit`. Ses histoires vivent dans le navigateur de leurs auteurs : le pied
de page propose de les récupérer quand il en trouve.

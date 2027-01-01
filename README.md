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
npm run smoke    # enchaîne de vraies actions dans Chrome, sans fenêtre
npm run dev      # http://127.0.0.1:8787, à ne pas exposer : il sert tout le dépôt
```

`npm run build` compile `src/` vers `assets/js/` et ajoute une empreinte aux
fichiers. `assets/js/` est versionné, car GitHub Pages publie `main` tel quel :
**tout ce qui est poussé sur `main` est en ligne.**

| Fichier                                       | Rôle                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `src/duel.ts`                                 | Le réseau et le duel, version de référence                            |
| `src/world-gpu.ts`                            | Le monde en WebGL 2, même calcul en GLSL                              |
| `src/world.ts`                                | Réglages, et le monde sur processeur (secours, `?cpu` pour l'essayer) |
| `src/fossils.ts`                              | Tournoi entre époques et calcul des trois parts                       |
| `src/lettering.ts`                            | Le titre, gravé comme un mur dans le monde                            |
| `src/text.ts`                                 | Tout ce que le code écrit à l'écran, en français et en anglais        |
| `scripts/share-image.mjs`                     | Refait l'image montrée quand on partage un lien                       |
| `src/double.ts`                               | Le double : apprentissage, paris, lien de partage (sans la page)      |
| `src/doubles.ts`                              | Les doubles dans le monde : les lâcher, accueillir un lien            |
| `src/main.ts`, `src/play.ts`, `src/charts.ts` | La page, le duel jouable, les dessins                                 |

La page anglaise `en/index.html` est fabriquée par `scripts/english.mjs` à partir de
`index.html` : ne pas la modifier à la main. Une phrase française sans traduction dans
`scripts/english-text.mjs` arrête la construction.

La page `etude/` présente l'étude du dossier `study/` (plan, programme Rust, rapport,
résultats). Ses figures lisent `src/study-data.ts`, fabriqué par
`node scripts/study-data.mjs` à partir de `study/results/`.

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
portée des attaques change le dessin du monde : labyrinthes à 1, spirales vers 3 ou 4,
et à 12 un seul empire prend presque tout un petit monde. C'est aussi pourquoi les
cases sont plus fines sur téléphone. Les mutations, elles, décident surtout de sa
diversité et de sa résistance (`study/RAPPORT.md`).

## La guerre des prénoms

`src/war.ts`. Le monde du premier jour est coupé en deux moitiés égales, un prénom est écrit
dans chacune, et le titre leur laisse la place. Tous les réseaux sont tirés au hasard : seul
le hasard départage les camps, et la même paire de prénoms donne chaque fois une autre
guerre. Elle s'arrête à 1 800 générations, trente secondes (360 sur processeur) : le monde se
fige, et le score affiché est celui de cette carte. Le lien contient les deux prénoms et le
score de l'expéditeur, après le `#` : rien n'est envoyé au serveur. Si l'écran tourne, la
guerre repart de zéro, car des camps coupés ne seraient plus égaux.

Une première idée, un réseau par prénom ou par lettre, a été écartée par la mesure : sur 72
essais, il n'en restait presque jamais rien après une seconde.

## Les familles

Le bouton « Familles » (`src/kin.ts`) colore chaque case selon la case du premier jour dont
elle descend. Le moteur transmet ce numéro à chaque copie ; un réseau semé ensuite fonde sa
propre famille. Dans 16 mondes d'environ 53 000 cases, il restait 27 à 60 familles après
240 générations, 3 à 8 après 3 600, 1 à 4 après 10 800, et une seule dans 9 mondes sur 16
après 18 000. Les cases enfermées dans les lettres du titre ne comptent pas (`mainland`).

## L'attaquant

La section « Attaquez ce monde » (`src/siege.ts`) entraîne dans le navigateur un réseau
contre 128 habitants tirés au sort, par MA-ES (`src/attack.ts`, même méthode que
`study/src/measure.rs`) : 150 tours de 24 variantes, moins de deux secondes. Le monde
s'arrête pendant ce temps, car en 240 générations un attaquant perd une bonne part de son
avance. La loi `strangers` remplace un rival sur quatre par un vivant tiré n'importe où,
qui peut faire tomber une case mais jamais s'y copier. À 0, le monde est celui de l'étude.

## Le double

Pendant que le visiteur joue, un réseau de 52 poids apprend à jouer comme lui. À partir
de la cinquième manche, il parie avant chaque coup sur un quart du cercle : ses paris
justes sont donc comptés sur des coups jamais appris (au hasard, un sur quatre).

Ses poids sont calculés directement : une régression à deux à huit réels, choisie par
validation croisée, puis écrite dans le réseau (`learn`, 0,2 ms). Corriger ensuite les
52 poids par gradient faisait moins bien sous une centaine de manches. Paris justes au
troisième duel, sur 40 joueurs simulés par ligne :

| Joueur simulé                                     | Paris justes | En misant sur sa direction favorite |
| ------------------------------------------------- | ------------ | ----------------------------------- |
| Direction fixe                                    | 99 %         | 97 %                                |
| Tourne à chaque coup                              | 99 %         | 24 %                                |
| Un quart de tour avant le dernier coup de l'autre | 98 %         | 29 %                                |
| Reste s'il gagne, tourne s'il perd                | 64 %         | 28 %                                |
| Mélange de deux habitudes                         | 61 %         | 55 %                                |
| Presque au hasard                                 | 33 %         | 43 %                                |
| Au hasard                                         | 25 %         | 28 %                                |

Aucune mesure n'a été faite sur de vrais joueurs. Après deux duels, le double peut être
lâché dans le monde, ou partagé par un lien qui contient les 52 poids après le `#`.

## Ce que mesure le tableau

Les écarts entre époques sont coupés en trois parts orthogonales : le niveau qui
monte avec le temps (progrès), les écarts de niveau sans direction (hauts et bas),
les cycles (manège). Voir `explain` dans `src/fossils.ts`. Deux tournois séparés
sont croisés pour que le hasard du tirage ne passe pas pour des cycles.

Sur 24 mondes simulés de 24 époques, les cycles pèsent 55 % en moyenne, les hauts et
bas 34 %, le progrès 11 %, d'un écart de 3 points autour de l'égalité (`study/`). C'est une expérience miniature, pas une preuve.

## L'ancien site

Le créateur d'histoire (« La frise narrative ») est conservé sous l'étiquette git
`atelier-recit`. Ses histoires vivent dans le navigateur de leurs auteurs : le pied
de page propose de les récupérer quand il en trouve.

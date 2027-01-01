# Faut-il garder ses ancêtres comme adversaires ?

Étude faite pour metamachia.com le 31 décembre 2026. Plan figé d'avance : `PLAN.md`.
Programme : `src/`, chiffres : `results/`.

## En une phrase

Garder des fossiles parmi les adversaires aide vraiment, mais pas parce qu'ils viennent du
passé : des vivantes tirées au loin font aussi bien, et résistent même un peu mieux à une
attaquante.

Les parties « du plan » étaient annoncées avant les calculs. Les parties « explorées » ont
été décidées après avoir vu des résultats : elles sont à prendre comme des pistes solides,
pas comme des confirmations.

## La question

Le site demande si des réseaux qui s'entraînent les uns contre les autres progressent ou
tournent en rond. Il cite la ligue d'AlphaStar, où les anciennes versions restent parmi les
adversaires, sans l'avoir essayée ici. Nous l'avons essayée.

## La méthode, en bref

- **Le monde du site, plus vite.** Un programme Rust refait `src/world.ts`. Avec le même
  hasard, il donne le même monde à l'octet près : 1 920, 1 600 et 1 920 cases identiques
  sur autant, après 400 générations, à trois réglages. La version rapide (simple
  précision, tanh approchée) s'écarte du duel du site de 0,00000004 en médiane et de
  0,0001 au pire sur 20 000 duels, sans jamais changer de vainqueur. Rejoué pas à pas contre
  un calcul naïf, avec les mêmes tirages, il fait le même choix pour 1 843 198 cases sur
  1 843 200, ligue, vivantes lointaines et place vide comprises. Sur 200 petits mondes par réglage, il a les mêmes
  statistiques que la référence, aux fluctuations près (douze comparaisons, la plus forte à
  1,8 erreur type, pour les conquêtes de la ligue ; refaite sur 800 mondes neufs, elle tombe
  à −0,3). Dans
  l'autre sens, le code du site, nourri des fossiles de l'étude, retrouve ses parts à
  0,0001 près, et le score des attaquantes à cinq décimales, sur un monde par
  condition (`recoupe.mjs`).
- **La règle de la ligue.** Chacune des huit rivales est, avec la probabilité q, un fossile
  tiré au sort dans tout le passé du monde. Il compte pour faire tomber la case, mais ne
  peut pas s'y copier.
- **Les témoins.** La même place occupée par une vivante tirée n'importe où, par un réseau
  tiré au hasard, ou par personne.
- **Le jury.** 24 mondes à part, que les mondes jugés n'ont jamais rencontrés.
- 24 mondes de 65 536 cases par condition, 5 520 générations. L'incertitude est calculée
  entre mondes, pas entre duels.

## Résultats du plan : la ligue

Moyennes sur 24 mondes, q = 0,25. 50 % veut dire égalité. (`results/ligue.json`)

| | Monde du site | Ligue | Vivantes lointaines | Réseaux au hasard | Place vide |
| --- | --- | --- | --- | --- | --- |
| Victoires contre la pire époque de son passé | 47,1 % | 49,6 % | 49,8 % | 49,8 % | 47,7 % |
| Victoires contre des inconnues (jury) | 49,3 % | 50,4 % | 50,7 % | 51,0 % | 49,1 % |
| Score d'une attaquante optimisée (−1 à 1) | 0,51 | 0,32 | 0,28 | 0,38 | 0,46 |
| Duels gagnés par cette attaquante | 96 % | 87 % | 82 % | 89 % | 95 % |

Les six comparaisons annoncées (intervalles à 99 %) :

| | Écart | Intervalle | Réponse, selon la règle du plan |
| --- | --- | --- | --- |
| Oubli : ligue − site | +2,5 points | 0,9 à 4,0 | **oui**, elle oublie moins |
| Inconnues : ligue − site | +1,2 point | 0,5 à 1,9 | réel, mais sous le seuil de 2 points |
| Attaquante : ligue − site | −0,20 | −0,24 à −0,15 | **oui**, elle résiste mieux |
| Oubli : ligue − vivantes lointaines | −0,3 point | −1,2 à 0,7 | **non** |
| Inconnues : ligue − vivantes lointaines | −0,2 point | −0,7 à 0,2 | **non** |
| Attaquante : ligue − vivantes lointaines | +0,04 | 0,01 à 0,07 | pas de oui : écart petit, **en défaveur de la ligue** |

« La ligue marche » : oui pour l'oubli et la résistance, un peu pour les inconnues. « C'est
grâce au passé » : non. Une place vide ne donne presque rien. Ce qui compte est donc
d'affronter des adversaires venus d'ailleurs, plus que leur âge.

À q = 0,5 (secondaire, 95 %), même réponse. La ligue gagne 3,4 points contre la pire époque
et baisse l'attaquante de 0,24 ; les vivantes lointaines, 3,4 points et 0,29. Une seule chose
revient en propre au passé : contre son passé *moyen*, la ligue gagne 52,6 % de ses duels,
1,4 point de plus que les vivantes lointaines (1,1 à 1,7). C'est attendu, puisqu'elle s'y
entraîne, et cela ne se retrouve pas contre des inconnues.

**Quatre fois plus longtemps** (8 autres mondes, 22 080 générations, 95 %,
`results/temps-long.json`) : mêmes réponses. Ligue − site : +4,0 points contre la pire époque
(2,2 à 5,8), +0,9 contre des inconnues (0,2 à 1,7), −0,19 pour l'attaquante (−0,23 à −0,15).
Ligue − vivantes lointaines : −0,6 (−2,3 à 1,0), 0,0 (−0,4 à 0,4) et +0,07 (0,05 à 0,10).

## Résultats du plan : ce monde progresse-t-il ?

À peine. Après 5 520 générations, le monde du site gagne :

- 55,6 % (54,3 à 56,8) de ses duels contre son premier jour ;
- 55,5 % (54,3 à 56,7) contre des réseaux tirés au hasard ;
- 51,4 % (50,8 à 52,1) contre son passé moyen.

Après 22 080 générations, ce n'est pas mieux : 53,5 % (51,5 à 55,5) contre le premier jour. Il
y avait pourtant de la place : un réseau du même format, optimisé directement contre des
réseaux tirés au hasard, en bat 89 % qu'il n'a jamais vus (huit essais, de 88 à 90 % ;
corrigé le 01/01/2027 : le rapport donnait 78 %, qui est le bilan, victoires moins défaites).

Les parts, sur l'ensemble des 24 mondes : manège 55 % (52 à 59), hauts et bas 34 % (30 à 38),
progrès 11 % (7 à 16). Ce sont les parts d'une petite chose : l'écart typique entre deux
époques est de 3,3 points de victoire autour de 50 %.

Avec la ligue, la part du progrès monte à 32 %. Ce chiffre ne prouve rien, puisque la ligue
sélectionne justement ce qui bat le passé. Les vivantes lointaines donnent d'ailleurs 33 %.

## Résultats du plan : portée ou mutations ?

28 réglages, 4 mondes chacun, sur toute la course des deux curseurs du site
(`results/lois.json`). Part de la variation expliquée par chaque loi :

| | Portée | Mutations | Les deux ensemble | Hasard du monde |
| --- | --- | --- | --- | --- |
| Taille de la plus grande lignée | 13 % | 45 % | 20 % | 22 % |
| Conquêtes par génération | 24 % | 36 % | 22 % | 18 % |
| Score d'une attaquante | 0 % | 87 % | 9 % | 4 % |
| Écart entre époques (échelle log) | 1 % | 88 % | 8 % | 4 % |

La portée ne décide donc pas de presque tout. Elle pèse surtout quand les mutations sont
rares : à mutations ÷ 8, une portée de 12 donne un seul empire même dans ce grand monde. Aux
mutations du site, non. Et multiplier les mutations par 8 protège au moins autant que la
ligue : à portée 3, l'attaquante tombe de 0,50 à 0,27 (4 mondes). Nous n'avons pas mesuré les formes (spirales,
labyrinthes), que la portée change à vue d'œil.

## Résultats du plan : le réveil des ancêtres

Dans chacun de 8 mondes, le champion de chacune des 24 époques est semé en un disque de
0,9 % du monde, puis suivi 480 générations (`results/reveil.json`, intervalles à 95 %).

| | Monde du site | Ligue | Vivantes lointaines |
| --- | --- | --- | --- |
| Éteint après 480 générations | 60 % (52 à 69) | 61 % (55 à 68) | 54 % (47 à 59) |
| Plus grande part atteinte, en moyenne | 6,5 % (5,0 à 8,1) | 3,3 % (2,5 à 4,6) | 2,7 % (2,3 à 3,2) |
| Tient au moins un dixième du monde à la fin | 12 % (7 à 17) | 4 % (0 à 10) | 1 % (0 à 2) |
| Dépasse un tiers du monde à un moment | 5 sur 192 | 0 sur 192 | 0 sur 192 |

Gagner des duels et gagner du terrain sont liés, mais de loin : la corrélation entre les deux
est de 0,25 (0,10 à 0,39) dans le monde du site. Le quart des champions qui gagnent le plus de
duels s'éteint quand même dans 45 % des cas, contre 74 % pour le quart qui en gagne le moins.
Ces parts de victoires sont un peu flatteuses : elles sont mesurées sur les 64 vivantes qui ont
servi à choisir le champion.

## Exploré : battre hier, pas avant-hier

Sans compter le premier jour, le monde du site gagne 52,5 à 52,8 % de ses duels contre lui-même
une à trois époques plus tôt. Puis l'avance fond : 50,1 % (49,6 à 50,7) à douze époques, soit
2 880 générations. C'est la phrase du site, « elle a pu oublier comment battre celle
d'avant-hier », vue dans son propre monde. (`results/courbes.json`, `selon_anciennete`)

**Le déclin se confirme, pas l'effet de la ligue sur lui.** Dans la série principale, la ligue
semblait garder son avance. Nous avons refait la mesure dans deux séries de mondes qui n'avaient
pas servi à le remarquer (`repliques`, intervalles à 95 %) :

| Ancêtres vieux de 4 000 à 5 000 générations environ | Monde du site | Ligue | Ligue − site |
| --- | --- | --- | --- |
| Série principale (24 mondes) | 49,3 % | 50,8 % | +1,5 point (0,9 à 2,1) |
| Mondes du jury (8) | 49,7 % | 50,4 % | +0,7 (−0,2 à 1,5) |
| Mondes quatre fois plus longs (8) | 51,1 % | 50,8 % | −0,3 (−0,7 à 0,0) |

L'avance fond dans les trois séries. Que la ligue l'empêche de fondre, ou que le monde du site
finisse par perdre contre ses vieux ancêtres, ne se retrouve pas dans les mondes longs. Une
version provisoire de ce rapport le disait : c'était trop.

Quant à l'avance sur le premier jour, l'essentiel est gagné dans les 240 premières générations :
54,1 % déjà, pour 55,6 % à la fin.

## Exploré : lâcher une attaquante dans le monde

Une attaquante est optimisée contre 128 habitants (200 générations de 24 candidates, environ
600 000 duels), puis semée comme un ancêtre. Six fois dans chacun de 8 mondes.

| | Monde du site | Ligue | Vivantes lointaines |
| --- | --- | --- | --- |
| Duels gagnés à son arrivée | 89 % (87 à 91) | 79 % (76 à 83) | 72 % (70 à 75) |
| Plus grande part du monde atteinte | 28 % (24 à 33) | 13 % (11 à 15) | 8 % (7 à 9) |
| Part après 480 générations | 7,8 % (6,4 à 9,2) | 4,9 % (4,1 à 6,0) | 2,8 % (2,3 à 3,4) |

C'est l'effet le plus visible de toute l'étude : partie de 0,9 % du monde, elle en prend plus
d'un quart, puis le monde se défend. Avec la ligue, elle va deux fois moins loin. Entre un
lâcher dans un monde ordinaire et un autre dans un monde de la ligue, pris au hasard, elle va
moins loin dans la ligue 83 fois sur 100.

### La parade doit être ancienne

Mesuré après coup avec le moteur du site (`parade.js`, `results/parade.json`), dans des mondes
de 300 × 160 cases dont 30 % de murs, comme sur un écran. Une rivale sur quatre y est une
vivante lointaine. Douze mondes par ligne, trois attaquantes par monde ; part maximale du monde
prise, en moyenne, avec l'intervalle à 95 % entre mondes.

| Âge du monde | Voisines seules | Loi changée au moment du lâcher | Grandi avec des lointaines |
| --- | --- | --- | --- |
| 600 générations | 36 % (± 10) | non mesuré | 13 % (± 3) |
| 2 400 générations | 58 % (± 16) | 55 % (± 12) | 18 % (± 4) |

Changer la loi au dernier moment ne protège donc pas de façon visible : c'est la population qui
a changé, pas seulement la règle du combat. Les pics sont plus hauts que dans la série de
l'étude, où les mondes sont plus grands et l'attaquante entraînée autrement.

## Exploré : le verdict à la dixième époque

Le site rendait son verdict à 10 époques (il en attend 24 depuis), avec 64 combattants par époque. Nous avons refait ce
calcul quatre fois par monde, avec quatre groupes différents de 64 habitants, sur les 24 mondes
ordinaires de l'étude (`results/site.json`).

| | À 10 époques | À 24 époques |
| --- | --- | --- |
| Deux groupes de 64 donnent le même verdict | 41 % (33 à 51) | 69 % (56 à 81) |
| Ce que donnerait la chance | 25 % | 55 % |
| Même verdict qu'à 24 époques avec 256 combattants | 22 % (12 à 32) | 78 % (68 à 88) |
| Verdict « il progresse » | 27 % des cas | jamais |

Il n'est donc pas fiable à 10 époques. « Il progresse » n'a jamais tenu jusqu'à la 24e. Plus de
combattants ne suffirait pas : avec 256, un monde sur quatre semble encore progresser à 10
époques. La fenêtre est trop courte. Comme chaque monde bat son passé récent, un manège vu de
trop près ressemble à un progrès. À 24 époques, le verdict devient passable, pas sûr.

## Exploré : la taille du monde

`results/taille.json`. À portée 12, en 128 × 128 (les petits mondes de la page), les descendants
d'une seule case occupent 94 % du monde après 480 générations et plus de 99,9 % après 1 920 (16
mondes). La phrase du site est juste. En 256 × 256 il faut 5 520 générations pour arriver à
76 %, et 30 % seulement en 384 × 384. À noter : à portée 4 aussi, un petit monde finit à 85 %
(74 à 95) aux mains d'une seule lignée après 5 520 générations, soit une minute et demie.

## Surprises

1. Des adversaires tirés au hasard, qui n'ont rien appris, aident autant contre l'oubli que les
   fossiles.
2. La ligue ne rend pas meilleur contre des réseaux au hasard : 54,0 % contre 55,5 %. À q = 0,5,
   la perte est nette (−1,9 point, 95 % : −3,2 à −0,7).
3. Des mutations plus fréquentes protègent au moins autant que la ligue.
4. À portée 12 et mutations ÷ 8, l'empire unique gagne 66 % de ses duels contre des réseaux au
   hasard, le meilleur score de tous les réglages, et perd presque tous ses duels contre une
   attaquante. Seulement 4 mondes : à vérifier avant d'en parler.

## Ce que l'étude ne montre pas

- Rien sur AlphaStar ni sur les grands modèles : ici un réseau a 52 poids, apprend par sélection
  et mutation, et joue à un jeu sans meilleur coup. AlphaStar apprend par gradient et choisit ses
  anciens adversaires selon leur difficulté ; notre ligue tire au sort.
- Pas le mécanisme. Les conditions qui résistent mieux ont plus de lignées, mais à condition
  égale le nombre de lignées ne prédit pas la résistance.
- Une attaquante trouvée est un minimum. Chercher quatre fois plus longtemps ne change presque
  rien (0,50, 0,35 et 0,28 au lieu de 0,51, 0,33 et 0,27 sur 24 mondes), mais une autre méthode
  ferait peut-être mieux.
- Le monde simulé n'a ni murs ni titre gravé, et compte 65 536 cases.
- La version GLSL de la ligue a été essayée sans carte graphique, sur un rendu logiciel.

## Faut-il un bouton « ligue » sur le site ?

Seul, non : l'effet serait invisible. Dans le tableau des époques, le gain (2,5 points) est de
la taille de l'erreur de tirage d'un seul monde (2,4 points). Sur la carte, les conquêtes passent
de 33 à 28 % des cases par génération, ce qui ne se voit guère.

Avec une attaquante à lâcher, oui : 28 % du monde contre 13 %, cela se voit. Il faut plusieurs
lâchers, car un essai sur six environ donne l'inverse. Et la page doit dire que des vivantes
lointaines font aussi bien, sinon le bouton raconterait une histoire fausse.

Réglage conseillé : **q = 0,25**, une rivale sur quatre. À 0,5 l'effet est un peu plus fort,
mais le monde ralentit (21 % de conquêtes) et devient un peu moins bon contre des inconnus tirés
au hasard.

## La règle exacte à écrire

> Une rivale sur quatre est un fossile, tiré au sort dans tout le passé de ce monde. Il aide à
> faire tomber une case, mais ne peut pas s'y copier.

`ligue.patch` s'applique aux fichiers de `main` (commit fabb7fc). À `league: 0`, le monde reste
identique à celui d'aujourd'hui, case par case, en TypeScript et en GLSL (portées 1, 3 et 12). À
0,25, la version TypeScript donne le même monde que la référence Rust. Dans `main.ts`, il reste à
donner les fossiles au monde, à la fin de `keepEra` et après un `load` :

```ts
const past = new Float32Array(eras.length * FIGHTERS * STRIDE);
eras.forEach((e, i) => past.set(e.fighters, i * FIGHTERS * STRIDE));
world.remember(past);
```

Avec la ligue, le tableau du site jouerait ses matchs avec les fossiles mêmes qui ont servi à
entraîner le monde. L'étude utilisait d'autres combattants des mêmes époques : c'est plus juste.

## Les figures qui comptent

1. **« Battre hier, pas avant-hier »** : victoires selon l'ancienneté de l'adversaire, pour le
   seul monde du site. Une courbe, sa bande d'incertitude, la ligne des 50 %. `courbes.json`,
   `conditions` → `aucune-q0-p3-m1` → `selon_anciennete` ([moyenne, bas, haut] pour 1, 2, 3…
   époques). À annoncer comme explorée. Ne pas y opposer la courbe de la ligue sans montrer
   aussi `repliques`, où l'écart ne se confirme pas.
2. **« La ligue aide, le passé n'y est pour rien »** : trois petits graphiques, un point et son
   intervalle par condition. `ligue.json`, `conditions[].mesures` et `valeurs`.
3. **« L'attaquante »** : un point par lâcher, plus grande part du monde atteinte.
   `reveil.json`, `attaquantes[].points` ([victoires, pic, part finale, âge]).
4. **« Tout se joue au début »** : victoires contre le premier jour, avec un trait à 89 % pour
   ce qu'un réseau peut atteindre. `courbes.json`, `contre_premier_jour` ; `ligue.json`,
   `repere`.
5. **« Les deux curseurs »** : grille portée × mutations, colorée par le score de l'attaquante.
   `lois.json`, `cases`.

## Phrases du site à corriger

Relues sur `main` au commit fabb7fc. Le verdict à la 24e époque et le paragraphe sur AlphaStar
y sont déjà corrigés.

| Où | Phrase actuelle | Ce que disent les mesures | Proposition |
| --- | --- | --- | --- |
| `etude/index.html` | « Contre des ancêtres vieux d'environ 4 500 générations, il perd un peu plus souvent qu'il ne gagne. Avec un quart de fossiles parmi les adversaires, il fond moins, et ne s'inverse pas. » | Vrai dans la série principale, non confirmé dans les mondes du jury ni dans les mondes longs | « Contre des ancêtres vieux de quelques milliers de générations, il en reste peu. Les fossiles semblaient freiner cette perte ; dans d'autres mondes, l'effet ne s'est pas confirmé. » |
| `index.html`, « Pourquoi la question compte » | « un autre envahir un tiers du monde » | Possible mais rare : 5 réveils sur 192 dépassent un tiers, même un instant | « Le meilleur duelliste d'une époque s'éteint le plus souvent en quelques centaines de générations. Environ un sur huit reprend un dixième du monde. » |
| Même paragraphe | « gagner ses duels et gagner du terrain sont deux choses différentes » | Juste sur le fond, trop tranché : corrélation 0,25 (0,10 à 0,39) | « gagner ses duels aide à gagner du terrain, mais ne suffit pas » |
| `index.html`, les trois parts ; `etude/index.html`, « Il explique 55 % de ces écarts » | Des pourcentages sans leur taille | Ce sont les parts d'un écart de 3,3 points autour de 50 % | Ajouter : « Ces parts se partagent un petit écart : deux époques sont le plus souvent presque à égalité. » |
| `README.md` | « La portée des attaques décide de presque tout » | Les mutations pèsent plus dans toutes les mesures du tableau ci-dessus | « La portée change le dessin du monde ; les mutations décident surtout de sa diversité et de sa résistance. » |
| `README.md` | « Sur six mondes […] les cycles pesaient de 36 à 58 % et le progrès de 0 à 30 % » | Compatible, remplacé par mieux | « Sur 24 mondes de 24 époques, les cycles pèsent 55 % en moyenne, les hauts et bas 34 %, le progrès 11 %. » |

Les versions anglaises (`en/`) disent la même chose et demandent les mêmes corrections.

Vérifiées et justes : « Portée 12. Dans un monde aussi petit, un seul empire prend presque
tout », et « presque un pile ou face » contre le premier jour.

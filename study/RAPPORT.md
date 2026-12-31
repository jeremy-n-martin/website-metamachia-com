# Faut-il garder ses ancêtres comme adversaires ?

Étude faite pour metamachia.com le 31 décembre 2026. Plan figé d'avance : `PLAN.md`.
Programme : `src/`, chiffres : `results/`.

## En une phrase

Garder des fossiles parmi les adversaires aide vraiment, mais pas parce qu'ils viennent du
passé : des vivantes tirées au loin font aussi bien, et résistent même un peu mieux à une
attaquante.

## La question

Le site demande si des réseaux qui s'entraînent les uns contre les autres progressent ou
tournent en rond. Il cite la ligue d'AlphaStar, où les anciennes versions restent parmi les
adversaires, sans l'avoir essayée ici. Nous l'avons essayée.

## La méthode, en bref

- **Le monde du site, plus vite.** Un programme Rust refait `src/world.ts`. Avec le même
  hasard, il donne le même monde à l'octet près : 1 920, 1 600 et 1 920 cases identiques
  sur autant, après 400 générations, à trois réglages. La version rapide (simple
  précision, tanh approchée) s'écarte du duel du site de 0,00000004 en médiane et de
  0,0001 au pire sur 20 000 duels, sans jamais changer de vainqueur.
- **La règle de la ligue.** Chacune des huit rivales est, avec la probabilité q, un fossile
  tiré au sort dans tout le passé du monde. Il compte pour faire tomber la case, mais ne
  peut pas s'y copier.
- **Les témoins.** La même place occupée par une vivante tirée n'importe où, par un réseau
  tiré au hasard, ou par personne.
- **Le jury.** 24 mondes à part, que les mondes jugés n'ont jamais rencontrés.
- 24 mondes de 65 536 cases par condition, 5 520 générations. L'incertitude est calculée
  entre mondes, pas entre duels.

## Résultats du plan : la ligue

Moyennes sur 24 mondes, q = 0,25. 50 % veut dire égalité.

| | Monde du site | Ligue | Vivantes lointaines | Réseaux au hasard | Place vide |
| --- | --- | --- | --- | --- | --- |
| Victoires contre la pire époque de son passé | 47,1 % | 49,6 % | 49,8 % | 49,8 % | 47,7 % |
| Victoires contre des inconnues (jury) | 49,3 % | 50,5 % | 50,7 % | 51,0 % | 49,1 % |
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
| Attaquante : ligue − vivantes lointaines | +0,04 | 0,01 à 0,07 | écart réel et petit, **en défaveur de la ligue** |

« La ligue marche » : oui pour l'oubli et la résistance, un peu pour les inconnues. « C'est
grâce au passé » : non. Laisser la place vide ne donne presque rien ; c'est donc bien la
présence d'adversaires venus d'ailleurs qui compte, plus que leur âge.

À q = 0,5 (secondaire, intervalles à 95 %), même réponse. La ligue gagne 3,4 points contre
la pire époque et baisse l'attaquante de 0,24 ; les vivantes lointaines font 3,4 points et
0,29. Une seule chose revient en propre au passé : contre son passé *moyen*, la ligue
gagne 52,6 % de ses duels, 1,4 point de plus que les vivantes lointaines (1,1 à 1,7).
C'est attendu, puisqu'elle s'y entraîne, et cela ne se retrouve pas contre des inconnues.

## Ce monde progresse-t-il ?

À peine. Après 5 520 générations, le monde du site gagne :

- 55,6 % (54,3 à 56,8) de ses duels contre son premier jour ;
- 55,5 % (54,3 à 56,7) contre des réseaux tirés au hasard ;
- 51,4 % (50,8 à 52,1) contre son passé moyen.

Il y avait pourtant de la place : un réseau du même format, optimisé directement contre des
réseaux tirés au hasard, en bat 78 % qu'il n'a jamais vus (huit essais, de 76 à 80 %).

Les parts, sur l'ensemble des 24 mondes : manège 55 % (52 à 59), hauts et bas 34 % (30 à
38), progrès 11 % (7 à 16). Mais ce sont des parts d'une petite chose : l'écart typique
entre deux époques est de 3,3 points de victoire autour de 50 %.

Avec la ligue, la part du progrès monte à 32 %. Ce chiffre ne prouve rien : la ligue
sélectionne justement ce qui bat le passé. Et les vivantes lointaines donnent 33 %.

## Surprises

1. Des adversaires tirés au hasard, qui ne savent rien faire, aident autant contre l'oubli
   que les fossiles.
2. La ligue rend le monde un peu *moins* bon contre des réseaux au hasard (54,0 % au lieu
   de 55,5 % ; à q = 0,5, écart de −1,9 point, 95 % : −3,2 à −0,7).
3. Le verdict du site à la dixième époque ne tient pas (voir plus bas).

## Ce que l'étude ne montre pas

- Rien sur AlphaStar ni sur les grands modèles : ici un réseau a 52 poids, apprend par
  sélection et mutation, et joue à un jeu sans meilleur coup. AlphaStar apprend par
  gradient et choisit ses anciens adversaires selon leur difficulté ; notre ligue tire au
  sort.
- Pas le mécanisme. Les mondes qui résistent mieux ont plus de lignées, mais à condition
  égale le nombre de lignées ne prédit pas la résistance.
- Une attaquante trouvée est un minimum : une meilleure recherche ferait peut-être plus.
- Le monde simulé n'a ni murs ni titre gravé, et compte 65 536 cases.

## Exploré après le plan : le verdict à la dixième époque

Le site rend son verdict à 10 époques, avec 64 combattants par époque. Nous avons refait ce
calcul quatre fois par monde, avec quatre groupes différents de 64 habitants, sur les 24
mondes ordinaires de l'étude (`results/site.json`).

| | À 10 époques | À 24 époques |
| --- | --- | --- |
| Deux groupes de 64 donnent le même verdict | 41 % (33 à 51) | 69 % (56 à 81) |
| Ce que donnerait la chance | 25 % | 55 % |
| Même verdict qu'à la fin, avec 256 combattants | 22 % (12 à 32) | 78 % (68 à 88) |
| Verdict « il progresse » | 27 % des cas | jamais |

À 10 époques, le verdict change donc plus souvent qu'à son tour, et « il progresse » n'a
jamais tenu jusqu'à la 24e. Deux raisons : trop peu de combattants, et surtout un monde
encore jeune, dont les premières époques sont bien plus faibles que les suivantes.

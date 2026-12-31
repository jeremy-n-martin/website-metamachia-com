# Plan de l'étude

Figé avant les mondes de l'étude proprement dite. Les pilotes qui ont servi à choisir
les tailles portent les graines 1 à 6, 101 à 104 et 201 à 203 ; aucune n'est réutilisée.

## Question

Le monde de metamachia.com ne connaît que le présent : une case n'affronte que des
vivantes. AlphaStar gardait ses anciennes versions parmi les adversaires. Si l'on fait
pareil ici, les populations oublient-elles moins, deviennent-elles plus fortes contre
des inconnues, plus difficiles à exploiter ? Et si oui, est-ce bien grâce au passé ?

## La règle de la ligue

> À chaque défi, une rivale sur quatre est un fossile, tiré au sort dans tout le passé
> de ce monde. Il compte pour faire tomber la case, mais il ne peut pas s'y copier.

Précisément : chacune des huit places de rivale est, avec la probabilité q, occupée par
un fossile (époque tirée uniformément, puis combattant de cette époque) au lieu de la
voisine. Son score s'ajoute à la poussée collective, comparée au même seuil. La case est
prise par la meilleure des voisines vivantes *à condition que l'une d'elles la batte* ;
sinon elle tient. Un fossile est donc un adversaire, jamais un parent. Les fossiles
sont ceux que garde le site : 64 cases tirées au sort toutes les 240 générations, dès la
génération 0.

## Témoins

Remplacer des voisines change aussi la guerre, passé ou pas. Quatre invitées possibles,
même probabilité q, même règle « adversaire mais pas parent » :

| Nom | Qui occupe la place | Ce que le témoin isole |
| --- | --- | --- |
| `aucune` | (q = 0) | le monde du site |
| `passe` | un fossile du même monde | la ligue |
| `vivante` | une case vivante, n'importe où | des adversaires lointains, sans le passé |
| `hasard` | un réseau tiré au hasard, jeu fixe | des adversaires fixes et étrangers |
| `vide` | personne, score 0 | seulement moins de voisines |

## Conditions

Monde de 256 × 256 cases sans mur, bords recollés, réglages du site (portée 3, seuil
0,07, mutation 0,00007, force 0,6), 24 époques espacées de 240 générations, soit 5 520
générations : la frise du site quand elle est pleine pour la première fois.

- **A. La ligue** (confirmatoire). `aucune` ; `passe`, `vivante`, `hasard`, `vide` à
  q = 0,25 ; `passe` et `vivante` à q = 0,5. 24 mondes chacune, graines 1001 à 1024, le
  même premier jour pour une même graine.
- **Jury.** 8 mondes à part de chacune des conditions `aucune`, `passe` 0,25 et
  `vivante` 0,25, graines 9001 à 9008, avec leurs attaquantes. Il ne sert qu'à juger.
- **B. Les lois.** Portée 1, 2, 3, 4, 6, 8, 12 × mutation ÷8, ×1, ×8, ×32, sans ligue,
  4 mondes par case, graines 3001 à 3004. Descriptif.
- **C. Le temps long.** `aucune`, `passe` 0,25, `vivante` 0,25, époques espacées de 960
  générations (22 080 en tout), 8 mondes, graines 4001 à 4008. Secondaire.
- **D. Le réveil.** `aucune`, `passe` 0,25, `vivante` 0,25, 8 mondes, graines 5001 à
  5008 : le champion de chacune des 24 époques est semé comme sur le site et suivi 480
  générations ; témoin, un habitant du présent tiré au hasard. Secondaire.

Si la machine est trop chargée, B, C et D peuvent être réduits, pas A ; toute réduction
sera dite.

## Mesures

L'unité de répétition est le monde. Une victoire compte 1, une défaite 0 : 50 % veut
dire égalité.

1. **Oubli** : % de victoires de la population finale contre la pire époque de son passé.
   Le tournoi est joué deux fois par des combattants différents ; la pire époque est
   choisie sur l'un et mesurée sur l'autre, sinon le hasard du tirage en fabrique une.
2. **Force contre des inconnues** : % de victoires contre les populations finales du
   jury, à poids égal entre ses trois conditions. C'est la mesure non circulaire : une
   population de la ligue s'entraîne contre son passé, pas contre le jury.
3. **Exploitabilité** : score moyen (−1 à 1) d'une attaquante de 52 poids optimisée
   (MA-ES, 24 candidates × 400 générations, meilleure de 3 essais) contre 512 habitants,
   mesuré contre 512 autres. Plus c'est bas, mieux la population résiste.

Secondaires : victoires contre le passé moyen, contre le premier jour, contre 4 096
réseaux au hasard, contre les attaquantes du jury ; pente et énergies des trois parts de
`explain`, croisées entre deux tournois pour retirer le hasard du tirage ; nombre
efficace de lignées fondatrices ; part des duels presque nuls.

Le tableau du site (progrès, hauts et bas, manège) est **circulaire** pour juger la
ligue : ses mondes sont sélectionnés contre leur passé, donc le « progrès » doit monter.
Il est rapporté, mais ne décide de rien. Les parts sont calculées sur les énergies
moyennes de tous les mondes, et données avec l'amplitude en points de victoire.

## Ce qui comptera comme oui ou non

Six comparaisons, à q = 0,25 : `passe` − `aucune` et `passe` − `vivante`, pour chacune
des trois mesures principales. Écarts appariés par graine, intervalle à 99 % (six
comparaisons, donc environ 5 % de risque en tout) par rééchantillonnage des mondes.

- Seuils d'intérêt fixés d'avance : 2 points de victoires (mesures 1 et 2), 0,05 de
  score (mesure 3).
- **Oui** : l'intervalle exclut 0 du bon côté et l'écart moyen dépasse le seuil.
- **Effet réel mais petit** : l'intervalle exclut 0, l'écart est sous le seuil.
- **Non** : l'intervalle est tout entier en deçà du seuil et contient 0.
- **Indécis** : tout le reste.

« La ligue marche » demande un oui contre `aucune`. « C'est grâce au passé » demande en
plus un oui contre `vivante`.

## Ce que les pilotes laissaient attendre

À dire pour ne pas faire passer une confirmation pour une découverte. En 128 × 128 (6
mondes) et 256 × 256 (4 mondes) : la ligue baisse nettement l'exploitabilité, mais des
vivantes lointaines la baissent au moins autant ; tous les écarts entre époques sont
petits (quelques points autour de 50 %) dans les grands mondes ; les gains contre des
inconnues sont faibles partout.

## Écarts au plan

- Aucune condition n'a été réduite. L'ordre des calculs a changé (une seule file au lieu de lots),
  et des mondes interrompus ont été recommencés depuis leur graine, sans effet sur le résultat.
- Le plan classait « indécis » un effet significatif dans le mauvais sens. L'analyse l'appelle
  « contraire » : c'est le cas de l'attaquante, ligue contre vivantes lointaines.
- Ajouts décidés après avoir vu des résultats : `explore.txt`, `courbes.json`, `site.json`, les
  attaquantes de `reveil.json`. Ils sont annoncés comme tels dans le rapport.

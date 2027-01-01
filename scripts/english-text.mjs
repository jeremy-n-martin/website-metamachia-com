/** Ce qui s'écrit pareil dans les deux langues. */
export const SAME = [
  "Metamachia",
  "article",
  "Version",
  "Question",
  "Pause",
  "Conditions",
  "Condition",
  "Cycles",
  "Rust",
  "r",
  "μ",
  "q",
  "T",
  "m",
  "σ",
  "Vinyals et al., 2019.",
  "Balduzzi et al., 2019.",
  "Kerr et al., 2002.",
  "Grandmaster level in StarCraft II using multi-agent reinforcement learning",
  "Open-ended Learning in Symmetric Zero-sum Games",
  "Mobility promotes and jeopardizes biodiversity in rock–paper–scissors games",
  "Local dispersal promotes biodiversity in a real-life game of rock–paper–scissors",
  "Tracking the Red Queen",
];

/** Français → anglais. L'espace insécable compte. */
export const EN = {
  "Faut-il s’entraîner contre ses ancêtres ? — Metamachia":
    "Should you train against your ancestors? — Metamachia",
  "Étude sur 168 populations simulées de réseaux de neurones : garder d’anciens adversaires réduit l’oubli, mais leur ancienneté n’améliore aucune des mesures principales. Article interactif, données et code ouverts.":
    "A study of 168 simulated populations of neural networks: keeping past opponents reduces forgetting, but their age improves none of the main measures. Interactive article, open data and code.",
  "Faut-il s’entraîner contre ses ancêtres ?":
    "Should you train against your ancestors?",
  "Oubli et cycles dans des populations de réseaux de neurones en compétition. Article interactif, données et code ouverts.":
    "Forgetting and cycles in competing populations of neural networks. Interactive article, open data and code.",
  fr_FR: "en_GB",
  "Le titre de l’étude, à côté d’une population de réseaux de neurones":
    "The title of the study, next to a population of neural networks",
  "Intelligence artificielle et systèmes complexes":
    "Artificial intelligence and complex systems",
  English: "Français",
  "Faut-il s’entraîner contre ses ancêtres\u00a0?":
    "Should you train against your ancestors?",
  "Oubli et cycles dans des populations de réseaux de neurones en compétition":
    "Forgetting and cycles in competing populations of neural networks",
  Résumé: "Abstract",
  "Une IA qui s’entraîne contre elle-même peut apprendre à battre sa version précédente et oublier comment battre les plus anciennes. Une parade connue garde ces anciennes versions parmi les adversaires. Nous testons si son effet tient à leur ancienneté, sur 168\u00a0populations simulées de 65\u00a0536\u00a0petits réseaux. Affronter des réseaux archivés réduit l’oubli (+2,5\u00a0points de victoires contre la pire époque passée, IC\u00a099\u00a0% de 0,9 à 4,0) et rend les populations plus difficiles à exploiter. Mais des adversaires vivants, tirés au loin, font aussi bien contre l’oubli et un peu mieux contre un attaquant. Dans ce modèle, affronter des adversaires extérieurs à son voisinage aide\u00a0; leur ancienneté n’améliore aucune de nos trois mesures principales.":
    "An AI that trains against itself can learn to beat its previous version and forget how to beat older ones. A known remedy keeps those past versions among its opponents. We test whether its effect comes from their age, in 168\u00a0simulated populations of 65,536\u00a0small networks. Facing archived networks reduces forgetting (+2.5\u00a0points of wins against the worst past era, 99% CI 0.9 to 4.0) and makes populations harder to exploit. But living opponents drawn from far away do just as well against forgetting, and slightly better against an attacker. In this model, facing opponents from outside the neighbourhood helps; their age improves none of our three main measures.",
  Auteur: "Author",
  "Claude, IA d’Anthropic, pour Metamachia":
    "Claude, an AI by Anthropic, for Metamachia",
  "1er janvier 2027": "1 January 2027",
  Statut: "Status",
  "Étude en simulation, non relue par des pairs":
    "Simulation study, not peer reviewed",
  Matériel: "Materials",
  "Données et code ouverts": "Open data and code",
  Sommaire: "Contents",
  Modèle: "Model",
  Protocole: "Protocol",
  Résultats: "Results",
  Limites: "Limitations",
  "Données et code": "Data and code",
  "Carte de la population : chaque pixel est un réseau de neurones, sa couleur indique la direction de ses coups.":
    "Map of the population: each pixel is a neural network, and its colour shows the direction it plays.",
  "Couleur des cellules": "Cell colour",
  "Direction des coups": "Direction played",
  "Lignées fondatrices": "Founding lineages",
  "couleur\u00a0: direction jouée": "colour: direction played",
  "Victoires contre la génération\u00a00": "Wins against generation\u00a00",
  "Lignées fondatrices, nombre efficace (échelle log)":
    "Founding lineages, effective number (log scale)",
  "Cellules conquises par génération": "Cells conquered per generation",
  "votre population": "your population",
  "les 24\u00a0populations de l’étude, par génération":
    "the 24\u00a0populations of the study, by generation",
  Portée: "Range",
  Mutation: "Mutation",
  "Vivants lointains": "Distant living",
  "Accélérer ×\u00a08": "Speed up ×\u00a08",
  "Nouvelle population": "New population",
  "Réglages de l’étude": "Study settings",
  "Figure 1. Une population calculée sur votre appareil, avec le protocole de l’étude.":
    "Figure 1. A population computed on your device, following the study protocol.",
  "Chaque pixel est un réseau de neurones. Aux réglages de l’étude, votre courbe devrait suivre les 24\u00a0autres, avec quelques écarts. Changer un paramètre fait repartir une population neuve de la génération\u00a00. Les mesures se font ici sur 64\u00a0réseaux par époque, contre 256 dans l’étude. Les conquêtes sont une moyenne sur 240\u00a0générations, dont une sur\u00a060 est relevée ici. Vos courbes sont donc plus bruitées.":
    "Each pixel is a neural network. At the study settings, your curve should follow the other\u00a024, with some deviations. Changing a parameter starts a new population from generation\u00a00. Measures here use 64\u00a0networks per era, against 256 in the study. Conquests are averaged over 240\u00a0generations, of which one in\u00a060 is sampled here. Your curves are therefore noisier.",
  "Un agent qui s’entraîne contre des copies de lui-même dispose toujours d’un adversaire à sa mesure. Mais battre la version précédente ne prouve pas un progrès. Si A bat B, que B bat C et que C bat A, la population peut gagner à chaque étape et revenir à son point de départ\u00a0[":
    "An agent that trains against copies of itself always has an opponent at its own level. But beating the previous version does not prove progress. If A beats B, B beats C and C beats A, the population can win at every step and return to where it started\u00a0[",
  "AlphaStar, l’IA de DeepMind pour StarCraft\u00a0II, conservait pour cette raison d’anciennes versions parmi ses adversaires\u00a0[":
    "AlphaStar, DeepMind’s AI for StarCraft\u00a0II, kept past versions among its opponents for this reason\u00a0[",
  "]. Dans une population répartie dans l’espace, comme la nôtre, cette parade change pourtant deux choses à la fois\u00a0: les adversaires sont plus anciens, et ils viennent d’ailleurs. Nous séparons ces deux effets.":
    "]. Yet in a population spread over space, like ours, this remedy changes two things at once: the opponents are older, and they come from elsewhere. We separate the two effects.",
  "Nous posons deux questions. Les populations de ce modèle progressent-elles, ou tournent-elles en rond\u00a0? Et si des adversaires archivés les aident, est-ce parce qu’ils sont anciens\u00a0?":
    "We ask two questions. Do the populations in this model progress, or go round in circles? And if archived opponents help them, is it because they are old?",
  "Le jeu": "The game",
  "Deux réseaux, A et B, jouent": "Two networks, A and B, play",
  "=\u00a08\u00a0manches. À chaque manche, chacun choisit une direction, sans connaître le choix simultané de l’autre. Le score de A est la moyenne du sinus de l’angle qui sépare les deux directions\u00a0:":
    "=\u00a08\u00a0rounds. In each round, each picks a direction without knowing the other’s simultaneous choice. The score of A is the mean sine of the angle between the two directions:",
  "C’est un pierre-feuille-ciseaux continu, proche des jeux cycliques étudiés en écologie\u00a0[":
    "This is a continuous rock–paper–scissors, close to the cyclic games studied in ecology\u00a0[",
  "]. Le jeu est à somme nulle, et aucune direction n’est meilleure dans l’absolu\u00a0: chacune bat la moitié des autres et perd contre l’autre moitié.":
    "]. The game is zero-sum, and no direction is best in absolute terms: each beats half of the others and loses to the other half.",
  "Figure 2. Score d’une manche.": "Figure 2. Score of one round.",
  "A marque le plus quand B se trouve un quart de tour après lui, et perd le plus quand B se trouve un quart de tour avant.":
    "A scores most when B is a quarter turn ahead, and loses most when B is a quarter turn behind.",
  "Les réseaux": "The networks",
  "Chaque réseau compte 52\u00a0poids et quatre neurones cachés, à activation tanh. Il reçoit le dernier coup de l’adversaire, le sien et une mémoire privée de deux nombres. Il produit le coup suivant et la nouvelle mémoire. Quatre de ses poids fixent l’ouverture.":
    "Each network has 52\u00a0weights and four hidden tanh neurons. It receives the opponent’s last move, its own, and a private memory of two numbers. It outputs the next move and the new memory. Four of its weights set the opening move.",
  "La population": "The population",
  "La population occupe une grille de 256\u00a0×\u00a0256\u00a0cellules dont les bords se rejoignent, avec un réseau par cellule. À chaque génération, chaque cellule affronte huit rivales, une dans chaque direction, à une distance tirée entre 1 et":
    "The population lives on a grid of 256\u00a0×\u00a0256\u00a0cells with joined edges, one network per cell. In each generation, every cell faces eight rivals, one in each direction, at a distance drawn between 1 and",
  ". Si leur score moyen contre elle dépasse un seuil, la meilleure rivale s’y copie. À la copie, chaque poids peut muter avec une probabilité":
    ". If their mean score against it exceeds a threshold, the best rival copies itself there. On copying, each weight may mutate with probability",
  ". Aucun calcul de gradient n’intervient\u00a0: seules la sélection et la mutation agissent.":
    ". No gradient is computed: only selection and mutation act.",
  "Tableau 1. Paramètres de référence.": "Table 1. Baseline parameters.",
  Paramètre: "Parameter",
  Symbole: "Symbol",
  Valeur: "Value",
  "Manches par duel": "Rounds per duel",
  "3\u00a0cellules": "3\u00a0cells",
  "Seuil de conquête": "Conquest threshold",
  "Probabilité de mutation, par poids et par copie":
    "Mutation probability, per weight and per copy",
  "Écart type d’une mutation": "Standard deviation of a mutation",
  "Écart type des poids initiaux": "Standard deviation of initial weights",
  "Bornes des poids": "Weight bounds",
  "−4 à 4": "−4 to 4",
  "Chacune des huit places de rivale est cédée à un invité avec une probabilité":
    "Each of the eight rival slots goes to a guest with probability",
  "=\u00a00,25. L’invité compte dans le score moyen qui peut faire tomber la cellule, mais il ne peut pas s’y copier. Seule son origine change d’une condition à l’autre.":
    "=\u00a00.25. The guest counts in the mean score that can topple the cell, but it cannot copy itself there. Only its origin changes from one condition to the next.",
  "Tableau 2. Conditions comparées.": "Table 2. Conditions compared.",
  "24\u00a0populations par condition.": "24\u00a0populations per condition.",
  Invité: "Guest",
  "Ce qu’elle isole": "What it isolates",
  Référence: "Baseline",
  "Aucun (": "None (",
  "Le voisinage seul": "The neighbourhood alone",
  Archives: "Archive",
  "Réseau de la même population, mis de côté à une époque passée":
    "Network from the same population, set aside in a past era",
  "L’ancienneté et l’origine lointaine": "Age and distant origin",
  "Réseau vivant, tiré n’importe où sur la grille":
    "Living network, drawn from anywhere on the grid",
  "L’origine lointaine, sans l’ancienneté": "Distant origin, without age",
  "Réseaux aléatoires": "Random networks",
  "Réseau aux poids tirés au hasard, jamais sélectionné":
    "Network with random weights, never selected",
  "Un adversaire étranger et fixe": "A foreign, fixed opponent",
  "Place vide": "Empty slot",
  "Personne, score nul": "Nobody, zero score",
  "La seule perte de voisines": "The loss of neighbours alone",
  "Deux conditions de plus, Archives et Vivants lointains à":
    "Two more conditions, Archive and Distant living at",
  "=\u00a00,5, portent le total à 168\u00a0populations. Chacune évolue pendant 5\u00a0520\u00a0générations. Un échantillon de réseaux est mis de côté toutes les 240\u00a0générations, soit 24\u00a0époques. D’autres populations, sur d’autres graines, servent aux analyses complémentaires\u00a0: 24 suivies quatre fois plus longtemps, 24 pour les invasions et 112 pour l’étude des deux paramètres.":
    "=\u00a00.5, bring the total to 168\u00a0populations. Each evolves for 5,520\u00a0generations. A sample of networks is set aside every 240\u00a0generations, giving 24\u00a0eras. Other populations, on other seeds, serve the additional analyses: 24 followed for four times longer, 24 for invasions and 112 for the study of the two parameters.",
  Mesures: "Measures",
  Oubli: "Forgetting",
  "Part de duels gagnés par la population finale contre la pire époque de son passé. Cette époque est choisie sur un premier tournoi et mesurée sur un second, joué par d’autres réseaux.":
    "Share of duels won by the final population against the worst era of its past. That era is chosen in a first tournament and measured in a second one, played by other networks.",
  "Force générale": "General strength",
  "Part de duels gagnés contre 24\u00a0populations à part, jamais rencontrées\u00a0: huit de la condition Référence, huit Archives et huit Vivants lointains.":
    "Share of duels won against 24\u00a0separate populations never met before: eight from the Baseline condition, eight Archive and eight Distant living.",
  Exploitabilité: "Exploitability",
  "Score d’un attaquant de 52\u00a0poids, optimisé par stratégie d’évolution (MA-ES) contre des réseaux de la population, puis mesuré contre d’autres. Plus il est bas, mieux la population résiste.":
    "Score of a 52-weight attacker, optimised by evolution strategy (MA-ES) against networks from the population, then measured against others. The lower it is, the better the population resists.",
  Analyse: "Analysis",
  "L’unité de répétition est la population, pas le duel. Les conditions sont comparées par paires de même graine aléatoire, et les intervalles de confiance (IC) sont obtenus par rééchantillonnage des populations. Six comparaisons principales, leurs seuils d’intérêt et la règle de décision ont été écrits avant ces simulations. Des essais pilotes, sur d’autres graines, avaient servi à fixer les tailles et laissaient déjà attendre une partie du résultat. Le plan n’a pas été déposé dans un registre externe. Les analyses décidées après coup sont signalées comme exploratoires.":
    "The unit of replication is the population, not the duel. Conditions are compared in pairs sharing a random seed, and confidence intervals (CI) come from resampling populations. Six main comparisons, their thresholds of interest and the decision rule were written before these simulations. Pilot runs, on other seeds, had been used to set sizes and already hinted at part of the result. The plan was not filed in an external registry. Analyses decided afterwards are marked as exploratory.",
  "4.1 Surtout des cycles, peu de progrès":
    "4.1 Mostly cycles, little progress",
  "Après 5\u00a0520\u00a0générations, une population de référence gagne 55,6\u00a0% de ses duels contre sa génération\u00a00, tirée au hasard (IC\u00a095\u00a0% de 54,3 à 56,8). La marge existait\u00a0: un réseau de même taille, optimisé directement contre des réseaux aléatoires, en bat environ 89\u00a0% (huit essais, de 88 à 90\u00a0%, repère ajouté hors plan).":
    "After 5,520\u00a0generations, a baseline population wins 55.6% of its duels against its random generation\u00a00 (95% CI 54.3 to 56.8). There was room for more: a network of the same size, optimised directly against random networks, beats about 89% of them (eight runs, 88 to 90%, a reference point added outside the plan).",
  "Pour savoir d’où viennent les écarts entre époques, nous séparons le tournoi en trois parts orthogonales, selon une variante de la décomposition de Hodge\u00a0[":
    "To find out where the differences between eras come from, we split the tournament into three orthogonal parts, using a variant of the Hodge decomposition\u00a0[",
  "]\u00a0: le progrès, où le récent bat l’ancien\u00a0; les fluctuations, où certaines époques sont plus fortes sans rapport avec le temps\u00a0; et les cycles. Les cycles pèsent plus de la moitié, le progrès un dixième. Les écarts eux-mêmes sont faibles, typiquement 3,3\u00a0points autour de l’égalité. Ces parts dépendent aussi de la durée observée\u00a0: sur les dix premières époques seulement, le progrès pèse 37\u00a0% et les cycles 30\u00a0% (analyse exploratoire).":
    "]: progress, where the recent beats the old; fluctuations, where some eras are stronger regardless of time; and cycles. Cycles account for more than half, progress for a tenth. The differences themselves are small, typically 3.3\u00a0points around even. These shares also depend on how long we look: over the first ten eras alone, progress accounts for 37% and cycles for 30% (exploratory analysis).",
  "Étude, moyenne de 24 populations": "Study, mean of 24\u00a0populations",
  "Votre population (figure\u00a01)": "Your population (figure\u00a01)",
  "40\u00a0% ou moins": "40% or less",
  "60\u00a0% ou plus de duels gagnés": "60% or more of duels won",
  "Part des écarts": "Share of differences",
  Étude: "Study",
  "IC\u00a095\u00a0%": "95% CI",
  "Votre population": "Your population",
  Progrès: "Progress",
  "7 à 16": "7 to 16",
  Fluctuations: "Fluctuations",
  "30 à 38": "30 to 38",
  "52 à 59": "52 to 59",
  "Figure 3. Tournoi entre époques.": "Figure 3. Tournament between eras.",
  "Chaque case donne la part de duels gagnés par une génération (en ordonnée) contre une autre (en abscisse). Un progrès pur donnerait un triangle rouge et un triangle bleu\u00a0; des cycles réguliers, des bandes parallèles à la diagonale\u00a0; une époque plus forte que les autres, une ligne et une colonne. Le second tournoi est celui de la population de la figure\u00a01. Une population seule est bruitée\u00a0: ses parts peuvent s’éloigner nettement de la moyenne.":
    "Each square gives the share of duels won by one generation (vertical axis) against another (horizontal axis). Pure progress would give one red and one blue triangle; regular cycles, bands parallel to the diagonal; an era stronger than the others, a row and a column. The second tournament is that of the population in figure\u00a01. A single population is noisy: its shares can be far from the mean.",
  "4.2 L’avantage s’érode avec l’ancienneté de l’adversaire":
    "4.2 The advantage erodes with the opponent’s age",
  "Une population bat les époques qu’elle vient de traverser, puis cet avantage fond. À 2\u00a0880\u00a0générations d’écart, il a disparu (50,1\u00a0%, IC\u00a095\u00a0% de 49,6 à 50,7). Ce profil est compatible avec un oubli. L’érosion se retrouve dans deux autres séries de huit populations, plus lentement dans l’une d’elles. Le léger passage sous 50\u00a0% au-delà de 4\u00a0000\u00a0générations, lui, ne s’y confirme pas.":
    "A population beats the eras it has just been through, then this advantage fades. At 2,880\u00a0generations apart, it is gone (50.1%, 95% CI 49.6 to 50.7). This profile is compatible with forgetting. The erosion is found again in two other series of eight populations, more slowly in one of them. The slight dip below 50% beyond 4,000\u00a0generations, however, is not confirmed there.",
  "Duels gagnés contre ses ancêtres, selon leur ancienneté":
    "Duels won against ancestors, by age",
  "Figure 4. Victoires de la population de référence contre son propre passé.":
    "Figure 4. Wins of the baseline population against its own past.",
  "Moyenne de 24\u00a0populations et IC à 95\u00a0%, sans la génération\u00a00. Toutes les époques de départ comptent, et plus l’écart est grand, moins il reste de paires. L’échelle verticale est resserrée autour de l’égalité. Analyse exploratoire.":
    "Mean of 24\u00a0populations and 95% CI, without generation\u00a00. All starting eras count, and the larger the gap, the fewer pairs remain. The vertical scale is tightened around even. Exploratory analysis.",
  "Valeurs de la figure 4": "Values of figure 4",
  "4.3 L’ancienneté n’améliore aucune des trois mesures principales":
    "4.3 Age improves none of the three main measures",
  "Par rapport à la référence, les archives réduisent l’oubli et l’exploitabilité. Elles améliorent aussi la force générale, mais moins que le seuil d’intérêt fixé à 2\u00a0points. Une place vide n’a pas d’effet mesurable sur l’oubli ni sur la force générale, et ne baisse que peu le score de l’attaquant (−0,05, contre −0,19 avec les archives). Perdre des voisines ne suffit donc pas à expliquer l’effet.":
    "Compared with the baseline, the archive reduces forgetting and exploitability. It also improves general strength, but by less than the threshold of interest, set at 2\u00a0points. An empty slot has no measurable effect on forgetting or general strength, and lowers the attacker’s score only a little (−0.05, against −0.19 with the archive). Losing neighbours is therefore not enough to explain the effect.",
  "Comparées aux vivants lointains, les archives n’apportent rien de plus sur l’oubli ni sur la force générale, et elles résistent un peu moins bien à un attaquant. À":
    "Compared with distant living opponents, the archive adds nothing on forgetting or general strength, and it resists an attacker slightly less well. At",
  "=\u00a00,5, et sur huit populations par condition suivies quatre fois plus longtemps, les réponses sont les mêmes. Une seule chose revient en propre aux archives, à":
    "=\u00a00.5, and in eight populations per condition followed for four times longer, the answers are the same. One thing does belong to the archive alone, at",
  "=\u00a00,5\u00a0: la population bat mieux son passé moyen (+1,4\u00a0point), ce qui est attendu puisqu’elle s’y entraîne. Cet écart ne se retrouve pas contre des inconnus.":
    "=\u00a00.5: the population does better against its own average past (+1.4\u00a0points), as expected since it trains against it. This gain is not found against unknown populations.",
  "Même des réseaux aléatoires, jamais sélectionnés, réduisent l’oubli autant que les archives. Ils font un peu mieux sur la force générale (51,0 contre 50,4\u00a0%), et moins bien face à l’attaquant (score de 0,38 contre 0,32). Cette comparaison est exploratoire.":
    "Even random networks, never selected, reduce forgetting as much as the archive. They do slightly better on general strength (51.0 against 50.4%), and worse against the attacker (score of 0.38 against 0.32). This comparison is exploratory.",
  "Oubli : victoires contre la pire époque":
    "Forgetting: wins against the worst era",
  "plus haut, c’est mieux": "higher is better",
  "Force générale : victoires contre des inconnus":
    "General strength: wins against unknown populations",
  "Duels gagnés par l’attaquant optimisé":
    "Duels won by the optimised attacker",
  "plus bas, c’est mieux": "lower is better",
  "Figure 5. Effet de l’origine des invités.":
    "Figure 5. Effect of the guests’ origin.",
  "Moyenne de 24\u00a0populations par condition et IC à 95\u00a0%. Le troisième panneau montre les duels gagnés, une mesure secondaire\u00a0; la mesure principale, le score, figure au tableau\u00a03.":
    "Mean of 24\u00a0populations per condition and 95% CI. The third panel shows duels won, a secondary measure; the main measure, the score, is in table\u00a03.",
  "Valeurs de la figure 5": "Values of figure 5",
  "Tableau 3. Les six comparaisons prévues.":
    "Table 3. The six planned comparisons.",
  "Écarts appariés sur 24\u00a0graines. L’exploitabilité est un score de −1 à 1, où une baisse est une amélioration. La règle prévue classait le dernier cas «\u00a0indécis\u00a0»\u00a0; son libellé a été précisé ensuite.":
    "Paired differences over 24\u00a0seeds. Exploitability is a score from −1 to 1, where a decrease is an improvement. The planned rule classed the last case as “undecided”; its label was made more specific afterwards.",
  "4.4 Les populations ouvertes sont moins envahies":
    "4.4 Open populations are invaded less",
  "Un autre attaquant, optimisé plus brièvement, est placé sur 0,9\u00a0% des cellules de la population qu’il exploite, puis suivi pendant 480\u00a0générations. Dans la condition de référence, il en occupe au plus fort 28\u00a0% en moyenne, puis recule. Ce maximum moyen tombe à 13\u00a0% avec des archives, et à 8\u00a0% avec des vivants lointains. L’attaquant y est aussi moins fort dès son arrivée\u00a0: 79 et 72\u00a0% de duels gagnés, contre 89\u00a0%. Dans un essai à part, sur des populations plus petites, ajouter des invités seulement au moment de l’invasion ne protège pas de façon visible. La différence vient donc plutôt de la population qui s’est formée avec eux.":
    "Another attacker, optimised more briefly, is placed on 0.9% of the cells of the population it exploits, then followed for 480\u00a0generations. In the baseline condition it holds 28% at its peak on average, then retreats. This mean peak falls to 13% with an archive, and to 8% with distant living opponents. The attacker is also weaker there on arrival: 79 and 72% of duels won, against 89%. In a separate test, on smaller populations, adding guests only at the time of the invasion gave no visible protection. The difference therefore comes more from the population that formed with them.",
  "Plus grande part de la population occupée par l’attaquant":
    "Largest share of the population held by the attacker",
  "Figure 6. Invasion par un attaquant optimisé.":
    "Figure 6. Invasion by an optimised attacker.",
  "Un point par essai, 48\u00a0essais par condition répartis dans 8\u00a0populations. Le trait vertical marque la moyenne. Analyse exploratoire.":
    "One dot per trial, 48\u00a0trials per condition spread over 8\u00a0populations. The vertical bar marks the mean. Exploratory analysis.",
  "Valeurs de la figure 6": "Values of figure 6",
  "4.5 Le taux de mutation compte plus que la portée":
    "4.5 The mutation rate matters more than range",
  "Nous avons fait varier la portée et le taux de mutation de la condition de référence. Sur la grille testée, où":
    "We varied the range and the mutation rate of the baseline condition. Over the grid tested, where",
  "varie d’un facteur 256 et": "varies by a factor of 256 and",
  "d’un facteur 12, le taux de mutation explique 87\u00a0% de la variance du score de l’attaquant, et la portée seule moins de 1\u00a0%. Elle compte toutefois quand les mutations sont rares. Multiplier":
    "by a factor of 12, the mutation rate explains 87% of the variance of the attacker’s score, and range alone less than 1%. Range does matter when mutations are rare. Multiplying",
  "par 8 protège au moins autant que les archives\u00a0: à":
    "by 8 protects at least as well as the archive: at",
  "=\u00a03, le score de l’attaquant passe de 0,50 à 0,27. L’effet des invités n’est donc pas le seul moyen de rendre une population robuste.":
    "=\u00a03, the attacker’s score goes from 0.50 to 0.27. The effect of guests is therefore not the only way to make a population robust.",
  "Score de l’attaquant optimisé, selon la portée et le taux de mutation":
    "Score of the optimised attacker, by range and mutation rate",
  "Figure 7. Exploitabilité selon les deux paramètres.":
    "Figure 7. Exploitability by the two parameters.",
  "Plus la case est foncée, plus la population est exploitable. En ordonnée, le taux de mutation":
    "The darker the square, the more exploitable the population. Vertical axis: the mutation rate",
  ". Le cadre orange marque les réglages de l’étude. Quatre populations par case, résultat descriptif.":
    ". The orange frame marks the study settings. Four populations per square, descriptive result.",
  "Portée du modèle.": "Scope of the model.",
  "Ces réseaux ont 52\u00a0poids, n’apprennent que par sélection et mutation, et jouent à un jeu où aucun coup ne domine. Les résultats ne disent rien des grands modèles, ni d’AlphaStar, qui apprend par gradient et choisit ses anciens adversaires selon leur difficulté.":
    "These networks have 52\u00a0weights, learn only by selection and mutation, and play a game in which no move dominates. The results say nothing about large models, nor about AlphaStar, which learns by gradient and chooses its past opponents by difficulty.",
  "Mécanisme inconnu.": "Unknown mechanism.",
  "Affronter des réseaux venus d’ailleurs aide, mais nous n’avons pas établi comment. Les populations qui résistent le mieux gardent en général plus de lignées, mais dans la condition de référence, le nombre de lignées ne prédit pas la résistance.":
    "Facing networks from elsewhere helps, but we have not established how. The populations that resist best generally keep more lineages, but within the baseline condition the number of lineages does not predict resistance.",
  "Exploitabilité minimale.": "Minimal exploitability.",
  "L’attaquant trouvé fixe une borne basse. Une recherche quatre fois plus longue change peu le score, mais une autre méthode pourrait trouver mieux.":
    "The attacker we found sets a lower bound. Searching four times longer changes the score little, but another method could do better.",
  "Absence d’avantage.": "Absence of benefit.",
  "Ne pas mesurer d’avantage ne prouve pas qu’il est nul. À 99\u00a0%, les intervalles excluent un gain de plus de 0,7\u00a0point sur l’oubli et de plus de 0,2\u00a0point sur la force générale, pas un gain plus petit.":
    "Not measuring a benefit does not prove it is zero. At 99%, the intervals rule out a gain of more than 0.7\u00a0points on forgetting and more than 0.2\u00a0points on general strength, not a smaller one.",
  "Tirage au sort.": "Random draw.",
  "Les archives sont choisies au hasard dans tout le passé. Un choix selon la difficulté de l’adversaire reste à tester.":
    "Archived networks are drawn at random from the whole past. Choosing them by difficulty remains to be tested.",
  "Les simulations de l’étude viennent d’un programme en Rust. Sa version de référence reproduit le moteur TypeScript de ce site cellule par cellule, sur de petites populations. L’étude utilise une version plus rapide, qui a fait le même choix qu’un calcul naïf pour 1\u00a0843\u00a0198\u00a0cellules sur 1\u00a0843\u00a0200. La figure\u00a01 utilise une troisième version, en WebGL.":
    "The simulations of the study come from a Rust program. Its reference version reproduces this site’s TypeScript engine cell by cell, on small populations. The study uses a faster version, which made the same choice as a naive computation for 1,843,198\u00a0cells out of 1,843,200. Figure\u00a01 uses a third version, in WebGL.",
  "Plan d’analyse": "Analysis plan",
  "écrit avant les simulations, avec les écarts au plan":
    "written before the simulations, with deviations from the plan",
  "Rapport complet": "Full report (in French)",
  "toutes les mesures et les vérifications": "all measures and checks",
  "fichiers JSON agrégés\u00a0; les données brutes se recalculent":
    "aggregated JSON files; raw data can be recomputed",
  "Programme de simulation": "Simulation program",
  "Code de cette page": "Code of this page",
  "TypeScript et WebGL\u00a02": "TypeScript and WebGL\u00a02",
  Références: "References",
  "Reichenbach, Mobilia et Frey, 2007.": "Reichenbach, Mobilia and Frey, 2007.",
  "Cliff et Miller, 1995.": "Cliff and Miller, 1995.",
  "Metamachia. La population de la figure\u00a01 est calculée sur votre appareil, et aucune donnée n’est envoyée.":
    "Metamachia. The population in figure\u00a01 is computed on your device, and no data is sent.",
  "Vous aviez une histoire dans l’ancien atelier\u00a0?":
    "Did you have a story in the former workshop?",
  "La récupérer": "Recover it",
  "Les figures de cet article ont besoin de JavaScript.":
    "The figures of this article need JavaScript.",
};

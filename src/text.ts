// Tout ce que le code écrit à l'écran, dans les deux langues de la page.
// Le texte fixe est dans index.html et en/index.html.

/** Le sort d'un double lâché dans le monde. */
export type Fate = {
  age: string;
  one: boolean;
  peak: string;
  wins: string;
  /** Il avait dépassé un dixième du monde ; il l'occupe encore. */
  great: boolean;
  empire: boolean;
  /** Il a nettement reculé depuis son meilleur moment. */
  ebbed: boolean;
  dead: boolean;
  over: boolean;
};
const ofName = (name: string) =>
  /^[aeiouyàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`;

const fr = {
  locale: "fr-FR",
  percent: (v: string) => `${v}\u00a0%`,
  rules:
    "Chaque carré est un réseau de neurones. Sa couleur montre comment il joue. Vaincu, il est remplacé par le meilleur de ses voisins.",
  invite: (time: string, touch: boolean) =>
    `Chaque carré est un réseau de neurones ; sa couleur montre comment il joue. ${touch ? "Touchez" : "Cliquez dans"} le monde pour réveiller un ancêtre de la génération ${time}. Battra-t-il ses descendants ?`,
  forming: "Le monde se forme. Il restera ensuite immobile.",
  still: "Le monde est en pause. Réveiller un ancêtre le relance.",
  eraLabel: (time: string) => `Choisir la génération ${time}`,
  wake: "Réveiller un ancêtre",
  again: "Réessayer ailleurs",
  another: "En réveiller un autre",
  sown: (copies: string, aimed: boolean) =>
    aimed
      ? `du monde. ${copies} copies de lui, semées là où il bat ses voisins.`
      : `du monde. ${copies} copies de lui, contre tous les autres.`,
  alive: (age: string) =>
    `du monde descend de votre ancêtre, ${age} générations après son réveil.`,
  fell: (age: string, peak: string) =>
    `Éteint après ${age} générations. Il a pourtant tenu jusqu’à ${peak} du monde.`,
  died: (age: string, wins: string) =>
    `Éteint après ${age} générations. Il gagnait ${wins} de ses duels contre le présent.`,
  empire: (time: string) =>
    `du monde lui appartient. Venu de la génération ${time}, il s’est refait un empire.`,
  survived: (wins: string) =>
    `du monde : il survit, sans conquérir. Il gagnait ${wins} de ses duels au réveil.`,
  pause: "Pause",
  resume: "Reprendre",
  waiting: (n: number, all: number) =>
    n > 0
      ? `Verdict à la ${all}e époque. Encore ${n > 1 ? n : "une"}. Plus tôt, il changerait d’avis au hasard.`
      : "Le tournoi se joue.",
  teaser: (seconds: number) =>
    `Deviennent-ils meilleurs ? Verdict dans ${
      seconds > 75
        ? "une minute et demie"
        : seconds > 50
          ? "une minute"
          : seconds > 15
            ? `${Math.round(seconds / 10) * 10} secondes`
            : "quelques secondes"
    }`,
  halted: "Deviennent-ils meilleurs ? Relancez le monde pour le savoir",
  verdict: {
    progress: "Il progresse.",
    cycles: "Il tourne en rond.",
    moods: "Il a des hauts et des bas, sans direction.",
    none: "Pas de réponse nette pour l’instant.",
  },
  short: {
    progress: "Verdict provisoire : ce monde progresse",
    cycles: "Verdict provisoire : ce monde tourne en rond",
    moods: "Verdict provisoire : des hauts et des bas, sans direction",
    none: "Verdict provisoire : pas de réponse nette",
  },
  first: (wins: string, even: boolean) =>
    `Aujourd’hui, ce monde gagne ${wins} de ses duels contre son premier jour${even ? ", presque un pile ou face" : ""}.`,
  mixed: "Attention, les lois ont changé en cours de route.",
  corner: "victoires %",
  tip: (a: string, wins: string, b: string) =>
    `La génération ${a} gagne ${wins} de ses duels contre la génération ${b}.`,
  from: (time: string) => `Il vient de la génération ${time}.`,
  release: "Le lâcher",
  releaseAgain: "Le relâcher",
  toDuel: "Retour au duel",
  challengeIt: "Le défier en duel",
  you: "vous",
  unnamed: "reçu",
  mine: "votre double",
  guest: (name: string) =>
    name ? `le double ${ofName(name)}` : "le double reçu",
  welcome: (name: string) =>
    `${name ? `Voici le double ${ofName(name)}` : "On vous envoie un double"} : un réseau qui a appris à jouer comme ${name || "quelqu’un"}. Lâchez-le dans ce monde, ou affrontez-le.`,
  choose: (who: string) => `Choisir ${who}`,
  how: (who: string, places: number) =>
    `Le bouton lâche ${who} ${places > 1 ? `en ${places} endroits` : "là où il bat ses voisins"}. Un clic dans le monde le lâche là où vous visez.`,
  arriving: (who: string) => `Dans le monde arrive ${who}.`,
  attacker: "votre attaquant",
  attackerTile: "assaut",
  kin: (all: string, top: string) =>
    `familles restent, sur ${all} au départ. Une couleur, une famille. La plus grande tient ${top} du monde.`,
  kinOne: (all: string, ring: boolean) =>
    `famille reste, sur ${all}. Toutes les cases descendent d’une seule${ring ? ", qui vivait là où l’anneau se referme" : " du premier jour"}.`,
  kinLate:
    "famille reste. Tout ce monde descend d’un réseau semé après le premier jour.",
  toSiege: "Entraînement",
  wait: "Il grandit encore quelques secondes.",
  grown: "Ce monde est prêt. Comment résistera-t-il à un attaquant ?",
  trainingStarts: "L’entraînement commence, le monde s’arrête.",
  untrained: "Pas encore d’attaquant.",
  train: "Entraîner un attaquant",
  trainAgain: "En entraîner un autre",
  training: (turn: string, all: string, wins: string) =>
    `Tour ${turn} sur ${all}. Il gagne ${wins} de ses duels contre d’autres habitants.`,
  trained: (wins: string, tries: string) =>
    `Après ${tries} variantes essayées, il gagne ${wins} de ses duels contre des habitants qu’il n’avait jamais vus. Le monde l’attend.`,
  worlds: {
    closed: "Rivaux voisins",
    open: "Un quart venu de loin",
    mixed: "Lois changées en route",
  },
  open: "Recommencer avec des rivaux venus de loin",
  close: "Recommencer avec les seuls voisins",
  opened: "Nouveau monde. Un rival sur quatre y vient de loin.",
  closed: "Nouveau monde, où l’on n’affronte que ses voisins.",
  itIs: (who: string) => `C’est ${who}.`,
  /** Ce que devient un double lâché. `over` : l’observation est finie. */
  story: (who: string, s: Fate) => {
    const since = `${s.age} génération${s.one ? "" : "s"}`,
      of = `de ${who}`.replace(/^de le /, "du ");
    if (s.dead)
      return s.great
        ? `Éteint après ${since}. Il avait pris jusqu’à ${s.peak} du monde.`
        : `Éteint après ${since}. Il gagnait ${s.wins} de ses duels contre le présent.`;
    if (s.age === "0") return `du monde descend ${of}, à son arrivée.`;
    if (!s.over) return `du monde descend ${of}, ${since} après son arrivée.`;
    if (s.great && s.ebbed)
      return `du monde descend encore ${of}. Il en avait pris jusqu’à ${s.peak}.`;
    return s.empire
      ? `du monde descend ${of}. Il s’est fait un empire.`
      : `du monde descend encore ${of}. Il survit, sans conquérir.`;
  },
  decimal: ",",
  colors: ["rouge", "jaune", "vert", "turquoise", "bleu", "rose"],
  clock: (hour: number, half: boolean, color: string) =>
    `${hour} h${half ? " 30" : ""}, ${color}`,
  example: ["un coup ici", "bat tout", "ce côté"],
  himHere: "lui",
  youHere: "vous",
  expected: "votre double vous attendait ici",
  roundBar: (n: number, v: string) => `Manche ${n} : ${v}`,
  won: (sum: string, max: number) =>
    `Duel gagné, ${sum} sur ${max}. Dans le monde, vous prendriez l’avantage sur sa case.`,
  lost: (sum: string, max: number) =>
    `Duel perdu, ${sum} sur ${max}. Il n’a que 52 nombres pour jouer.`,
  even: (sum: string, max: number) => `Duel nul, ${sum} sur ${max}.`,
  enters: (n: number, v: string) =>
    `Manche ${n} : ${v}. Un second réseau, votre double, parie maintenant sur vos coups.`,
  round: (n: number, who: number, v: string, sum: string, max: number) =>
    `Manche ${n} : ${who > 0 ? "vous marquez" : who < 0 ? "il marque" : "égalité"} (${v}). Total ${sum} sur ${max}.`,
  foreseen: " Votre double l’avait prévu.",
  missed: " Votre double vous attendait ailleurs.",
  first4: "Choisissez votre premier coup sur le cercle.",
  learning: (left: number) =>
    `Votre double : 52 nombres, réglés sur vos coups. Encore ${left} manche${left > 1 ? "s" : ""} et vous pourrez le lâcher dans le monde.`,
  readyDouble: (places: number) =>
    `Votre double est prêt. Lâché en ${places} endroits du monde, il jouera comme vous : il prendra du terrain, ou s’éteindra.`,
  betting:
    "Il a appris de vos quatre premiers coups. Avant chaque coup, il mise sur un quart du cercle.",
  bets: (hits: number, all: number) =>
    `Votre double a vu juste ${hits} fois sur ${all}. ` +
    (all >= 4
      ? `Au hasard, ce serait ${Math.round(all / 4)}.`
      : "Au hasard, ce serait une fois sur quatre."),
  escapes: "Vous lui échappez.",
  unsure: "Rien ne prouve encore qu’il vous lise.",
  readsHabit: "Il vous lit : vous revenez souvent dans la même direction.",
  reads: (simple: number) =>
    `Il vous lit. Miser toujours sur votre direction favorite n’aurait donné que ${simple}.`,
  foe: (label: string) =>
    `Votre adversaire en entier : 52 nombres. Plus un carré est foncé, plus ce nombre compte. ${label}`,
  both: (you: string, it: string) => `Vous : ${you}. Lui : ${it}.`,
  copied:
    "Lien copié. Il contient les 52 nombres : rien n’est envoyé à un serveur.",
  copyThis: "Copiez ce lien :",
  forget: "Effacer tout ce que votre double a appris de vos duels ?",
};

export type Text = typeof fr;

const en: Text = {
  locale: "en-GB",
  percent: (v) => `${v}%`,
  rules:
    "Each square is a neural network. Its colour shows how it plays. Once beaten, it is replaced by the best of its neighbours.",
  invite: (time, touch) =>
    `Each square is a neural network; its colour shows how it plays. ${touch ? "Tap" : "Click"} the world to wake an ancestor from generation ${time}. Will it beat its descendants?`,
  forming: "The world is taking shape. It will then stay still.",
  still: "The world is paused. Waking an ancestor starts it again.",
  eraLabel: (time) => `Choose generation ${time}`,
  wake: "Wake an ancestor",
  again: "Try somewhere else",
  another: "Wake another one",
  sown: (copies, aimed) =>
    aimed
      ? `of the world. ${copies} copies of it, sown where it beats its neighbours.`
      : `of the world. ${copies} copies of it, against everyone else.`,
  alive: (age) =>
    `of the world descends from your ancestor, ${age} generations after it woke.`,
  fell: (age, peak) =>
    `Extinct after ${age} generations. It did hold up to ${peak} of the world.`,
  died: (age, wins) =>
    `Extinct after ${age} generations. It was winning ${wins} of its duels against the present.`,
  empire: (time) =>
    `of the world is its own. Out of generation ${time}, it rebuilt an empire.`,
  survived: (wins) =>
    `of the world: it survives without conquering. It won ${wins} of its duels on waking.`,
  pause: "Pause",
  resume: "Resume",
  waiting: (n, all) =>
    n > 0
      ? `Verdict at era ${all}. ${n > 1 ? n : "One"} to go. Any sooner, luck alone could flip it.`
      : "The tournament is being played.",
  teaser: (seconds) =>
    `Are they getting better? Verdict in ${
      seconds > 75
        ? "a minute and a half"
        : seconds > 50
          ? "a minute"
          : seconds > 15
            ? `${Math.round(seconds / 10) * 10} seconds`
            : "a few seconds"
    }`,
  halted: "Are they getting better? Resume the world to find out",
  verdict: {
    progress: "It is making progress.",
    cycles: "It is going round in circles.",
    moods: "It has ups and downs, with no direction.",
    none: "No clear answer so far.",
  },
  short: {
    progress: "Verdict so far: this world is making progress",
    cycles: "Verdict so far: this world is going in circles",
    moods: "Verdict so far: ups and downs, no direction",
    none: "Verdict so far: no clear answer",
  },
  first: (wins, even) =>
    `Today this world wins ${wins} of its duels against its first day${even ? ", close to a coin toss" : ""}.`,
  mixed: "Note that the laws changed along the way.",
  corner: "wins %",
  tip: (a, wins, b) =>
    `Generation ${a} wins ${wins} of its duels against generation ${b}.`,
  from: (time) => `It comes from generation ${time}.`,
  release: "Release it",
  releaseAgain: "Release it again",
  toDuel: "Back to the duel",
  challengeIt: "Challenge it",
  you: "you",
  unnamed: "guest",
  mine: "your double",
  guest: (name) => (name ? `${name}’s double` : "the double you received"),
  welcome: (name) =>
    `${name ? `Meet ${name}’s double` : "Someone sent you their double"}: a network that learned to play like ${name || "them"}. Release it into this world, or face it yourself.`,
  choose: (who) => `Choose ${who}`,
  how: (who, places) =>
    `The button releases ${who} ${places > 1 ? `in ${places} places` : "where it beats its neighbours"}. A click on the world releases it where you aim.`,
  arriving: (who) =>
    `${who[0].toUpperCase()}${who.slice(1)} is entering the world.`,
  attacker: "your attacker",
  attackerTile: "attack",
  kin: (all, top) =>
    `families left, out of ${all} at the start. One colour, one family. The largest holds ${top} of the world.`,
  kinOne: (all, ring) =>
    `family left, out of ${all}. Every square descends from a single one${ring ? ", which lived where the ring closes" : " of the first day"}.`,
  kinLate:
    "family left. This whole world descends from a network sown after the first day.",
  toSiege: "Training",
  wait: "It needs a few more seconds to grow.",
  grown: "This world is ready. How will it stand up to an attacker?",
  trainingStarts: "Training begins, the world stands still.",
  untrained: "No attacker yet.",
  train: "Train an attacker",
  trainAgain: "Train another one",
  training: (turn, all, wins) =>
    `Round ${turn} of ${all}. It wins ${wins} of its duels against other inhabitants.`,
  trained: (wins, tries) =>
    `After trying ${tries} variants, it wins ${wins} of its duels against inhabitants it had never seen. The world is waiting for it.`,
  worlds: {
    closed: "Neighbours only",
    open: "One in four from far away",
    mixed: "Laws changed on the way",
  },
  open: "Start again with rivals from far away",
  close: "Start again with neighbours only",
  opened: "New world. One rival in four comes from far away.",
  closed: "New world, where squares only face their neighbours.",
  itIs: (who) => `This is ${who}.`,
  story: (who, s) => {
    const since = `${s.age} generation${s.one ? "" : "s"}`;
    if (s.dead)
      return s.great
        ? `Extinct after ${since}. It had taken up to ${s.peak} of the world.`
        : `Extinct after ${since}. It was winning ${s.wins} of its duels against the present.`;
    if (s.age === "0") return `of the world descends from ${who}, on arrival.`;
    if (!s.over)
      return `of the world descends from ${who}, ${since} after it arrived.`;
    if (s.great && s.ebbed)
      return `of the world still descends from ${who}. It had taken up to ${s.peak}.`;
    return s.empire
      ? `of the world descends from ${who}. It built an empire.`
      : `of the world still descends from ${who}. It survives without conquering.`;
  },
  decimal: ".",
  colors: ["red", "yellow", "green", "teal", "blue", "pink"],
  clock: (hour, half, color) => `${hour}${half ? ":30" : " o’clock"}, ${color}`,
  example: ["a move here", "beats all", "this side"],
  himHere: "it",
  youHere: "you",
  expected: "your double expected you here",
  roundBar: (n, v) => `Round ${n}: ${v}`,
  won: (sum, max) =>
    `Duel won, ${sum} out of ${max}. In the world, you would have the edge on its square.`,
  lost: (sum, max) =>
    `Duel lost, ${sum} out of ${max}. It has only 52 numbers to play with.`,
  even: (sum, max) => `Drawn duel, ${sum} out of ${max}.`,
  enters: (n, v) =>
    `Round ${n}: ${v}. A second network, your double, now bets on your moves.`,
  round: (n, who, v, sum, max) =>
    `Round ${n}: ${who > 0 ? "you score" : who < 0 ? "it scores" : "a draw"} (${v}). Total ${sum} out of ${max}.`,
  foreseen: " Your double saw it coming.",
  missed: " Your double expected you elsewhere.",
  first4: "Choose your first move on the ring.",
  learning: (left) =>
    `Your double: 52 numbers, tuned to your moves. ${left} more round${left > 1 ? "s" : ""} and you can release it into the world.`,
  readyDouble: (places) =>
    `Your double is ready. Released in ${places} places, it will play like you: it will take ground, or die out.`,
  betting:
    "It learned from your first four moves. Before each move, it bets on a quarter of the ring.",
  bets: (hits, all) =>
    `Your double was right ${hits} time${hits === 1 ? "" : "s"} out of ${all}. ` +
    (all >= 4
      ? `Pure chance would give ${Math.round(all / 4)}.`
      : "Pure chance would give one in four."),
  escapes: "You are slipping past it.",
  unsure: "Nothing proves yet that it can read you.",
  readsHabit: "It can read you: you keep returning to the same direction.",
  reads: (simple) =>
    `It can read you. Always betting on your favourite direction would have given only ${simple}.`,
  foe: (label) =>
    `Your whole opponent: 52 numbers. The darker a square, the more that number counts. ${label}`,
  both: (you, it) => `You: ${you}. It: ${it}.`,
  copied: "Link copied. It holds the 52 numbers: nothing is sent to a server.",
  copyThis: "Copy this link:",
  forget: "Erase everything your double learned from your duels?",
};

export const t: Text =
  globalThis.document?.documentElement.lang === "en" ? en : fr;
export const num = (n: number) => Math.round(n).toLocaleString(t.locale);
export const percent = (v: number) =>
  t.percent(v > 0 && v < 0.01 ? "< 1" : String(Math.round(v * 100)));

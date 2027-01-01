// Tout ce que le code écrit à l'écran, dans les deux langues de la page.
// Le texte fixe est dans index.html et en/index.html.

/** Le sort d'un double lâché dans le monde. */
export type Fate = {
  age: string;
  one: boolean;
  peak: string;
  wins: string;
  /** Il gagnait nettement ses duels. */
  strong: boolean;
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

const delay = (seconds: number) =>
  seconds > 75
    ? "une minute et demie"
    : seconds > 50
      ? "une minute"
      : seconds > 15
        ? `${Math.round(seconds / 10) * 10} secondes`
        : "quelques secondes";
const wait = (seconds: number) =>
  seconds > 75
    ? "a minute and a half"
    : seconds > 50
      ? "a minute"
      : seconds > 15
        ? `${Math.round(seconds / 10) * 10} seconds`
        : "a few seconds";
const dying = (wins: string, strong: boolean) =>
  strong
    ? `Il gagnait ${wins} de ses duels, mais une case ne se prend qu’à plusieurs.`
    : `Il gagnait ${wins} de ses duels contre le présent.`;
const dyingOut = (wins: string, strong: boolean) =>
  strong
    ? `It was winning ${wins} of its duels, but it takes several to capture a square.`
    : `It was winning ${wins} of its duels against the present.`;

const fr = {
  locale: "fr-FR",
  percent: (v: string) => `${v}\u00a0%`,
  rules:
    "Chaque carré est un réseau de neurones. Tous jouent à une sorte de pierre-feuille-ciseaux, et la couleur montre leurs coups. Vaincu, un carré devient la copie du meilleur de ses voisins.",
  invite: (time: string, touch: boolean) =>
    `${touch ? "Touchez" : "Cliquez dans"} le monde pour réveiller un ancêtre de la génération ${time}. Battra-t-il ses descendants ?`,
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
  died: (age: string, wins: string, strong: boolean) =>
    `Éteint après ${age} générations. ${dying(wins, strong)}`,
  empire: (age: string, time: string) =>
    `du monde, ${age} générations après son réveil. Venu de la génération ${time}, il s’est refait un empire.`,
  survived: (age: string) =>
    `du monde, ${age} générations après son réveil. Il survivait, sans conquérir.`,
  pause: "Pause",
  resume: "Reprendre",
  waiting: (seconds: number) =>
    `Verdict dans ${delay(seconds)}. Plus tôt, le hasard pourrait l’inverser.`,
  played: "Le tournoi se joue.",
  stopped: "Le monde est arrêté. Relancez-le pour avoir un verdict.",
  teaser: (seconds: number) =>
    `Deviennent-ils meilleurs ? Verdict dans ${delay(seconds)}`,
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
  ahead: (wins: string) =>
    `Il bat encore son premier jour (${wins} des duels), mais une époque récente ne bat pas forcément une plus ancienne.`,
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
  warNames: ["Rouge", "Bleu"],
  warTitle: (a: string, b: string) => `${a} contre ${b}.`,
  warRule: (end: string) =>
    `Chaque carré est un réseau de neurones. Chaque camp a la moitié du monde. À la génération ${end}, le plus grand gagne.`,
  warTheirs: (a: string, x: string, b: string, y: string) =>
    `Chez l’expéditeur : ${a} ${x}, ${b} ${y}. Et chez vous ?`,
  warSender: (a: string, x: string, b: string, y: string) =>
    `Chez l’expéditeur : ${a} ${x}, ${b} ${y}.`,
  warStart: "Deux moitiés égales, des réseaux au hasard.",
  warLead: (who: string, age: string) => `Génération ${age}. ${who} mène.`,
  warTied: (age: string) => `Génération ${age}. Égalité.`,
  warWon: (who: string, age: string) =>
    `${who} gagne, au bout de ${age} générations.`,
  warAll: (who: string, age: string) =>
    `${who} a tout pris, en ${age} générations.`,
  warEven: "Égalité. Il faut une revanche.",
  warYours: "Vos prénoms",
  warTry: "Essayer avec vos prénoms",
  warTie: "ÉGALITÉ",
  warVictory: (who: string) => `${who.toLocaleUpperCase("fr")} GAGNE`,
  warCaption: (age: string) =>
    `Deux camps de réseaux de neurones, ${age} générations`,
  warSend: "Envoyer",
  warSent: "Copié",
  warCopied: "Lien copié. Chez qui l’ouvrira, la guerre recommencera.",
  warShare: (a: string, x: string, b: string, y: string) =>
    `${a} ${x}, ${b} ${y} : deux camps de réseaux de neurones en guerre. Et chez vous ?`,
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
        : `Éteint après ${since}. ${dying(s.wins, s.strong)}`;
    if (s.age === "0") return `du monde descend ${of}, à son arrivée.`;
    if (!s.over) return `du monde descend ${of}, ${since} après son arrivée.`;
    if (s.great && s.ebbed)
      return `du monde, ${since} après son arrivée. Il en avait pris jusqu’à ${s.peak}.`;
    return s.empire
      ? `du monde, ${since} après son arrivée. Il s’est fait un empire.`
      : `du monde, ${since} après son arrivée. Il survivait, sans conquérir.`;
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
  won: (by: string) =>
    `Duel gagné, de ${by}. Dans le monde, vous prendriez l’avantage sur sa case.`,
  lost: (by: string) =>
    `Duel perdu, de ${by}. Il n’a que 52 nombres pour jouer.`,
  even: () => "Duel nul.",
  points: (v: string) =>
    `${v} ${Number(v.replace(",", ".")) < 2 ? "point" : "points"}`,
  enters: (round: string) =>
    `${round} Un second réseau, votre double, parie maintenant sur vos coups.`,
  /** `who` a marqué la manche, `lead` mène ; 0 : personne. */
  round: (
    n: number,
    all: number,
    who: number,
    by: string,
    lead: number,
    ahead: string,
  ) =>
    `Manche ${n} sur ${all} : ${who ? `${by} pour ${who > 0 ? "vous" : "lui"}` : "égalité"}. ${
      lead
        ? `${lead > 0 ? "Vous menez" : "Il mène"} de ${ahead}.`
        : "Vous êtes à égalité."
    }`,
  foreseen: " Votre double l’avait prévu.",
  missed: " Votre double vous attendait ailleurs.",
  first4: (who: string) =>
    `${who} Choisissez votre premier coup sur le cercle.`,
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
    "Each square is a neural network. They all play a kind of rock–paper–scissors, and the colour shows their moves. Once beaten, a square becomes a copy of its best neighbour.",
  invite: (time, touch) =>
    `${touch ? "Tap" : "Click"} the world to wake an ancestor from generation ${time}. Will it beat its descendants?`,
  forming: "The world is taking shape. It will then stay still.",
  still: "The world is paused. Waking an ancestor starts it again.",
  eraLabel: (time) => `Choose generation ${time}`,
  wake: "Wake an ancestor",
  again: "Try somewhere else",
  another: "Wake another one",
  sown: (copies, aimed) =>
    aimed
      ? `of the world. ${copies} copies, planted where it beats its neighbours.`
      : `of the world. ${copies} copies of it, against everyone else.`,
  alive: (age) =>
    `of the world descends from your ancestor, ${age} generations after it woke.`,
  fell: (age, peak) =>
    `Extinct after ${age} generations. It did hold up to ${peak} of the world.`,
  died: (age, wins, strong) =>
    `Extinct after ${age} generations. ${dyingOut(wins, strong)}`,
  empire: (age, time) =>
    `of the world, ${age} generations after it woke. Out of generation ${time}, it rebuilt an empire.`,
  survived: (age) =>
    `of the world, ${age} generations after it woke. It was surviving, not conquering.`,
  pause: "Pause",
  resume: "Resume",
  waiting: (seconds) =>
    `Verdict in ${wait(seconds)}. Any sooner, luck alone could flip it.`,
  played: "The tournament is being played.",
  stopped: "The world is stopped. Resume it to get a verdict.",
  teaser: (seconds) => `Are they getting better? Verdict in ${wait(seconds)}`,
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
  ahead: (wins) =>
    `It still beats its first day (${wins} of duels), but a recent era does not always beat an older one.`,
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
  warNames: ["Red", "Blue"],
  warTitle: (a, b) => `${a} vs ${b}.`,
  warRule: (end) =>
    `Every square is a neural network. Each side starts with half the world. At generation ${end}, the bigger one wins.`,
  warTheirs: (a, x, b, y) =>
    `On the sender’s screen: ${a} ${x}, ${b} ${y}. What about yours?`,
  warSender: (a, x, b, y) => `On the sender’s screen: ${a} ${x}, ${b} ${y}.`,
  warStart: "Equal halves, random networks.",
  warLead: (who, age) => `Generation ${age}. ${who} leads.`,
  warTied: (age) => `Generation ${age}. All square.`,
  warWon: (who, age) => `${who} wins, after ${age} generations.`,
  warAll: (who, age) => `${who} took everything, in ${age} generations.`,
  warEven: "A tie. This calls for a rematch.",
  warYours: "Use your names",
  warTry: "Try it with your names",
  warTie: "A TIE",
  warVictory: (who) => `${who.toLocaleUpperCase("en")} WINS`,
  warCaption: (age) => `Two sides of neural networks, ${age} generations`,
  warSend: "Send",
  warSent: "Copied",
  warCopied: "Link copied. Whoever opens it gets a new war.",
  warShare: (a, x, b, y) =>
    `${a} ${x}, ${b} ${y}: two sides of neural networks at war. What about yours?`,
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
        : `Extinct after ${since}. ${dyingOut(s.wins, s.strong)}`;
    if (s.age === "0") return `of the world descends from ${who}, on arrival.`;
    if (!s.over)
      return `of the world descends from ${who}, ${since} after it arrived.`;
    if (s.great && s.ebbed)
      return `of the world, ${since} after it arrived. It had taken up to ${s.peak}.`;
    return s.empire
      ? `of the world, ${since} after it arrived. It built an empire.`
      : `of the world, ${since} after it arrived. It was surviving, not conquering.`;
  },
  decimal: ".",
  colors: ["red", "yellow", "green", "teal", "blue", "pink"],
  clock: (hour, half, color) => `${hour}${half ? ":30" : " o’clock"}, ${color}`,
  example: ["a move here", "beats all", "this side"],
  himHere: "it",
  youHere: "you",
  expected: "your double expected you here",
  roundBar: (n, v) => `Round ${n}: ${v}`,
  won: (by) =>
    `You won by ${by}. In the world, you would have the edge on its square.`,
  lost: (by) => `You lost by ${by}. It has only 52 numbers to play with.`,
  even: () => "Drawn duel.",
  points: (v) => `${v} points`,
  enters: (round) =>
    `${round} A second network, your double, now bets on your moves.`,
  round: (n, all, who, by, lead, ahead) =>
    `Round ${n} of ${all}: ${who ? `${by} to ${who > 0 ? "you" : "it"}` : "a draw"}. ${
      lead
        ? `${lead > 0 ? "You lead" : "It leads"} by ${ahead}.`
        : "You are level."
    }`,
  foreseen: " Your double saw it coming.",
  missed: " Your double expected you elsewhere.",
  first4: (who) => `${who} Choose your first move on the ring.`,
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

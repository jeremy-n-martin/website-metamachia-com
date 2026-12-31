// Tout ce que le code écrit à l'écran, dans les deux langues de la page.
// Le texte fixe est dans index.html et en/index.html.

const fr = {
  locale: "fr-FR",
  percent: (v: string) => `${v}\u00a0%`,
  rules:
    "Chaque carré est un réseau de neurones. Sa couleur montre comment il joue. Vaincu, il est remplacé par le meilleur de ses voisins.",
  invite: (time: string, touch: boolean) =>
    `${touch ? "Touchez" : "Cliquez dans"} le monde pour y réveiller un ancêtre de la génération ${time}. Que vaudra-t-il contre ses descendants ?`,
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
    `Verdict à la ${all}e époque. ${n ? `Encore ${n}` : "Encore une"}.`,
  teaser: "Deviennent-ils meilleurs ? Verdict dans quelques secondes",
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
};

export type Text = typeof fr;

const en: Text = {
  locale: "en-GB",
  percent: (v) => `${v}%`,
  rules:
    "Each square is a neural network. Its colour shows how it plays. Once beaten, it is replaced by the best of its neighbours.",
  invite: (time, touch) =>
    `${touch ? "Tap" : "Click"} the world to wake an ancestor from generation ${time}. How will it fare against its descendants?`,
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
    `Verdict at era ${all}. ${n ? `${n} to go` : "One to go"}.`,
  teaser: "Are they getting better? Verdict in a few seconds",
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
};

export const t: Text =
  globalThis.document?.documentElement.lang === "en" ? en : fr;
export const num = (n: number) => Math.round(n).toLocaleString(t.locale);
export const percent = (v: number) =>
  t.percent(v > 0 && v < 0.01 ? "< 1" : String(Math.round(v * 100)));

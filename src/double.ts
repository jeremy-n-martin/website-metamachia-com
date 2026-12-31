// Le double : un réseau de 52 poids qui apprend à jouer comme le visiteur.
// Rien ici ne touche à la page.
//
// Les poids sont calculés directement, sans descente de gradient. Sur des joueurs
// simulés, corriger ensuite les 52 poids par gradient faisait moins bien tant qu'il
// y avait moins de cent manches : trop de poids, trop peu d'exemples.
import { LIMIT, STRIDE, WEIGHTS, open, think } from "./duel.js";

/** Un duel vu par le visiteur : ses coups et ceux de l'autre, en radians. */
export type Duel = { you: number[]; it: number[] };
/** Le même, avec les paris que son double a faits avant chaque coup (null : aucun). */
export type Game = Duel & { bet: (number | null)[] };

const TURN = 2 * Math.PI;
/** Un pari porte sur un quart de cercle : au hasard, il est juste une fois sur quatre. */
export const BET = TURN / 4;
/** Manches à jouer avant que le double soit prêt. */
export const READY = 16;

/** Écart entre deux directions, entre 0 et un demi-tour. */
export const gap = (a: number, b: number) => {
  const d = Math.abs(a - b) % TURN;
  return d > Math.PI ? TURN - d : d;
};
export const right = (bet: number, move: number) => gap(bet, move) <= BET / 2;

/** Direction moyenne : le pari de qui n'a rien compris d'autre. */
export function favourite(moves: number[]): number {
  let x = 0,
    y = 0;
  for (const a of moves) {
    x += Math.cos(a);
    y += Math.sin(a);
  }
  return Math.atan2(y, x);
}

/** Freine les habitudes tirées de trop peu de manches. */
const RIDGE = 1;
/** Une habitude plus riche doit faire mieux d'au moins cette erreur pour être retenue. */
const BETTER = 0.03;
/** Assez petit pour que les neurones restent dans leur partie droite. */
const SCALE = 0.5;

/** Une manche à prédire : ce que le visiteur savait, puis ce qu'il a joué. */
type Example = { seen: Float64Array; x: number; y: number };
/** Ce qui est su : coup de l'autre, le sien, une constante, puis les deux coups d'avant. */
const IT = 0,
  YOU = 1,
  ALWAYS = 2,
  IT2 = 3,
  YOU2 = 4;
/** Les habitudes possibles, de la plus simple à la plus riche. */
const HABITS = [
  [ALWAYS],
  [ALWAYS, IT],
  [ALWAYS, YOU],
  [ALWAYS, IT, YOU],
  [ALWAYS, IT, YOU, IT2],
  [ALWAYS, IT, YOU, YOU2],
];

function examples(duels: Duel[]): Example[] {
  const list: Example[] = [];
  for (const { you, it } of duels)
    for (let t = 1; t < you.length; t++) {
      const seen = new Float64Array(10);
      const put = (k: number, a: number) => {
        seen[k * 2] = Math.cos(a);
        seen[k * 2 + 1] = Math.sin(a);
      };
      put(IT, it[t - 1]);
      put(YOU, you[t - 1]);
      put(ALWAYS, 0);
      put(IT2, t > 1 ? it[t - 2] : 0);
      put(YOU2, t > 1 ? you[t - 2] : 0);
      list.push({ seen, x: Math.cos(you[t]), y: Math.sin(you[t]) });
    }
  return list;
}

/**
 * Régression : le coup suivant est la somme de ces directions, chacune tournée d'un
 * angle et pondérée, donc multipliée par un nombre complexe. Deux réels par terme :
 * assez peu pour être trouvés en quelques manches.
 */
function regress(list: Example[], habit: number[]) {
  const n = habit.length,
    m = habit.map((_, i) => {
      const row = new Float64Array(2 * n + 2);
      row[i * 2] = RIDGE;
      return row;
    });
  for (const { seen, x, y } of list)
    habit.forEach((p, i) => {
      const a = seen[p * 2],
        b = -seen[p * 2 + 1];
      for (let j = 0; j <= n; j++) {
        const c = j < n ? seen[habit[j] * 2] : x,
          e = j < n ? seen[habit[j] * 2 + 1] : y;
        m[i][j * 2] += a * c - b * e;
        m[i][j * 2 + 1] += a * e + b * c;
      }
    });
  // Élimination de Gauss-Jordan. La matrice est définie positive : pas de pivot à chercher.
  for (let i = 0; i < n; i++) {
    const p = m[i],
      re = p[i * 2],
      im = p[i * 2 + 1],
      size = re * re + im * im;
    for (let j = 0; j <= n; j++) {
      const x = p[j * 2],
        y = p[j * 2 + 1];
      p[j * 2] = (x * re + y * im) / size;
      p[j * 2 + 1] = (y * re - x * im) / size;
    }
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const q = m[k],
        a = q[i * 2],
        b = q[i * 2 + 1];
      for (let j = 0; j <= n; j++) {
        q[j * 2] -= a * p[j * 2] - b * p[j * 2 + 1];
        q[j * 2 + 1] -= a * p[j * 2 + 1] + b * p[j * 2];
      }
    }
  }
  const out = new Float64Array(10);
  habit.forEach((p, i) => {
    out[p * 2] = m[i][n * 2];
    out[p * 2 + 1] = m[i][n * 2 + 1];
  });
  return out;
}

/** Erreur moyenne d'une habitude sur des manches qu'elle n'a pas vues. */
function unseen(list: Example[], habit: number[]) {
  const folds = Math.min(5, list.length);
  let sum = 0;
  for (let f = 0; f < folds; f++) {
    const l = regress(
      list.filter((_, i) => i % folds !== f),
      habit,
    );
    for (let i = f; i < list.length; i += folds) {
      const { seen, x, y } = list[i];
      let a = 0,
        b = 0;
      for (let k = 0; k < 5; k++) {
        a += l[k * 2] * seen[k * 2] - l[k * 2 + 1] * seen[k * 2 + 1];
        b += l[k * 2] * seen[k * 2 + 1] + l[k * 2 + 1] * seen[k * 2];
      }
      sum += 1 - (a * x + b * y) / (Math.hypot(a, b) + 1e-9);
    }
  }
  return sum / list.length;
}

/** L'habitude trouvée, écrite dans les poids d'un réseau. */
function embed(l: Float64Array, first: number) {
  const g = new Float64Array(WEIGHTS);
  /** Le neurone double `to` reçoit l'entrée double `from`, tournée et pondérée. */
  const wire = (from: number, to: number, a: number, b: number) => {
    const w = from * 8 + to * 2;
    g[w] = a * SCALE;
    g[w + 1] = b * SCALE;
    g[w + 4] = -b * SCALE;
    g[w + 5] = a * SCALE;
  };
  wire(0, 0, l[IT * 2], l[IT * 2 + 1]);
  wire(1, 0, l[YOU * 2], l[YOU * 2 + 1]);
  g[24] = l[ALWAYS * 2] * SCALE;
  g[25] = l[ALWAYS * 2 + 1] * SCALE;
  // La mémoire retient un seul coup : celui qui sert deux manches plus tard.
  const kept = l[YOU2 * 2] || l[YOU2 * 2 + 1] ? YOU2 : IT2;
  wire(2, 0, l[kept * 2], l[kept * 2 + 1]);
  wire(kept === YOU2 ? 1 : 0, 1, 1, 0);
  g[28] = g[33] = g[38] = g[43] = 1;
  g[48] = Math.cos(first);
  g[49] = Math.sin(first);
  g[50] = 1;
  return g;
}

/** Apprend à jouer comme le visiteur. Même entrée, même résultat. */
export function learn(duels: Duel[]): Float32Array {
  const played = duels.filter((d) => d.you.length),
    g = new Float32Array(STRIDE);
  if (!played.length) return g;
  const list = examples(played);
  let habit = HABITS[0],
    least = Infinity;
  if (list.length > 1)
    for (const h of HABITS) {
      const e = unseen(list, h);
      if (e < least - BETTER) {
        least = e;
        habit = h;
      }
    }
  g.set(embed(regress(list, habit), favourite(played.map((d) => d.you[0]))));
  return g;
}

const self = new Float64Array(4),
  next = new Float64Array(4);

/** Où ce réseau jouerait maintenant, à la place du visiteur, dans ce duel. */
export function expect(g: Float32Array, now: Duel): number {
  open(g, 0, self);
  for (let t = 0; t < now.you.length; t++) {
    self[0] = Math.cos(now.you[t]);
    self[1] = Math.sin(now.you[t]);
    think(g, 0, Math.cos(now.it[t]), Math.sin(now.it[t]), self, next);
    self.set(next);
  }
  return Math.atan2(self[1], self[0]);
}

export type Tally = {
  /** Paris faits, paris justes. */
  bets: number;
  hits: number;
  /** Paris justes en misant toujours sur la direction favorite du visiteur. */
  simple: number;
  /** « lit » ou « échappe » : ce que le hasard seul ferait moins d'une fois sur trente. */
  verdict: "reads" | "escapes" | "unsure";
};

/** Le bilan des paris. Chacun a été fait avant le coup, donc sur un coup jamais appris. */
export function tally(games: Game[]): Tally {
  const past: number[] = [];
  let bets = 0,
    hits = 0,
    simple = 0;
  for (const { you, bet } of games)
    you.forEach((move, t) => {
      const b = bet[t];
      if (b !== null) {
        bets++;
        if (right(b, move)) hits++;
        if (right(favourite(past), move)) simple++;
      }
      past.push(move);
    });
  // Chances d'obtenir k paris justes au hasard, un sur quatre à chaque fois.
  let p = 0.75 ** bets,
    under = 0,
    upto = 0;
  for (let k = 0; k <= hits; k++) {
    under = upto;
    upto += p;
    p *= (bets - k) / (k + 1) / 3;
  }
  return {
    bets,
    hits,
    simple,
    verdict:
      1 - under < 1 / 30 ? "reads" : upto < 1 / 30 ? "escapes" : "unsure",
  };
}

// ---------------------------------------------------------------- Le partage

const VERSION = "1";

/** Un nom vient d'un lien écrit par n'importe qui : des lettres, et rien d'autre. */
export const cleanName = (s: string) =>
  s
    .normalize("NFC")
    .replace(/[^\p{L}\p{M} '’-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    // Par caractère entier : une moitié de caractère ne tient pas dans une adresse.
    .replace(/^(.{20}).*$/u, "$1")
    .trim();

/** Les 52 poids sur un octet chacun, après le # d'une adresse : 72 caractères. */
export function encode(g: Float32Array, name = ""): string {
  let bytes = "";
  for (let k = 0; k < WEIGHTS; k++)
    bytes += String.fromCharCode(
      128 + Math.round((Math.max(-LIMIT, Math.min(LIMIT, g[k])) / LIMIT) * 127),
    );
  const code = btoa(bytes)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
  const who = cleanName(name);
  return `double=${VERSION}.${code}${who ? `&nom=${encodeURIComponent(who)}` : ""}`;
}

export type Guest = { genome: Float32Array; name: string };

/** Lit un lien reçu. Tout ce qui n'est pas exactement un double donne null. */
export function decode(hash: string): Guest | null {
  if (hash.length > 400) return null;
  const q = new URLSearchParams(hash.replace(/^#/, "")),
    [, code] = /^1\.([A-Za-z0-9_-]{70})$/.exec(q.get("double") ?? "") ?? [];
  if (!code) return null;
  const bytes = atob(code.replaceAll("-", "+").replaceAll("_", "/")),
    genome = new Float32Array(STRIDE);
  for (let k = 0; k < WEIGHTS; k++)
    genome[k] = Math.max(-LIMIT, ((bytes.charCodeAt(k) - 128) / 127) * LIMIT);
  // Sans coup d'ouverture, ce réseau ne jouerait nulle part.
  if (!genome[48] && !genome[49]) return null;
  return { genome, name: cleanName(q.get("nom") ?? "") };
}

// ---------------------------------------------------------------- La mémoire

/** Duels gardés : au-delà, le double oublie les plus anciens. */
const KEPT = 40;

export const pack = (games: Game[]) =>
  JSON.stringify({
    v: 1,
    games: games
      .slice(-KEPT)
      .map((g) =>
        [g.you, g.it, g.bet].map((l) =>
          l.map((a) => (a === null ? null : Math.round(a * 1000) / 1000)),
        ),
      ),
  });

/** Relit ce que `pack` a écrit. Une mémoire abîmée est une mémoire vide. */
export function unpack(text: string | null): Game[] {
  try {
    const { v, games } = JSON.parse(text ?? "");
    if (v !== 1 || !Array.isArray(games)) return [];
    const angle = (a: unknown) => typeof a === "number" && Math.abs(a) < 100;
    return games.slice(-KEPT).map(([you, it, bet]: Game["bet"][]) => {
      if (
        !(you.length <= 64 && you.length === it.length) ||
        you.length !== bet.length ||
        ![...you, ...it].every(angle) ||
        !bet.every((a) => a === null || angle(a))
      )
        throw Error("Mémoire abîmée");
      return { you, it, bet } as Game;
    });
  } catch {
    return [];
  }
}

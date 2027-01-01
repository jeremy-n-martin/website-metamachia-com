// Ce que tout monde sait faire, et sa version sur processeur. Elle sert de secours
// quand la carte graphique ne convient pas, et de référence pour les tests.
import {
  LIMIT,
  RIVALS,
  SPREAD,
  STRIDE,
  WEIGHTS,
  duel,
  gauss,
  makeRng,
  open,
} from "./duel.js";

export type Params = {
  /** Manches par duel. */
  rounds: number;
  /** Portée des attaques, en cases. À 1, on ne combat que ses voisines. */
  reach: number;
  /** Avance moyenne que les rivales doivent avoir, ensemble, pour prendre une case. */
  margin: number;
  /** Probabilité qu'un poids change à chaque copie. */
  rate: number;
  /** Amplitude de ces changements. */
  strength: number;
  /**
   * Probabilité qu'une rivale soit remplacée par une vivante tirée n'importe où. Cette
   * étrangère peut faire tomber la case, jamais s'y copier. À 0, rien ne change.
   */
  strangers: number;
};

export const DEFAULTS: Params = {
  rounds: 8,
  reach: 3,
  margin: 0.07,
  rate: 0.00007,
  strength: 0.6,
  strangers: 0,
};

/**
 * Les familles des réseaux semés sont numérotées à partir d'ici, au-dessus de toute case
 * du premier jour : un monde n'en compte jamais plus de 91 000.
 */
export const SOWN = 100000;

/** Un monde entier, copié pour être repris plus tard. */
export type Saved = {
  w: number;
  h: number;
  time: number;
  /** STRIDE nombres par case. */
  genomes: Float32Array;
  states: Float32Array;
  /** Par case, le numéro de sa famille. */
  families: Float32Array;
};

export interface World {
  kind: "gpu" | "cpu";
  w: number;
  h: number;
  /** Générations écoulées. */
  readonly time: number;
  reset(seed: number, spread?: number): void;
  step(p: Params): void;
  save(): Saved;
  /** Reprend un monde de mêmes dimensions. */
  load(saved: Saved): void;
  /** Copie les réseaux de ces cases (64 au plus). */
  pick(cells: [number, number][]): Float32Array;
  /** Sème un disque de réseaux, marqués d'une lignée. */
  drop(
    genomes: Float32Array,
    x: number,
    y: number,
    radius: number,
    tag: number,
  ): void;
  /** Par case : coup moyen x, coup moyen y, conquête récente, lignée. */
  states(): Float32Array;
  /** Compte les cases d'une lignée, ou de plusieurs à la suite. La réponse peut arriver quelques images plus tard. */
  count(tag: number, done: (cells: number) => void, upTo?: number): void;
  /**
   * Par case, le numéro de sa famille : celui de la case du premier jour dont elle descend,
   * plus un. Un réseau semé ensuite fonde la sienne, numérotée SOWN + lignée. La réponse peut tarder comme `count`.
   */
  families(done: (ids: Float32Array) => void): void;
  /** Affiche le monde : la direction des coups, ou les lignées du premier jour. */
  draw(families?: boolean): void;
  dispose(): void;
}

const AROUND = [-1, -1, 0, -1, 1, -1, -1, 0, 1, 0, -1, 1, 0, 1, 1, 1];

export function createCpuWorld(
  w: number,
  h: number,
  wall: Uint8Array,
  seed: number,
  paint?: (states: Float32Array, families?: Float32Array) => void,
): World {
  const n = w * h;
  let g = new Float32Array(n * STRIDE),
    g2 = new Float32Array(n * STRIDE),
    s = new Float32Array(n * 4),
    s2 = new Float32Array(n * 4),
    f = new Float32Array(n),
    f2 = new Float32Array(n),
    r = makeRng(seed),
    time = 0;
  const a = new Float64Array(4);
  const reset = (seed: number, spread = SPREAD) => {
    r = makeRng(seed);
    time = 0;
    s.fill(0);
    for (let i = 0; i < n; i++) f[i] = i + 1;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < WEIGHTS; k++) g[i * STRIDE + k] = gauss(r) * spread;
  };
  reset(seed);
  return {
    kind: "cpu",
    w,
    h,
    get time() {
      return time;
    },
    reset,
    step(p) {
      g2.set(g);
      s2.set(s);
      f2.set(f);
      for (let i = 0; i < n; i++) {
        if (wall[i]) continue;
        let from = i,
          best = 0,
          push = 0;
        for (let c = 0; c < RIVALS; c++) {
          const far = 1 + Math.floor(r() * p.reach);
          if (p.strangers && r() < p.strangers) {
            let j = Math.floor(r() * n);
            // Un tirage tombé dans un mur est refait : sinon, il y en aurait trop peu.
            for (let k = 0; k < 9 && wall[j]; k++) j = Math.floor(r() * n);
            if (!wall[j]) push += duel(g, j * STRIDE, g, i * STRIDE, p.rounds);
            continue;
          }
          const x = (i % w) + AROUND[c * 2] * far,
            y = Math.floor(i / w) + AROUND[c * 2 + 1] * far,
            j = (((y % h) + h) % h) * w + (((x % w) + w) % w);
          if (wall[j]) continue;
          const score = duel(g, j * STRIDE, g, i * STRIDE, p.rounds);
          push += score;
          if (score > best) {
            best = score;
            from = j;
          }
        }
        if (push <= p.margin * RIVALS) from = i;
        open(g, from * STRIDE, a);
        if (from !== i) {
          f2[i] = f[from];
          s2[i * 4] = a[0];
          s2[i * 4 + 1] = a[1];
          s2[i * 4 + 2] = 1;
          s2[i * 4 + 3] = s[from * 4 + 3];
          for (let k = 0; k < WEIGHTS; k++) {
            let v = g[from * STRIDE + k];
            if (r() < p.rate)
              v = Math.max(-LIMIT, Math.min(LIMIT, v + gauss(r) * p.strength));
            g2[i * STRIDE + k] = v;
          }
        } else {
          s2[i * 4] += (a[0] - s2[i * 4]) * 0.2;
          s2[i * 4 + 1] += (a[1] - s2[i * 4 + 1]) * 0.2;
          s2[i * 4 + 2] *= 0.93;
        }
      }
      [g, g2] = [g2, g];
      [s, s2] = [s2, s];
      [f, f2] = [f2, f];
      time++;
    },
    save: () => ({
      w,
      h,
      time,
      genomes: g.slice(),
      states: s.slice(),
      families: f.slice(),
    }),
    load(saved) {
      g.set(saved.genomes);
      s.set(saved.states);
      f.set(saved.families);
      time = saved.time;
    },
    pick(cells) {
      const out = new Float32Array(cells.length * STRIDE);
      cells.forEach(([x, y], k) => {
        const i = (y * w + x) * STRIDE;
        out.set(g.subarray(i, i + STRIDE), k * STRIDE);
      });
      return out;
    },
    drop(genomes, x, y, radius, tag) {
      const count = genomes.length / STRIDE;
      for (let i = 0; i < n; i++) {
        let dx = Math.abs((i % w) + 0.5 - x),
          dy = Math.abs(Math.floor(i / w) + 0.5 - y);
        dx = Math.min(dx, w - dx);
        dy = Math.min(dy, h - dy);
        if (Math.hypot(dx, dy) > radius) continue;
        const k = Math.floor(r() * count) * STRIDE;
        g.set(genomes.subarray(k, k + STRIDE), i * STRIDE);
        s.set([0, 0, 1, tag], i * 4);
        f[i] = SOWN + tag;
      }
    },
    states: () => s.slice(),
    count(tag, done, upTo = tag) {
      let cells = 0;
      for (let i = 0; i < n; i++)
        if (!wall[i] && s[i * 4 + 3] >= tag && s[i * 4 + 3] <= upTo) cells++;
      done(cells);
    },
    families: (done) => done(f.slice()),
    draw: (families) => paint?.(s, families ? f : undefined),
    dispose() {},
  };
}

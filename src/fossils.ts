// Les fossiles : des échantillons du monde, gardés intacts, et le tournoi qui les
// oppose. C'est ce tournoi qui dit si le temps apporte du progrès.
import { STRIDE, duel } from "./duel.js";

/** Bilan de A contre B : (victoires - défaites) / duels, entre -1 et 1. */
export function match(
  a: Float32Array,
  b: Float32Array,
  rounds: number,
): number {
  const n = a.length / STRIDE,
    m = b.length / STRIDE;
  let s = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      s += Math.sign(duel(a, i * STRIDE, b, j * STRIDE, rounds));
  return s / (n * m);
}

/**
 * Sépare un tableau en trois parts orthogonales : le niveau qui monte avec le
 * temps, les écarts de niveau sans direction, et les cycles.
 */
function split(m: number[][]) {
  const n = m.length,
    level = m.map((row) => row.reduce((a, b) => a + b, 0) / n),
    mid = (n - 1) / 2,
    spread = level.reduce((s, _, i) => s + (i - mid) ** 2, 0),
    slope = level.reduce((s, v, i) => s + v * (i - mid), 0) / spread,
    rest = level.map((v, i) => v - slope * (i - mid));
  return {
    slope,
    trend: m.map((_, i) => m.map((_, j) => slope * (i - j))),
    moods: m.map((_, i) => m.map((_, j) => rest[i] - rest[j])),
    cycles: m.map((row, i) => row.map((v, j) => v - level[i] + level[j])),
  };
}

const dot = (a: number[][], b: number[][]) =>
  a.reduce((s, row, i) => s + row.reduce((t, v, j) => t + v * b[i][j], 0), 0);

export type Shares = {
  /** Le récent bat l'ancien. */
  progress: number;
  /** Des époques plus fortes que d'autres, sans rapport avec le temps. */
  moods: number;
  /** A bat B, B bat C, C bat A. */
  cycles: number;
};

/**
 * D'où viennent les écarts entre époques ? Trois parts, de somme 1.
 *
 * Séparer une hiérarchie et des cycles est la décomposition de Hodge utilisée par
 * Balduzzi et al. (2019) ; la hiérarchie est ici coupée en deux selon le temps.
 *
 * On lui donne deux tournois joués par des combattants différents des mêmes
 * époques. Le hasard du tirage n'est pas commun aux deux : leur produit l'efface,
 * alors que le carré d'un seul tableau le compterait comme des cycles.
 */
export function explain(one: number[][], two: number[][]): Shares | null {
  const a = split(one),
    b = split(two),
    cycles = Math.max(0, dot(a.cycles, b.cycles));
  let progress = Math.max(0, dot(a.trend, b.trend)),
    moods = Math.max(0, dot(a.moods, b.moods));
  // Un niveau qui baisse avec le temps est un écart entre époques, pas un progrès.
  if (a.slope + b.slope < 0) {
    moods += progress;
    progress = 0;
  }
  const all = progress + moods + cycles;
  return all > 1e-9
    ? { progress: progress / all, moods: moods / all, cycles: cycles / all }
    : null;
}

/**
 * Le réseau de `past` qui marque le plus de points contre `present`. Sa part de
 * victoires se mesure ensuite sur `others` : ceux qui ont servi à le choisir le flattent.
 */
export function champion(
  past: Float32Array,
  present: Float32Array,
  others: Float32Array,
  rounds: number,
): { genome: Float32Array; wins: number } {
  const n = past.length / STRIDE,
    m = present.length / STRIDE;
  let best = -Infinity,
    at = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < m; j++)
      s += duel(past, i * STRIDE, present, j * STRIDE, rounds);
    if (s > best) {
      best = s;
      at = i;
    }
  }
  const genome = past.slice(at * STRIDE, (at + 1) * STRIDE);
  return { genome, wins: (match(genome, others, rounds) + 1) / 2 };
}

/**
 * Nombre efficace de lignées du premier jour (inverse de l'indice de Simpson) : vaut n
 * quand n lignées se partagent le monde à égalité. Même calcul que study/src/measure.rs.
 */
export function founders(ids: Float32Array): number {
  const size = new Map<number, number>();
  for (const id of ids) size.set(id, (size.get(id) ?? 0) + 1);
  let s = 0;
  for (const n of size.values()) s += (n / ids.length) ** 2;
  return 1 / s;
}

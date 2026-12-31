// Le duel. Deux réseaux se font face pendant quelques manches. À chaque manche,
// chacun choisit une direction sur un cercle. Un coup bat ceux qui le suivent
// dans le sens des aiguilles d'une montre : un pierre-feuille-ciseaux continu.
//
// Ce fichier est la version de référence, sur le processeur. Le même calcul est
// écrit en GLSL dans world-gpu.ts : toute modification doit être faite aux deux.

/** Texels RGBA d'un génome : 7 entrées → 4 neurones, 5 → 4 sorties, 1 ouverture. */
export const TEXELS = 13;
/** Nombre de poids utiles d'un réseau. */
export const WEIGHTS = TEXELS * 4;
/** Un génome occupe un carré de 4 × 4 texels dans l'atlas. */
export const SIDE = 4;
export const STRIDE = SIDE * SIDE * 4;
/** Les poids restent entre -LIMIT et LIMIT. */
export const LIMIT = 4;
/** Dispersion des poids au premier jour. */
export const SPREAD = 0.8;
/** Nombre de rivales affrontées par une case à chaque pas. */
export const RIVALS = 8;

export type Rng = () => number;

export function makeRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const gauss = (r: Rng) =>
  Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export type Four = Float64Array;

function unit(v: Four) {
  let n = Math.hypot(v[0], v[1]) + 1e-6;
  v[0] /= n;
  v[1] /= n;
  n = Math.hypot(v[2], v[3]) + 1e-6;
  v[2] /= n;
  v[3] /= n;
}

const hidden = new Float64Array(4);

/**
 * Coup suivant d'un réseau, à partir du dernier coup de l'autre et de lui-même.
 * out = (coup x, coup y, mémoire x, mémoire y). L'autre ne voit pas la mémoire.
 */
export function think(
  g: Float32Array,
  o: number,
  otherX: number,
  otherY: number,
  self: Four,
  out: Four,
) {
  const a = self[0],
    b = self[1],
    c = self[2],
    d = self[3];
  for (let k = 0; k < 4; k++)
    hidden[k] = Math.tanh(
      g[o + k] * otherX +
        g[o + 4 + k] * otherY +
        g[o + 8 + k] * a +
        g[o + 12 + k] * b +
        g[o + 16 + k] * c +
        g[o + 20 + k] * d +
        g[o + 24 + k],
    );
  for (let k = 0; k < 4; k++)
    out[k] =
      g[o + 28 + k] * hidden[0] +
      g[o + 32 + k] * hidden[1] +
      g[o + 36 + k] * hidden[2] +
      g[o + 40 + k] * hidden[3] +
      g[o + 44 + k];
  unit(out);
}

/** Coup d'ouverture, joué sans rien savoir de l'autre. */
export function open(g: Float32Array, o: number, out: Four) {
  for (let k = 0; k < 4; k++) out[k] = g[o + 48 + k];
  unit(out);
}

/** Points de A sur une manche, entre -1 et 1. */
export const points = (a: Four, b: Four) => a[0] * b[1] - a[1] * b[0];

const A = new Float64Array(4),
  B = new Float64Array(4),
  nA = new Float64Array(4),
  nB = new Float64Array(4);

/** Score moyen de A contre B, entre -1 et 1. Le duel de B contre A vaut l'opposé. */
export function duel(
  ga: Float32Array,
  oa: number,
  gb: Float32Array,
  ob: number,
  rounds: number,
): number {
  open(ga, oa, A);
  open(gb, ob, B);
  let s = points(A, B);
  for (let k = 1; k < rounds; k++) {
    think(ga, oa, B[0], B[1], A, nA);
    think(gb, ob, A[0], A[1], B, nB);
    A.set(nA);
    B.set(nB);
    s += points(A, B);
  }
  return s / rounds;
}

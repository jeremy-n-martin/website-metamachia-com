// Les dessins qui ne sont pas le monde : tableau des époques, courbe, poids.
import { WEIGHTS } from "./duel.js";
import { INK, css, type Rgb } from "./palette.js";
import { percent } from "./text.js";

const WIN: Rgb = [0.886, 0.239, 0.09],
  LOSE: Rgb = [0.196, 0.216, 0.839],
  EVEN: Rgb = [0.839, 0.824, 0.878];
/** Bilan à partir duquel la couleur est pleine : deux victoires sur trois. */
const FULL = 1 / 3;

export function balance(v: number): string {
  const k = Math.min(1, Math.abs(v) / FULL),
    to = v > 0 ? WIN : LOSE;
  return css(EVEN.map((c, i) => c + (to[i] - c) * k) as Rgb);
}

export type Grid = { size: number; left: number; bottom: number; cell: number };

/** Lignes : qui combat (le plus récent en haut). Colonnes : qui est affronté. */
export function drawMatrix(
  canvas: HTMLCanvasElement,
  m: (number | null)[][],
  labels?: string[],
  /** Rangs des époques nées sous de nouvelles lois. */
  cuts: number[] = [],
): Grid {
  // Le texte garde la même taille à l'écran, quelle que soit celle du tableau.
  const px = canvas.width / (canvas.clientWidth || canvas.width),
    n = m.length,
    left = labels ? 44 * px : 0,
    bottom = labels ? 22 * px : 0,
    size = canvas.width - left;
  if (labels) canvas.height = Math.round(size + bottom);
  const c = canvas.getContext("2d")!,
    cell = size / n,
    gap = labels ? 2 : 1;
  c.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const v = m[i][j];
      if (v === null) continue;
      c.fillStyle = balance(v);
      c.fillRect(left + j * cell, (n - 1 - i) * cell, cell - gap, cell - gap);
    }
  c.fillStyle = "#150f1f";
  for (const k of cuts) {
    c.fillRect(left + k * cell - gap - px, 0, 2 * px + gap, size);
    c.fillRect(left, (n - k) * cell - gap - px, size, 2 * px + gap);
  }
  if (labels) {
    c.fillStyle = "#5d556b";
    c.font = `${12 * px}px Archivo, sans-serif`;
    c.textBaseline = "middle";
    const every = Math.ceil(n / 6);
    for (let i = 0; i < n; i += every) {
      c.textAlign = "right";
      c.fillText(labels[i], left - 6 * px, (n - 0.5 - i) * cell);
      c.textAlign = "center";
      c.fillText(labels[i], left + (i + 0.5) * cell, n * cell + 13 * px);
    }
  }
  return { size: n, left, bottom, cell };
}

export function drawSpark(
  canvas: HTMLCanvasElement,
  shares: number[],
  total: number,
) {
  const c = canvas.getContext("2d")!,
    { width: w, height: h } = canvas,
    top = Math.max(0.05, ...shares);
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#4a4259";
  c.fillRect(0, h - 2, w, 2);
  c.strokeStyle = "#fff";
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.beginPath();
  shares.forEach((v, i) => {
    const x = 2 + (i / total) * (w - 4),
      y = h - 3 - (v / top) * (h - 8);
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
  c.stroke();
}

/**
 * Les familles qui restent, de toutes en haut à une seule en bas. Les deux axes sont
 * logarithmiques : l'essentiel se joue dans les premières secondes.
 */
export function drawFall(
  canvas: HTMLCanvasElement,
  past: [time: number, families: number][],
  start: number,
) {
  const c = canvas.getContext("2d")!,
    { width: w, height: h } = canvas,
    end = Math.log(Math.max(240, past.at(-1)![0]));
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#4a4259";
  c.fillRect(0, h - 2, w, 2);
  c.strokeStyle = "#fff";
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.beginPath();
  for (const [time, families] of past)
    c.lineTo(
      2 + (Math.log(time) / end) * (w - 4),
      h - 4 - (Math.log(families) / Math.log(start)) * (h - 8),
    );
  c.stroke();
}

/** La frontière entre deux camps, de gauche à droite : le premier au-dessus, le second en dessous. */
export function drawFront(
  canvas: HTMLCanvasElement,
  past: [time: number, share: number][],
  length: number,
  colors: [string, string],
) {
  const c = canvas.getContext("2d")!,
    { width: w, height: h } = canvas,
    end = Math.max(length, past.at(-1)![0]);
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#3a3348";
  c.fillRect(0, h / 2 - 1, w, 2);
  for (const [k, color] of colors.entries()) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, k ? h : 0);
    for (const [time, share] of past) c.lineTo((time / end) * w, share * h);
    c.lineTo((past.at(-1)![0] / end) * w, k ? h : 0);
    c.fill();
  }
}

/** Les poids d'un réseau : un carré par nombre, plus il est foncé, plus il pèse. */
export function drawWeights(canvas: HTMLCanvasElement, g: Float32Array) {
  const c = canvas.getContext("2d")!,
    cell = canvas.height / 4;
  c.clearRect(0, 0, canvas.width, canvas.height);
  for (let k = 0; k < WEIGHTS; k++) {
    // Pas de couleur ici : dans le duel, une couleur est toujours une direction.
    c.fillStyle = css(INK, 0.08 + 0.92 * Math.min(1, Math.abs(g[k]) / 1.6));
    c.fillRect((k >> 2) * cell, (k & 3) * cell, cell - 1, cell - 1);
  }
}

/** Les victoires d'un attaquant à l'entraînement, tour après tour, de 0 à 100 %. */
export function drawClimb(
  canvas: HTMLCanvasElement,
  wins: number[],
  total: number,
) {
  const px = canvas.width / (canvas.clientWidth || canvas.width),
    c = canvas.getContext("2d")!,
    { width: w, height: h } = canvas,
    left = 48 * px,
    y = (v: number) => h - 8 * px - v * (h - 16 * px),
    x = (i: number) => left + (i / (total - 1)) * (w - left - 6 * px);
  c.clearRect(0, 0, w, h);
  c.font = `${13 * px}px Archivo, sans-serif`;
  c.textAlign = "right";
  c.textBaseline = "middle";
  for (const v of [0, 0.5, 1]) {
    c.fillStyle = v === 0.5 ? "#5d556b" : "#cbc6d6";
    c.fillRect(left, y(v), w - left, px);
    c.fillStyle = "#5d556b";
    c.fillText(percent(v), left - 8 * px, y(v));
  }
  c.strokeStyle = "#150f1f";
  c.lineWidth = 2.5 * px;
  c.lineJoin = "round";
  c.beginPath();
  wins.forEach((v, i) => c.lineTo(x(i), y(v)));
  c.stroke();
}

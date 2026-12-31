// Un attaquant : un réseau du même format, entraîné exprès contre des habitants.
// La méthode est MA-ES (Beyer et Sendhoff, 2017), la même que dans study/src/measure.rs :
// à chaque tour, on tire des variantes du réseau et l'on se rapproche des meilleures.
import {
  LIMIT,
  SPREAD,
  STRIDE,
  WEIGHTS,
  duel,
  gauss,
  type Rng,
} from "./duel.js";

const N = WEIGHTS,
  TRIES = 24,
  BEST = TRIES / 2;

export type Attempt = {
  /** Meilleur réseau trouvé jusqu'ici, et son avance moyenne, de -1 à 1. */
  genome: Float32Array;
  score: number;
};

/** S'entraîne contre `targets`. Rend la main après chaque essai, pour ne pas bloquer la page. */
export function* train(
  targets: Float32Array,
  rounds: number,
  turns: number,
  r: Rng,
): Generator<Attempt, Attempt> {
  const count = targets.length / STRIDE,
    raw = Array.from({ length: BEST }, (_, i) =>
      Math.log((BEST + 0.5) / (i + 1)),
    ),
    sum = raw.reduce((a, b) => a + b),
    weights = raw.map((v) => v / sum),
    mass = 1 / weights.reduce((a, w) => a + w * w, 0),
    cs = (mass + 2) / (N + mass + 5),
    c1 = 2 / ((N + 1.3) ** 2 + mass),
    cw = Math.min(1 - c1, (2 * (mass + 1 / mass - 2)) / ((N + 2) ** 2 + mass)),
    damp = 1 + cs + 2 * Math.max(0, Math.sqrt((mass - 1) / (N + 1)) - 1),
    chi = Math.sqrt(N) * (1 - 1 / (4 * N) + 1 / (21 * N * N)),
    center = Float64Array.from({ length: N }, () => gauss(r) * SPREAD),
    m = new Float64Array(N * N),
    path = new Float64Array(N),
    clamp = (v: number) => Math.max(-LIMIT, Math.min(LIMIT, v));
  for (let i = 0; i < N; i++) m[i * N + i] = 1;
  const score = (g: Float32Array) => {
    let s = 0;
    for (let j = 0; j < count; j++)
      s += duel(g, 0, targets, j * STRIDE, rounds);
    return s / count;
  };
  const first = new Float32Array(STRIDE);
  first.set(center);
  let best: Attempt = { genome: first, score: score(first) },
    sigma = 0.3;
  for (let turn = 0; turn < turns; turn++) {
    const all: { f: number; z: Float64Array; d: Float64Array }[] = [];
    for (let t = 0; t < TRIES; t++) {
      const z = Float64Array.from({ length: N }, () => gauss(r)),
        d = new Float64Array(N),
        g = new Float32Array(STRIDE);
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) d[i] += m[i * N + j] * z[j];
        g[i] = clamp(center[i] + sigma * d[i]);
      }
      const f = score(g);
      if (f > best.score) best = { genome: g, score: f };
      all.push({ f, z, d });
      yield best;
    }
    all.sort((a, b) => b.f - a.f);
    const mean = new Float64Array(N);
    weights.forEach((w, i) => {
      for (let k = 0; k < N; k++) {
        center[k] += sigma * w * all[i].d[k];
        mean[k] += w * all[i].z[k];
      }
    });
    const pull = Math.sqrt(mass * cs * (2 - cs));
    for (let k = 0; k < N; k++) {
      center[k] = clamp(center[k]);
      path[k] = (1 - cs) * path[k] + pull * mean[k];
    }
    const along = new Float64Array(N);
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) along[i] += m[i * N + j] * path[j];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        let v =
          m[i * N + j] * (1 - c1 / 2 - cw / 2) + (c1 / 2) * along[i] * path[j];
        for (let t = 0; t < BEST; t++)
          v += (cw / 2) * weights[t] * all[t].d[i] * all[t].z[j];
        m[i * N + j] = v;
      }
    const length = Math.sqrt(path.reduce((a, v) => a + v * v, 0));
    sigma = Math.max(
      1e-4,
      Math.min(2, sigma * Math.exp((cs / damp) * (length / chi - 1))),
    );
  }
  return best;
}

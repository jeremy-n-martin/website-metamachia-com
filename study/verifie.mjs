// Écrit ce que donne le code du site (src/duel.ts, src/world.ts) pour que Rust s'y compare.
// Usage : node study/verifie.mjs <dossier de sortie> [dossier compilé, « dist » par défaut]
// (après `npx tsc -p tsconfig.json`). Si le monde connaît la ligue, elle est vérifiée aussi.
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const out = process.argv[2],
  from = (f) => import(pathToFileURL(resolve(process.argv[3] ?? "dist", "src", f)).href);
const { STRIDE, WEIGHTS, duel, gauss, makeRng } = await from("duel.js");
const { DEFAULTS, createCpuWorld } = await from("world.js");
mkdirSync(out, { recursive: true });
const save = (name, a) =>
  writeFileSync(`${out}/${name}`, Buffer.from(a.buffer, a.byteOffset, a.byteLength));

// 1. 20 000 duels entre réseaux au hasard, dont une moitié aux poids larges (saturation).
const N = 20000,
  r = makeRng(2026),
  g = new Float32Array(N * 2 * STRIDE),
  s = new Float64Array(N);
for (let i = 0; i < 2 * N; i++)
  for (let k = 0; k < WEIGHTS; k++)
    g[i * STRIDE + k] = Math.max(-4, Math.min(4, gauss(r) * (i % 4 < 2 ? 0.8 : 2)));
for (let i = 0; i < N; i++) s[i] = duel(g, 2 * i * STRIDE, g, (2 * i + 1) * STRIDE, 8);
save("duels-genomes.f32", g);
save("duels-scores.f64", s);

// 2. Des mondes entiers, tirage par tirage, avec un mur et beaucoup de mutations.
const worlds = [
  { name: "a", w: 48, h: 40, seed: 11, steps: 400, p: DEFAULTS },
  { name: "b", w: 40, h: 40, seed: 12, steps: 400, p: { ...DEFAULTS, reach: 1, rate: 0.002 } },
  { name: "c", w: 40, h: 48, seed: 13, steps: 400, p: { ...DEFAULTS, reach: 12, rate: 0.0005 } },
];
if ("league" in DEFAULTS)
  worlds.push({ name: "d", w: 40, h: 40, seed: 14, steps: 400, p: { ...DEFAULTS, rate: 0.0005, league: 0.25 } });
for (const { name, w, h, seed, steps, p } of worlds) {
  const wall = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) wall[7 * w + x] = 255;
  const world = createCpuWorld(w, h, wall, seed);
  // Fossiles : les 128 premiers réseaux du premier test.
  if (p.league) world.remember(g.slice(0, 128 * STRIDE));
  for (let k = 0; k < steps; k++) world.step(p);
  const cells = Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]);
  save(`monde-${name}.f32`, world.pick(cells));
}
writeFileSync(
  `${out}/mondes.txt`,
  worlds.map(({ name, w, h, seed, steps, p }) => [name, w, h, seed, steps, p.reach, p.margin, p.rate, p.strength, p.league ?? 0].join(" ")).join("\n"),
);

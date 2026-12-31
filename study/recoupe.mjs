// Recoupe les résultats de Rust avec le code du site : mêmes fossiles, mais duels,
// tournoi et `explain` de src/. Usage : node study/recoupe.mjs <dossier des données> [mondes par condition]
import { readFileSync, readdirSync } from "node:fs";
import { STRIDE, duel } from "../dist/src/duel.js";
import { explain, match } from "../dist/src/fossils.js";

const [, , data, count = "3"] = process.argv;
const load = (path) => {
  const b = readFileSync(path),
    raw = new Float32Array(b.buffer, b.byteOffset, b.length / 4),
    n = raw.length / 52,
    g = new Float32Array(n * STRIDE);
  for (let i = 0; i < n; i++) g.set(raw.subarray(i * 52, i * 52 + 52), i * STRIDE);
  return (a, z) => g.subarray(a * STRIDE, z * STRIDE);
};
const seen = {};
let worst = 0;
for (const f of readdirSync(`${data}/A`).filter((f) => f.endsWith(".json")).sort()) {
  const base = `${data}/A/${f.slice(0, -5)}`,
    r = JSON.parse(readFileSync(`${base}.json`, "utf8"));
  if ((seen[r.cond] = (seen[r.cond] ?? 0) + 1) > Number(count)) continue;
  const nets = load(`${base}.bin`);
  // Le tournoi du site, 32 contre 32, deux fois.
  const era = (e, h) => nets(e * 256 + h * 128, e * 256 + h * 128 + 32);
  const table = (h) => {
    const m = Array.from({ length: r.eras }, () => Array(r.eras).fill(0));
    for (let i = 0; i < r.eras; i++)
      for (let j = 0; j < i; j++) m[j][i] = -(m[i][j] = match(era(i, h), era(j, h), 8));
    return m;
  };
  const s = explain(table(0), table(1)),
    mine = [s.progress, s.moods, s.cycles];
  const gap = Math.max(...mine.map((v, k) => Math.abs(v - r.shares_site[k])));
  let attack = "";
  try {
    const a = JSON.parse(readFileSync(`${base}.attaque`, "utf8")),
      g = new Float32Array(STRIDE),
      last = r.eras * 256;
    g.set(a.poids);
    let sum = 0;
    for (let k = 512; k < 1024; k++) sum += duel(g, 0, nets(last + k, last + k + 1), 0, 8);
    attack = ` attaquante ${(sum / 512).toFixed(5)} (Rust ${a.score})`;
    worst = Math.max(worst, Math.abs(sum / 512 - a.score));
  } catch {}
  worst = Math.max(worst, gap);
  console.log(`${r.cond}-${r.seed} parts ${mine.map((v) => v.toFixed(4))} écart ${gap.toExponential(1)}${attack}`);
}
console.log(`écart maximal ${worst.toExponential(2)}`);

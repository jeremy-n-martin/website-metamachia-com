// Tire des données brutes le parcours de chacune des 24 populations de référence, époque
// par époque. Usage : node study/trajectoires.mjs <dossier des données>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const dir = `${process.argv[2]}/A`,
  round = (v, k) => Number(v.toFixed(k)),
  out = {
    generations_par_epoque: 240,
    graines: [],
    premier_jour: [],
    fondateurs: [],
    conquetes: [],
  };
for (const f of readdirSync(dir)
  .filter((f) => /^aucune-q0-p3-m1-\d+\.json$/.test(f))
  .sort()) {
  const r = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  out.graines.push(r.seed);
  // m1 et m2 : triangles bas de deux tournois, ligne par ligne. La première colonne est le premier jour.
  out.premier_jour.push(
    Array.from({ length: r.eras }, (_, i) => {
      const k = (i * (i - 1)) / 2;
      return i ? round(50 + 25 * (r.m1[k] + r.m2[k]), 1) : 50;
    }),
  );
  out.fondateurs.push(r.founders.map((v) => round(v, 2)));
  out.conquetes.push(r.conquests.map((v) => round(v * 100, 1)));
}
writeFileSync("study/results/trajectoires.json", JSON.stringify(out) + "\n");

// Tire des résultats de l'étude les seuls chiffres que montre le site.
// À relancer quand study/results/ change : node scripts/study-data.mjs
import { readFile, writeFile } from "node:fs/promises";
const read = async (name) =>
  JSON.parse(await readFile(`study/results/${name}.json`, "utf8"));
const league = await read("ligue"),
  curves = await read("courbes"),
  { attaquantes } = await read("reveil"),
  eras = await read("epoques"),
  laws = await read("lois"),
  paths = await read("trajectoires");
const KEYS = {
  site: "aucune-q0-p3-m1",
  empty: "vide-q0.25-p3-m1",
  random: "hasard-q0.25-p3-m1",
  past: "passe-q0.25-p3-m1",
  far: "vivante-q0.25-p3-m1",
};
const measures = {
  worst: "pire_epoque",
  strangers: "inconnues",
  attacker: "exploit_victoires",
};
const data = {
  worlds: league.conditions[0].mondes,
  span: curves.generations_par_epoque,
  /** Parcours des 24 populations de référence, époque par époque. */
  paths: {
    first: paths.premier_jour,
    founders: paths.fondateurs,
    conquests: paths.conquetes,
  },
  /** Triangle bas du tournoi moyen entre époques, ligne par ligne, en % de victoires. */
  matrix: eras.tableaux[KEYS.site].moyenne,
  shares: league.conditions[0].parts,
  /** Les six comparaisons prévues au plan : écart, bornes à 99 %. */
  planned: league.principales.map((c) => ({
    measure: c.mesure,
    against: c.b === KEYS.site ? "site" : "far",
    gap: [c.ecart, c.bas, c.haut],
    verdict: c.verdict,
  })),
  /** Score de l'attaquant selon la portée et les mutations, 4 populations par case. */
  laws: laws.cases.map((c) => [c.portee, c.mutation, c.exploitabilite]),
  /** Victoires contre une époque plus vieille de 1, 2, 3… époques : moyenne, bas, haut. */
  age: curves.conditions[KEYS.site].selon_anciennete,
  /** Attaquants lâchés : la plus grande part du monde prise, en %. */
  released: Object.fromEntries(
    ["site", "past", "far"].map((k) => {
      const c = attaquantes[KEYS[k]];
      return [k, { mean: c.pic, peaks: c.points.map((p) => p[1]) }];
    }),
  ),
  conditions: Object.fromEntries(
    Object.entries(KEYS).map(([k, name]) => {
      const c = league.conditions.find((c) => c.condition === name);
      return [
        k,
        Object.fromEntries(
          Object.entries(measures).map(([m, key]) => [m, c.mesures[key]]),
        ),
      ];
    }),
  ),
};
await writeFile(
  "src/study-data.ts",
  `// Fabriqué par scripts/study-data.mjs à partir de study/results/.\nexport const data = ${JSON.stringify(data)};\n`,
);

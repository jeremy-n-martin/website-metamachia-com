// Les familles : chaque case du premier jour fonde la sienne, et le monde les perd une à une.
// main.ts ne connaît que l'objet rendu par createKin.
import { drawFall } from "./charts.js";
import { num, percent, t } from "./text.js";
import type { World } from "./world.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

type Census = { families: number; top: number; id: number };

/** Compte les familles des cases habitées. Les numéros sont des entiers positifs. */
export function census(ids: Float32Array, living: number[]): Census {
  let most = 0,
    families = 0,
    id = 0;
  for (const i of living) if (ids[i] > most) most = ids[i];
  const size = new Uint32Array(most + 1);
  for (const i of living) {
    if (!size[ids[i]]++) families++;
    if (size[ids[i]] > size[id]) id = ids[i];
  }
  return { families, top: size[id] / (living.length || 1), id };
}

export function createKin(host: {
  world(): World;
  /** Les cases habitées. */
  living(): number[];
  /** Le panneau montre les familles, ou revient à ce qu'il disait. */
  shown(on: boolean): void;
  /** Montre la case où vivait l'ancêtre commun. */
  point(x: number, y: number): void;
}) {
  let on = false,
    /** Cases habitées au premier jour. */
    start = 0,
    /** Le monde a changé de taille : on ne sait plus où vivaient les fondateurs. */
    moved = false,
    asked: object | null = null,
    past: [time: number, families: number][] = [],
    last: Census | null = null,
    /** Heure du dernier anneau, 0 s'il n'y en a pas encore eu. */
    pointed = 0;

  function paint() {
    if (!on || !last) return;
    const { families, top, id } = last,
      world = host.world(),
      late = id > world.w * world.h,
      one = families === 1;
    $("kinCount").textContent = num(families);
    $("kinText").textContent = one
      ? late
        ? t.kinLate
        : t.kinOne(num(start))
      : t.kin(num(start), percent(top));
    drawFall($<HTMLCanvasElement>("fall"), past, start);
    const now = performance.now();
    if (!one || (pointed && now - pointed < 4000)) return;
    if (!pointed) $("news").textContent = `1 ${$("kinText").textContent}`;
    pointed = now;
    if (!late && !moved)
      host.point(
        ((id - 1) % world.w) + 0.5,
        Math.floor((id - 1) / world.w) + 0.5,
      );
  }

  function toggle(next: boolean) {
    if (on === next) return;
    on = next;
    pointed = 0;
    $("families").setAttribute("aria-pressed", String(on));
    $("kin").hidden = !on;
    host.shown(on);
    paint();
  }
  $("families").addEventListener("click", () => toggle(!on));

  return {
    on: () => on,
    toggle,
    /** Un monde neuf : chaque case refonde sa famille. */
    reset(cells: number) {
      start = cells;
      moved = false;
      pointed = 0;
      asked = null;
      past = [[1, cells]];
      last = { families: cells, top: 1 / cells, id: 1 };
      paint();
    },
    /** Le même monde, replanté dans une grille d'une autre taille. */
    resized() {
      moved = true;
      asked = null;
    },
    /** À appeler à chaque génération. Une seule question à la fois à la carte graphique. */
    advance(time: number) {
      if (asked || time % (time <= 240 ? 10 : 30)) return;
      const mine = (asked = {});
      host.world().families((ids) => {
        if (asked !== mine) return;
        asked = null;
        last = census(ids, host.living());
        past.push([time, last.families]);
        // La courbe garde assez de points pour sa largeur, pas davantage.
        if (past.length > 600) past = past.filter((_, i) => i % 2 === 0);
        paint();
      });
    },
  };
}

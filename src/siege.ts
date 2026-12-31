// Le siège : le navigateur entraîne un attaquant contre ce monde, puis le visiteur l'y lâche.
// main.ts ne connaît que l'objet rendu par createSiege.
import { train, type Attempt } from "./attack.js";
import { drawClimb, drawWeights } from "./charts.js";
import { STRIDE, duel, makeRng } from "./duel.js";
import { num, percent, t } from "./text.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Tours d'entraînement. Au-delà, l'attaquant ne gagne presque plus rien. */
const TURNS = 150;
/** Variantes essayées par tour, voir attack.ts. */
const TRIES = 24;
/** Un quart de rivales venues de loin, comme dans l'étude. */
export const OPEN = 0.25;

export function createSiege(host: {
  rounds: number;
  /** 64 habitants tirés au sort. */
  sample(): Float32Array;
  /** Le réseau à lâcher a changé, ou n'existe plus. */
  armed(genome: Float32Array | null): void;
  release(): void;
  /** Le monde s'arrête : en quatre secondes, il aurait déjà appris à parer. */
  hold(): void;
  /** Recommence un monde, avec ou sans rivales venues de loin. */
  restart(open: boolean): void;
}) {
  let work: Generator<Attempt, Attempt> | null = null,
    /** Un entraînement est demandé, mais ses cibles ne sont pas encore tirées. */
    wanted = false,
    judges = new Float32Array(0),
    tries = 0,
    climb: number[] = [],
    open = false;
  /** Plus grande part du monde prise par chaque attaquant lâché. */
  const peaks: Record<"closed" | "open" | "mixed", number[]> = {
    closed: [],
    open: [],
    mixed: [],
  };

  /** Part de victoires contre des habitants qui n'ont pas servi à l'entraîner. */
  function wins(g: Float32Array) {
    const n = judges.length / STRIDE;
    let won = 0;
    for (let j = 0; j < n; j++)
      if (duel(g, 0, judges, j * STRIDE, host.rounds) > 0) won++;
    return won / n;
  }

  function start() {
    wanted = true;
    tries = 0;
    climb = [];
    host.hold();
    host.armed(null);
    $("assault").hidden = true;
    $<HTMLButtonElement>("train").disabled = true;
  }

  /** Deux tirages d'habitants à la suite. */
  function crowd() {
    const a = host.sample(),
      b = host.sample(),
      all = new Float32Array(a.length + b.length);
    all.set(a);
    all.set(b, a.length);
    return all;
  }

  /** Quelques essais par image : la page reste vive pendant l'entraînement. */
  function advance() {
    if (wanted) {
      wanted = false;
      judges = crowd();
      work = train(
        crowd(),
        host.rounds,
        TURNS,
        makeRng((Math.random() * 2 ** 32) >>> 0),
      );
    }
    if (!work) return;
    const until = performance.now() + 8;
    for (let k = 0; k < 2 * TRIES && performance.now() < until; k++) {
      const { value, done } = work.next();
      if (!done) tries++;
      if (!done && tries % TRIES) continue;
      if (!done) climb.push(wins(value.genome));
      show(value);
      if (!done) continue;
      work = null;
      $("assault").hidden = false;
      $<HTMLButtonElement>("train").disabled = false;
      $("train").textContent = t.trainAgain;
      $("siegeNews").textContent = $("siegeText").textContent;
      host.armed(value.genome);
      return;
    }
  }

  function show({ genome }: Attempt) {
    const last = climb.at(-1) ?? 0;
    drawClimb($<HTMLCanvasElement>("climb"), climb, TURNS);
    drawWeights($<HTMLCanvasElement>("siegeBrain"), genome);
    $("siegeText").textContent =
      climb.length < TURNS
        ? t.training(num(climb.length), num(TURNS), percent(last))
        : t.trained(percent(last), num(TURNS * TRIES));
  }

  /** Avant tout entraînement : une courbe vide et un réseau sans poids. */
  function blank() {
    climb = [];
    drawClimb($<HTMLCanvasElement>("climb"), climb, TURNS);
    drawWeights($<HTMLCanvasElement>("siegeBrain"), new Float32Array(STRIDE));
    $("siegeText").textContent = t.untrained;
  }

  function tally() {
    const rows = (["closed", "open", "mixed"] as const)
      .filter((k) => peaks[k].length)
      .map((k) => {
        const row = document.createElement("li"),
          name = document.createElement("span"),
          bars = document.createElement("div");
        name.textContent = t.worlds[k];
        bars.append(
          ...peaks[k].slice(-6).map((v) => {
            const line = document.createElement("p"),
              bar = document.createElement("i");
            bar.className = k;
            bar.style.width = `${Math.max(0.5, v * 80)}%`;
            line.append(bar, percent(v));
            return line;
          }),
        );
        row.append(name, bars);
        return row;
      });
    $("sieges").replaceChildren(...rows);
    $("siegesTitle").hidden = !rows.length;
  }

  function opened(on: boolean) {
    open = on;
    $("reopen").textContent = on ? t.close : t.open;
  }

  $("train").addEventListener("click", start);
  $("assault").addEventListener("click", () => host.release());
  $("reopen").addEventListener("click", () => host.restart(!open));

  return {
    advance,
    opened,
    /** Un attaquant lâché a fini sa course. */
    record(kind: keyof typeof peaks, peak: number) {
      peaks[kind].push(peak);
      tally();
    },
    /** Les autres lois ont changé : les sièges passés ne se comparent plus. */
    forget() {
      peaks.closed = [];
      peaks.open = [];
      peaks.mixed = [];
      tally();
    },
    /** Ce monde n'existe plus : son attaquant non plus. */
    reset() {
      work = null;
      wanted = false;
      host.armed(null);
      blank();
      $("assault").hidden = true;
      $<HTMLButtonElement>("train").disabled = false;
      $("train").textContent = t.train;
    },
  };
}

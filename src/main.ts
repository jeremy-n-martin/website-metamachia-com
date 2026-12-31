import { STRIDE } from "./duel.js";
import { champion, explain, match } from "./fossils.js";
import { carve } from "./lettering.js";
import { INK, cellColor, css, wheel } from "./palette.js";
import { drawMatrix, drawSpark, type Grid } from "./charts.js";
import { decode } from "./double.js";
import { createPlay } from "./play.js";
import { DEFAULTS, createCpuWorld, type Params, type World } from "./world.js";
import { createGpuWorld } from "./world-gpu.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const num = (n: number) => Math.round(n).toLocaleString("fr-FR");
const percent = (v: number) =>
  v > 0 && v < 0.01 ? "< 1 %" : `${Math.round(v * 100)} %`;

/** Une époque mise de côté : ses combattants, en deux équipes, et son image. */
type Era = { time: number; fighters: Float32Array; tile: HTMLButtonElement };
/** Le double d’un joueur : un seul réseau, prêt à être lâché. */
type Double = { genome: Float32Array; who: string; tile: HTMLButtonElement };
type Trial = {
  tag: number;
  /** Qui est réveillé ou lâché, et son époque si c’est un ancêtre. */
  who: string;
  era: number | null;
  wins: number;
  born: number;
  shares: number[];
  peak: number;
  done: boolean;
};

const FIGHTERS = 64;
const HALF = (FIGHTERS / 2) * STRIDE;
const MAX_ERAS = 24;
const FIRST_SPAN = 240;
const TRIAL_LENGTH = 480;
const TRIAL_EVERY = 8;
/** Beaucoup de lignées s’éteignent en moins de vingt générations : on les suit au ralenti. */
const TRIAL_START = 64;

const stage = $("stage"),
  panel = $("panel"),
  tiles = $("tiles"),
  matrixCanvas = $<HTMLCanvasElement>("matrix");
let canvas = $<HTMLCanvasElement>("world");

const params: Params = { ...DEFAULTS };
let world: World,
  wall: Uint8Array,
  living: number[] = [],
  cell = 4,
  eras: Era[] = [],
  /** Deux tournois séparés ; null tant que le duel n’a pas été joué. */
  results: (number | null)[][][] = [[], []],
  span = FIRST_SPAN,
  chosen: Era | Double | null = null,
  /** Celui du visiteur, et celui reçu par un lien. */
  doubles: { mine?: Double; guest?: Double } = {},
  trial: Trial | null = null,
  nextTag = 1,
  running = true,
  fast = false,
  grid: Grid | null = null;

// ---------------------------------------------------------------- Le monde

function build() {
  const width = stage.clientWidth,
    height =
      stage.clientHeight -
      document.querySelector<HTMLElement>(".bar")!.clientHeight;
  // Un monde trop petit finit avalé par un seul empire : les cases y sont plus fines.
  const narrow = width < 700;
  cell = narrow ? 2 : 4;
  while ((width / cell) * (height / cell) > 90000) cell++;
  const w = Math.ceil(width / cell),
    h = Math.ceil(height / cell);
  wall = new Uint8Array(w * h);
  const margin = Math.round((narrow ? 20 : 32) / cell);
  carve(
    wall,
    w,
    h,
    narrow ? ["META", "MACHIA"] : ["METAMACHIA"],
    margin,
    margin,
    w - 2 * margin,
  );
  const top = Math.floor(panel.offsetTop / cell),
    right = Math.min(w, Math.ceil(panel.offsetWidth / cell));
  for (let y = top; y < h; y++) wall.fill(255, y * w, y * w + right);
  living = [];
  for (let i = 0; i < w * h; i++) if (!wall[i]) living.push(i);

  world?.dispose();
  const fresh = canvas.cloneNode() as HTMLCanvasElement;
  canvas.replaceWith(fresh);
  canvas = fresh;
  listen();
  canvas.style.width = `${w * cell}px`;
  canvas.style.height = `${h * cell}px`;
  canvas.width = w;
  canvas.height = h;
  const seed = (Math.random() * 2 ** 32) >>> 0;
  let made: World | null = null;
  try {
    if (!new URLSearchParams(location.search).has("cpu"))
      made = createGpuWorld(canvas, w, h, wall, seed);
  } catch (error) {
    console.warn(
      "Carte graphique indisponible, calcul sur le processeur.",
      error,
    );
  }
  world = made ?? slowWorld(seed);
  $("count").textContent = num(living.length);
  restart();
}

function listen() {
  canvas.addEventListener("click", onWorldClick);
  // Un téléphone peut retirer la carte graphique à une page en veille.
  canvas.addEventListener("webglcontextlost", (e) => {
    if (e.target === canvas) setTimeout(build, 500);
  });
}

/** Secours sans WebGL 2 : un monde plus petit, étiré à l’écran. */
function slowWorld(seed: number): World {
  const old = { w: canvas.width, h: canvas.height },
    k = Math.max(1, Math.ceil(Math.sqrt((old.w * old.h) / 3500))),
    w = Math.floor(old.w / k),
    h = Math.floor(old.h / k),
    small = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) small[y * w + x] = wall[y * k * old.w + x * k];
  wall = small;
  living = [];
  for (let i = 0; i < w * h; i++) if (!wall[i]) living.push(i);
  cell *= k;
  const fresh = canvas.cloneNode() as HTMLCanvasElement;
  canvas.replaceWith(fresh);
  canvas = fresh;
  listen();
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w * cell}px`;
  canvas.style.height = `${h * cell}px`;
  const c = canvas.getContext("2d", { alpha: false })!,
    image = c.createImageData(w, h);
  return createCpuWorld(w, h, wall, seed, (s, tag) => {
    for (let i = 0; i < w * h; i++) {
      const focus = tag ? (Math.round(s[i * 4 + 3]) === tag ? 1 : -1) : 0,
        o = wall[i]
          ? INK
          : cellColor(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], focus);
      image.data.set([o[0] * 255, o[1] * 255, o[2] * 255, 255], i * 4);
    }
    c.putImageData(image, 0, 0);
  });
}

function restart() {
  eras = [];
  results = [[], []];
  span = world.kind === "gpu" ? FIRST_SPAN : FIRST_SPAN / 4;
  if (chosen && "time" in chosen) chosen = null;
  trial = null;
  tiles.replaceChildren(...Object.values(doubles).map((d) => d.tile));
  tell("Laissez-leur quelques secondes pour former des empires.");
  $("split").hidden = true;
  $("result").textContent = "Le tournoi commence avec la quatrième époque.";
  paintMatrix();
  world.draw(0);
  keepEra();
}

const cellAt = (i: number): [number, number] => [
  i % world.w,
  Math.floor(i / world.w),
];
const sample = () =>
  world.pick(
    Array.from({ length: FIGHTERS }, () =>
      cellAt(living[Math.floor(Math.random() * living.length)]),
    ),
  );

// ------------------------------------------------------------ Les fossiles

function keepEra() {
  if (eras.length === MAX_ERAS) thin();
  const time = world.time,
    tile = document.createElement("button"),
    picture = document.createElement("canvas"),
    era: Era = { time, fighters: sample(), tile };
  picture.width = picture.height = 22;
  // Au tout premier instant, personne n’a encore joué : on attend quelques coups.
  if (!time) for (let k = 0; k < 3; k++) world.step(params);
  const [x, y] = openPlace(22);
  world.draw(0);
  picture.getContext("2d")!.drawImage(canvas, x, y, 22, 22, 0, 0, 22, 22);
  tile.type = "button";
  tile.append(picture, num(time));
  tile.setAttribute("aria-label", `Choisir la génération ${num(time)}`);
  tile.addEventListener("click", () => choose(era));
  tiles.append(tile);
  tiles.scrollLeft = tiles.scrollWidth;
  eras.push(era);
  for (const m of results) {
    m.forEach((row) => row.push(null));
    m.push(eras.map((_, i) => (i === eras.length - 1 ? 0 : null)));
  }
  if (eras.length <= 2 && !(chosen && "who" in chosen)) choose(era, true);
  if (eras.length === 2 && !trial) tell(invitation());
}

/** Quand la frise est pleine, on garde une époque sur deux et on espace les suivantes. */
function thin() {
  const keep = (_: unknown, i: number) => i % 2 === 0;
  eras.filter((e, i) => !keep(e, i)).forEach((e) => e.tile.remove());
  if (chosen && "time" in chosen && !eras.filter(keep).includes(chosen))
    choose(eras[2]);
  eras = eras.filter(keep);
  results = results.map((m) => m.filter(keep).map((row) => row.filter(keep)));
  span *= 2;
}

/** Un carré sans mur, pour l’image d’une époque. */
function openPlace(size: number): [number, number] {
  let best: [number, number] = [0, 0],
    fewest = Infinity;
  for (let k = 0; k < 24 && fewest; k++) {
    const x = Math.floor(Math.random() * Math.max(1, world.w - size)),
      y = Math.floor(Math.random() * Math.max(1, world.h - size));
    let walls = 0;
    for (let j = 0; j < size; j += 3)
      for (let i = 0; i < size; i += 3)
        if (wall[(y + j) * world.w + x + i]) walls++;
    if (walls < fewest) {
      fewest = walls;
      best = [x, y];
    }
  }
  return best;
}

function choose(pick: Era | Double, silent = false) {
  chosen = pick;
  for (const e of [...eras, ...Object.values(doubles)])
    e.tile.setAttribute("aria-pressed", String(e === pick));
  pick.tile.setAttribute("aria-pressed", "true");
  const isDouble = "who" in pick;
  $("wake").textContent = isDouble ? "Le lâcher ici" : "Réveiller un ancêtre";
  $("toDuel").hidden = !isDouble;
  $("toDuel").textContent =
    pick === doubles.guest ? "Le défier en duel" : "Retour au duel";
  if (!silent && (!trial || trial.done)) {
    trial = null;
    tell(invitation());
  }
}

const invitation = () =>
  `Cliquez n’importe où dans le monde : vous y ` +
  ("who" in chosen!
    ? `lâcherez ${chosen.who}.`
    : `réveillerez le meilleur duelliste de la génération ${num(chosen!.time)}.`);

/** Range un double à gauche des époques. Il a la couleur de son premier coup. */
function keepDouble(
  owner: "mine" | "guest",
  genome: Float32Array | null,
  who = "",
  label = "",
) {
  const old = doubles[owner];
  old?.tile.remove();
  delete doubles[owner];
  if (!genome) {
    if (chosen === old && eras.length) choose(eras[0]);
    return;
  }
  const tile = document.createElement("button"),
    picture = document.createElement("canvas"),
    c = picture.getContext("2d")!,
    double: Double = { genome, who, tile };
  picture.width = picture.height = 22;
  c.fillStyle = css(wheel(Math.atan2(genome[49], genome[48])));
  c.fillRect(0, 0, 22, 22);
  tile.type = "button";
  tile.className = "someone";
  tile.append(picture, label);
  tile.setAttribute("aria-label", `Choisir ${who}`);
  tile.setAttribute("aria-pressed", "false");
  tile.addEventListener("click", () => choose(double));
  tiles.prepend(tile);
  doubles[owner] = double;
  if (chosen === old && old) choose(double, true);
}

// ------------------------------------------------------- Le réveil

/** « de votre ancêtre », « du double de Léa ». */
const of = (who: string) => `de ${who}`.replace(/^de le /, "du ");

function tell(message: string) {
  $("trial").hidden = true;
  $("hint").hidden = false;
  $("hint").textContent = message;
}

function onWorldClick(e: MouseEvent) {
  const r = canvas.getBoundingClientRect();
  wake((e.clientX - r.left) / cell, (e.clientY - r.top) / cell);
}

function wake(x: number, y: number) {
  if (!chosen) return;
  if (wall[Math.floor(y) * world.w + Math.floor(x)]) return;
  const isDouble = "who" in chosen,
    who = isDouble ? (chosen as Double).who : "votre ancêtre",
    { genome, wins } = champion(
      "who" in chosen ? chosen.genome : chosen.fighters,
      sample(),
      params.rounds,
    );
  const tag = nextTag++;
  if (nextTag > 2000) nextTag = 1;
  world.drop(genome, x, y, Math.max(3, Math.sqrt(living.length) / 19), tag);
  trial = {
    tag,
    who,
    era: "time" in chosen ? chosen.time : null,
    wins,
    born: world.time,
    shares: [],
    peak: 0,
    done: false,
  };
  $("hint").hidden = true;
  $("trial").hidden = false;
  $("news").textContent = isDouble
    ? `Dans le monde : ${who}, sur un petit disque.`
    : "Votre ancêtre est réveillé.";
  if (!running) setRunning(true);
  measure();
}

/** La part du monde qui descend du réseau réveillé ou lâché. */
function measure() {
  if (!trial) return;
  const s = world.states();
  let n = 0;
  for (const i of living) if (Math.round(s[i * 4 + 3]) === trial.tag) n++;
  const share = n / living.length;
  $("share").textContent = percent(share);
  const age = world.time - trial.born,
    peak = (trial.peak = Math.max(trial.peak, share));
  if (age % TRIAL_EVERY === 0 || !n) trial.shares.push(share);
  const since = `${num(age)} générations`,
    record = `Il gagnait ${trial.wins > 0.5 ? "pourtant " : ""}${percent(trial.wins)} de ses duels contre le présent.`;
  let text = `du monde descend ${of(trial.who)}, ${since} après son ${trial.era === null ? "arrivée" : "réveil"}`;
  if (n === 0) {
    trial.done = true;
    text =
      peak >= 0.05
        ? `Éteint après ${since}. Il a pourtant tenu jusqu’à ${percent(peak)} du monde.`
        : `Éteint après ${since}. ${record}`;
  } else if (age >= TRIAL_LENGTH) {
    trial.done = true;
    text =
      share < 0.1
        ? `du monde : il survit, sans conquérir. Il gagnait ${percent(trial.wins)} de ses duels ${trial.era === null ? "à son arrivée" : "au réveil"}.`
        : trial.era === null
          ? `du monde descend ${of(trial.who)}. Il s’est fait un empire.`
          : `du monde lui appartient. Venu de la génération ${num(trial.era)}, il s’est refait un empire.`;
  }
  if (trial.done) $("news").textContent = `${percent(share)} : ${text}`;
  $("shareText").textContent = text;
  drawSpark(
    $<HTMLCanvasElement>("spark"),
    trial.shares,
    TRIAL_LENGTH / TRIAL_EVERY,
  );
}

// ------------------------------------------------------------ Le tournoi

/** Joue une rencontre en attente. Une par image, pour ne pas ralentir le monde. */
function playPending() {
  for (let i = eras.length - 1; i > 0; i--)
    for (let j = 0; j < i; j++) {
      if (results[0][i][j] !== null) continue;
      results.forEach((m, half) => {
        const team = (e: Era) =>
          e.fighters.subarray(half * HALF, (half + 1) * HALF);
        const v = match(team(eras[i]), team(eras[j]), params.rounds);
        m[i][j] = v;
        m[j][i] = -v;
      });
      if (j === i - 1) paintMatrix();
      return;
    }
}

const mean = (i: number, j: number) => {
  const a = results[0][i][j],
    b = results[1][i][j];
  return a === null || b === null ? null : (a + b) / 2;
};

function paintMatrix() {
  const n = eras.length,
    all = eras.map((_, i) => eras.map((_, j) => mean(i, j)));
  grid = drawMatrix(
    matrixCanvas,
    all.length ? all : [[null]],
    eras.length ? eras.map((e) => num(e.time)) : [""],
  );
  if (n < 4 || all.flat().includes(null)) return;
  const shares = explain(results[0] as number[][], results[1] as number[][]);
  if (!shares) return;
  $("split").hidden = false;
  for (const [id, v] of Object.entries(shares)) {
    $(`${id}Bar`).style.flexGrow = String(v);
    $(`${id}Out`).textContent = percent(v);
  }
  const first = (all[n - 1][0]! + 1) / 2,
    { progress, moods, cycles } = shares;
  $("result").textContent =
    `Aujourd’hui, ce monde gagne ${percent(first)} de ses duels contre son premier jour. ` +
    (progress > 0.45
      ? "Il progresse vraiment."
      : cycles > moods
        ? "Il tourne surtout en rond."
        : "Il a surtout des hauts et des bas.");
  if ($<HTMLDetailsElement>("table").closest("details")!.open) paintTable();
}

function paintTable() {
  const table = document.createElement("table"),
    head = table.insertRow();
  const th = (row: HTMLTableRowElement, text: string) => {
    const c = document.createElement("th");
    c.textContent = text;
    row.append(c);
  };
  th(head, "victoires %");
  eras.forEach((e) => th(head, num(e.time)));
  eras.forEach((e, i) => {
    const row = table.insertRow();
    th(row, num(e.time));
    eras.forEach((_, j) => {
      const v = mean(i, j);
      row.insertCell().textContent =
        i === j || v === null ? "" : String(Math.round((v + 1) * 50));
    });
  });
  $("table").replaceChildren(table);
}

matrixCanvas.addEventListener("pointermove", (e) => {
  const tip = $("tip"),
    r = matrixCanvas.getBoundingClientRect(),
    k = matrixCanvas.width / r.width,
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  if (!grid) return;
  const j = Math.floor((x * k - grid.left) / grid.cell),
    i = grid.size - 1 - Math.floor((y * k) / grid.cell);
  const v = eras[i] && eras[j] ? mean(i, j) : null;
  tip.hidden = v === null || i === j;
  if (tip.hidden) return;
  tip.textContent = `La génération ${num(eras[i].time)} gagne ${Math.round((v! + 1) * 50)} % de ses duels contre la génération ${num(eras[j].time)}.`;
  tip.style.left = `${Math.min(r.width - 220, Math.max(0, x + 16))}px`;
  tip.style.top = `${y + 18}px`;
});
matrixCanvas.addEventListener("pointerleave", () => ($("tip").hidden = true));

// --------------------------------------------------------- Les commandes

function setRunning(on: boolean) {
  running = on;
  $("pause").textContent = on ? "Pause" : "Reprendre";
}
$("pause").addEventListener("click", () => setRunning(!running));
$("speed").addEventListener("click", () => {
  fast = !fast;
  $("speed").setAttribute("aria-pressed", String(fast));
});
$("again").addEventListener("click", () => {
  world.reset((Math.random() * 2 ** 32) >>> 0);
  setRunning(true);
  restart();
});
$<HTMLInputElement>("reach").addEventListener("input", (e) => {
  params.reach = Number((e.target as HTMLInputElement).value);
  $("reachOut").textContent = String(params.reach);
});
$<HTMLInputElement>("rate").addEventListener("input", (e) => {
  const k = 2 ** Number((e.target as HTMLInputElement).value);
  params.rate = DEFAULTS.rate * k;
  $("rateOut").textContent = k < 1 ? `÷ ${1 / k}` : `× ${k}`;
});
$("wake").addEventListener("click", () => {
  // Au clavier ou sans viser : un endroit au hasard, loin des bords des murs.
  const [x, y] = openPlace(20);
  wake(x + 10, y + 10);
});
$("toDuel").addEventListener("click", () => {
  if (chosen && chosen === doubles.guest)
    play.challenge(chosen.genome, `C’est ${chosen.who}.`);
  play.look();
});
$("toTop").addEventListener("click", () => {
  $<HTMLDetailsElement>("laws").open = true;
  scrollTo({ top: 0, behavior: "smooth" });
});
$("table").closest("details")!.addEventListener("toggle", paintTable);

// Les histoires de l’ancien atelier restent dans le navigateur de leurs auteurs.
const OLD = ["metamachia.timeline.v1", "metamachia.library.v1"];
try {
  const kept = OLD.filter((k) => localStorage.getItem(k));
  $("old").hidden = !kept.length;
  $("oldSave").addEventListener("click", () => {
    for (const k of kept) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([localStorage.getItem(k)!], { type: "application/json" }),
      );
      a.download = `${k}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  });
} catch {
  // Stockage refusé par le navigateur : il n’y a rien à récupérer.
}

// ------------------------------------------------------------- La boucle

const calm = matchMedia("(prefers-reduced-motion: reduce)");

const play = createPlay(
  DEFAULTS.rounds,
  () => {
    const era = eras[Math.floor(Math.random() * eras.length)];
    if (!era) return null;
    const k = Math.floor(Math.random() * FIGHTERS) * STRIDE;
    return {
      genome: era.fighters.slice(k, k + STRIDE),
      label: `Il vient de la génération ${num(era.time)}.`,
    };
  },
  {
    learned: (genome) => keepDouble("mine", genome, "votre double", "vous"),
    release() {
      if (!doubles.mine) return;
      trial = null;
      choose(doubles.mine);
      $("wake").focus({ preventScroll: true });
      const far = scrollY > 0 && !calm.matches;
      scrollTo({ top: 0, behavior: far ? "smooth" : "auto" });
      // Le lâcher attend la fin du défilement, pour être vu.
      setTimeout(() => $("wake").click(), far ? 1000 : 0);
    },
  },
);

/** Un lien partagé porte un double après son # : il accueille le visiteur. */
function welcome() {
  const guest = decode(location.hash);
  if (!guest) return;
  const name = guest.name,
    from = /^[aeiouyàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`;
  keepDouble(
    "guest",
    guest.genome,
    name ? `le double ${from}` : "le double reçu",
    name || "reçu",
  );
  trial = null;
  choose(doubles.guest!, true);
  tell(
    (name ? `Voici le double ${from}` : "On vous envoie un double") +
      ` : un réseau qui a appris à jouer comme ${name || "quelqu’un"}. Lâchez-le dans ce monde, ou affrontez-le.`,
  );
}
addEventListener("hashchange", () => {
  welcome();
  if (doubles.guest && decode(location.hash)) scrollTo({ top: 0 });
});

let drawSamples: (steps: number) => void = () => {};
let before = 0,
  owed = 0,
  slow = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(100, now - before));
  before = now;
  // Un appareil lent garde une page fluide : le monde y avance moins vite.
  slow = slow * 0.95 + (dt > 45 ? 0.05 : 0);
  if (running && !(slow > 0.5 && Math.random() < 0.6)) {
    const most = world.kind === "cpu" ? 1 : fast ? 8 : 2;
    const age = trial && !trial.done ? world.time - trial.born : Infinity,
      pace = world.kind === "cpu" ? 12 : fast ? 480 : 60;
    owed = Math.min(
      most,
      owed + (dt / 1000) * (fast ? pace : Math.min(pace, 5 + age / 2)),
    );
    while (owed >= 1) {
      owed--;
      world.step(params);
      if (trial && !trial.done) {
        const age = world.time - trial.born;
        if (age < TRIAL_START || age % TRIAL_EVERY === 0) measure();
      }
      if (world.time % span === 0) {
        keepEra();
        if (eras.length === 3) play.ready();
      }
    }
  }
  playPending();
  drawSamples(running ? 1 : 0);
  // La lignée reste éclairée un moment après le verdict.
  const lit =
    trial &&
    world.time - trial.born < TRIAL_LENGTH * 1.4 &&
    trial.shares.at(-1);
  world.draw(lit ? trial!.tag : 0);
}

/** Trois petits mondes, identiques sauf la portée des attaques. */
function samples() {
  const side = 128,
    shown = new Set<Element>();
  const made = [...document.querySelectorAll<HTMLCanvasElement>(".sample")].map(
    (c) => {
      c.width = c.height = side;
      const w = createGpuWorld(c, side, side, new Uint8Array(side * side), 7);
      return { c, w, p: { ...DEFAULTS, reach: Number(c.dataset.reach) } };
    },
  );
  if (made.some((m) => !m.w)) {
    $("samples").hidden = true;
    return () => {};
  }
  const watch = new IntersectionObserver((list) =>
    list.forEach((e) => shown[e.isIntersecting ? "add" : "delete"](e.target)),
  );
  made.forEach((m) => watch.observe(m.c));
  return (steps: number) => {
    for (const { c, w, p } of made) {
      if (!shown.has(c)) continue;
      // Les formes prennent un instant à naître : on les rattrape hors champ.
      const n = w!.time < 400 ? 12 : steps;
      for (let k = 0; k < n; k++) w!.step(p);
      w!.draw(0);
    }
  };
}

function models() {
  const n = 12,
    make = (f: (d: number) => number) =>
      Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => f(i - j)),
      );
  drawMatrix(
    $<HTMLCanvasElement>("modelUp"),
    make((d) => Math.sign(d) * Math.min(0.34, Math.abs(d) * 0.08 + 0.08)),
  );
  drawMatrix(
    $<HTMLCanvasElement>("modelTurn"),
    make((d) => 0.34 * Math.sin((d * 2 * Math.PI) / 8)),
  );
}

let size = "";
function fit() {
  const w = stage.clientWidth,
    h = stage.clientHeight,
    [ow, oh] = size.split("x").map(Number);
  // La barre d’adresse des téléphones change la hauteur : on n’efface pas un monde pour ça.
  if (w === ow && Math.abs(h - oh) < 140) return;
  size = `${w}x${h}`;
  build();
  if (!calm.matches) return;
  // Animations réduites : un monde déjà formé, à l'arrêt. Réveiller un ancêtre le relance.
  for (let k = 0; k < 2 * FIRST_SPAN; k++) {
    world.step(params);
    if (world.time % span === 0) keepEra();
  }
  setRunning(false);
}
let pending = 0;
addEventListener("resize", () => {
  clearTimeout(pending);
  pending = window.setTimeout(fit, 300);
});
// Le panneau est un mur du monde : il faut sa vraie taille, donc sa vraie police.
Promise.race([
  document.fonts.ready,
  new Promise((r) => setTimeout(r, 1500)),
]).then(() => {
  models();
  play.redraw();
  fit();
  welcome();
  if (world.kind === "gpu") drawSamples = samples();
  else $("samples").hidden = true;
  requestAnimationFrame(frame);
});

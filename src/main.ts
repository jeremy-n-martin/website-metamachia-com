import { STRIDE } from "./duel.js";
import { champion, explain, match } from "./fossils.js";
import { carve } from "./lettering.js";
import { INK, campColor, cellColor, familyColor } from "./palette.js";
import { drawMatrix, drawSpark, type Grid } from "./charts.js";
import { createDoubles } from "./doubles.js";
import { createKin } from "./kin.js";
import { createPlay } from "./play.js";
import { OPEN, createSiege } from "./siege.js";
import { num, percent, t } from "./text.js";
import { createWar, lasts } from "./war.js";
import {
  CAMPS,
  DEFAULTS,
  createCpuWorld,
  mainland,
  replant,
  type Params,
  type Saved,
  type World,
} from "./world.js";
import { createGpuWorld } from "./world-gpu.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const media = (query: string) => matchMedia(query).matches;
const still = media("(prefers-reduced-motion: reduce)");

/** Une époque mise de côté : ses combattants, en deux équipes, et son image. */
type Era = {
  time: number;
  fighters: Float32Array;
  tile: HTMLButtonElement;
  /** Combien de fois les lois avaient changé. */
  laws: number;
};
type Trial = {
  tag: number;
  /** Le double lâché, ou null pour un ancêtre. */
  who: string | null;
  /** Numéro de l'attaquant, 0 pour les autres : sa course compte pour le siège. */
  attacker: number;
  era: number;
  wins: number;
  born: number;
  shares: number[];
  peak: number;
  /** Copies semées, et si le site a choisi l'endroit. */
  copies: number;
  aimed: boolean;
  /** Instants réels du réveil et du verdict, en millisecondes. */
  at: number;
  ended: number;
  done: boolean;
};

const FIGHTERS = 64;
const HALF = (FIGHTERS / 2) * STRIDE;
const MAX_ERAS = 24;
const FIRST_SPAN = 240;
const TRIAL_LENGTH = 480;
const TRIAL_EVERY = 8;
/**
 * Le verdict attend une frise pleine. À dix époques, il ne ressemble à celui de la fin
 * qu'une fois sur cinq, voir study/RAPPORT.md.
 */
const ENOUGH = MAX_ERAS;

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
  /** Sur processeur, une case du monde en couvre plusieurs de la grille des murs. */
  shrink = 1,
  /** Largeur et hauteur de cette grille. */
  ground: [number, number] = [0, 0],
  eras: Era[] = [],
  /** Deux tournois séparés ; null tant que le duel n’a pas été joué. */
  results: (number | null)[][][] = [[], []],
  span = FIRST_SPAN,
  chosen: Era | null = null,
  trial: Trial | null = null,
  nextTag = 1,
  running = true,
  fast = false,
  laws = 0,
  /** Les lois sous lesquelles la dernière génération a vécu. */
  lived = "",
  /** Jusqu'à cette heure, le monde et son bouton ignorent les clics. */
  deaf = 0,
  /** Ce monde a été relancé pour y lâcher un attaquant : le panneau y conduit. */
  luring = false,
  /** Générations à faire naître d'un coup, sans les montrer. */
  hurry = 0,
  /** Heure de la dernière image. */
  before = 0,
  /** L'époque choisie l'a été par le visiteur, pas par le site. */
  handpicked = false,
  opened = Infinity,
  grid: Grid | null = null;

// ---------------------------------------------------------------- Le monde

function build(keep = false) {
  const width = stage.clientWidth,
    height = stage.clientHeight,
    saved = keep && world ? world.save() : null,
    oldWall = wall,
    kind = world?.kind;
  // Un monde trop petit finit avalé par un seul empire : les cases y sont plus fines.
  const narrow = width < 700 || height < 420;
  cell = narrow ? 2 : 4;
  while ((width / cell) * (height / cell) > 90000) cell++;
  const w = Math.ceil(width / cell),
    h = Math.ceil(height / cell);
  shrink = 1;
  raise(w, h);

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
  // Coupés ou répétés, les deux camps ne seraient plus égaux.
  if (war.live()) return war.again();
  if (saved && world.kind === kind) {
    world.load(replant(saved, oldWall, world.w, world.h, wall));
    kin.resized();
    paintMatrix();
  } else restart();
}

/** Élève les murs : le panneau, et le titre, qui laisse sa place aux prénoms en guerre. */
function raise(w: number, h: number) {
  const full = new Uint8Array(w * h),
    size = cell / shrink,
    top = Math.floor(panel.offsetTop / size),
    right = Math.min(w, Math.ceil(panel.offsetWidth / size)),
    margin = Math.round((stage.clientWidth < 700 ? 20 : 32) / size);
  if (!war.fought()) title(full, w, h, top, right, margin);
  for (let y = top; y < h; y++) full.fill(255, y * w, y * w + right);
  const sw = Math.floor(w / shrink),
    sh = Math.floor(h / shrink);
  wall = Uint8Array.from(
    { length: sw * sh },
    (_, i) => full[Math.floor(i / sw) * shrink * w + (i % sw) * shrink],
  );
  ground = [w, h];
  living = mainland(wall, sw, sh);
  $("count").textContent = num(living.length);
}

/** Le titre s'efface ou revient, sans changer de monde. */
function rewall() {
  raise(...ground);
  world.rewall(wall);
}

/** Grave le titre au-dessus du panneau, ou à sa droite s'il n'y tient pas. */
function title(
  wall: Uint8Array,
  w: number,
  h: number,
  top: number,
  right: number,
  margin: number,
) {
  const width = w - 2 * margin,
    room = top - 2 * margin,
    tall = (lines: string[], wide: number) =>
      carve(new Uint8Array(w * h), w, h, lines, margin, margin, wide),
    one = ["METAMACHIA"],
    two = ["META", "MACHIA"];
  if (right >= w) {
    // Sur téléphone, deux lignes si le monde garde plus de la moitié de la place.
    const lines = tall(two, width) < room * 0.5 ? two : one;
    carve(wall, w, h, lines, margin, margin, width);
    return;
  }
  const fit = Math.min(1, room / tall(one, width));
  if (fit > 0.7) carve(wall, w, h, one, margin, margin, width * fit);
  else carve(wall, w, h, one, right + margin, margin, w - right - 2 * margin);
}

function listen() {
  canvas.addEventListener("click", onWorldClick);
  // Un téléphone peut retirer la carte graphique à une page en veille.
  canvas.addEventListener("webglcontextlost", (e) => {
    if (e.target === canvas) setTimeout(() => build(), 500);
  });
}

/** Secours sans WebGL 2 : un monde plus petit, étiré à l’écran. */
function slowWorld(seed: number): World {
  const old = { w: canvas.width, h: canvas.height },
    k = Math.max(1, Math.ceil(Math.sqrt((old.w * old.h) / 3500))),
    w = Math.floor(old.w / k),
    h = Math.floor(old.h / k);
  shrink = k;
  cell *= k;
  raise(old.w, old.h);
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
  return createCpuWorld(w, h, wall, seed, (s, tag, families, camps) => {
    for (let i = 0; i < w * h; i++) {
      const [x, y, heat, kin] = s.subarray(i * 4, i * 4 + 4),
        o = wall[i]
          ? INK
          : families
            ? familyColor(families[i], heat)
            : camps && kin >= CAMPS
              ? campColor(x, y, heat, kin - CAMPS, camps)
              : cellColor(x, y, heat, tag ? (kin === tag ? 1 : -1) : 0);
      image.data.set([o[0] * 255, o[1] * 255, o[2] * 255, 255], i * 4);
    }
    c.putImageData(image, 0, 0);
  });
}

/** `atWar` : ce monde neuf porte deux prénoms. Sinon, leur guerre s'efface avec l'ancien. */
function restart(atWar = false) {
  if (!atWar && world.time === 0) war.leave();
  eras = [];
  results = [[], []];
  span = world.kind === "gpu" ? FIRST_SPAN : FIRST_SPAN / 4;
  chosen = null;
  handpicked = false;
  luring = false;
  trial = null;
  siege.reset();
  tiles.replaceChildren(...doubles.tiles());
  laws = 0;
  lived = "";
  opened = before;
  kin.reset(living.length);
  tell(t.rules, true);
  $("split").hidden = true;
  setRunning(true);
  paintMatrix();
  world.draw(0);
  keepEra();
  if (!still) return;
  // Animations réduites : on montre un monde déjà formé, à l'arrêt.
  hurry = atWar
    ? lasts(world)
    : world.kind === "gpu"
      ? (ENOUGH - 1) * span
      : 2 * span;
  tell(t.forming, true);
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
    era: Era = { time, fighters: sample(), tile, laws };
  picture.width = picture.height = 22;
  // Au tout premier instant, personne n’a encore joué : on attend quelques coups.
  if (!time) for (let k = 0; k < 3; k++) world.step(params);
  const [x, y] = openPlace(22);
  world.draw(0);
  picture.getContext("2d")!.drawImage(canvas, x, y, 22, 22, 0, 0, 22, 22);
  tile.type = "button";
  tile.append(picture, num(time));
  tile.setAttribute("aria-label", t.eraLabel(num(time)));
  tile.addEventListener("click", () => choose(era));
  if (eras.length && eras[eras.length - 1].laws !== laws)
    tile.classList.add("changed");
  // La frise ne suit les nouvelles époques que si l'on n'est pas en train de la lire.
  const atEnd = tiles.scrollLeft + tiles.clientWidth >= tiles.scrollWidth - 12;
  tiles.append(tile);
  if (atEnd) tiles.scrollLeft = tiles.scrollWidth;
  eras.push(era);
  for (const m of results) {
    m.forEach((row) => row.push(null));
    m.push(eras.map((_, i) => (i === eras.length - 1 ? 0 : null)));
  }
  paintMatrix();
  if (eras.length <= 2 && !handpicked && !doubles.chosen()) choose(era, true);
}

/** Quand la frise est pleine, on garde une époque sur deux et on espace les suivantes. */
function thin() {
  // Le verdict porte sur la frise pleine : ses dernières rencontres se jouent d'abord.
  while (playPending());
  const keep = (_: unknown, i: number) => i % 2 === 0;
  // L'époque choisie reste à portée de main, même si elle ne joue plus le tournoi.
  eras
    .filter((e, i) => !keep(e, i) && e !== chosen)
    .forEach((e) => e.tile.remove());
  eras = eras.filter(keep);
  results = results.map((m) => m.filter(keep).map((row) => row.filter(keep)));
  span *= 2;
  eras.forEach((e, i) =>
    e.tile.classList.toggle("changed", i > 0 && eras[i - 1].laws !== e.laws),
  );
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

function choose(era: Era, silent = false) {
  doubles.leave();
  if (chosen && chosen !== era && !eras.includes(chosen)) chosen.tile.remove();
  chosen = era;
  handpicked = !silent;
  if (!silent) luring = false;
  for (const e of eras) e.tile.setAttribute("aria-pressed", String(e === era));
  era.tile.setAttribute("aria-pressed", "true");
  if (!silent && (!trial || trial.done)) {
    trial = null;
    tell(invitation());
  }
}

const invitation = () =>
  t.invite(num(chosen!.time), media("(pointer: coarse)"));

// ------------------------------------------------------- Le réveil

/** Pour les lecteurs d'écran : seulement ce qui commence et ce qui finit. */
const announce = (message: string) => ($("news").textContent = message);

/** Le panneau n'a qu'un visage à la fois. */
function face() {
  const now = kin.on() ? "kin" : war.on() ? "war" : trial ? "trial" : "hint";
  for (const id of ["kin", "war", "trial", "hint"]) $(id).hidden = id !== now;
  $("acts").hidden = now === "war" || war.fought();
  // Un réseau attend d'être lâché, ou vient de l'être : son bouton passe devant.
  const ready = !!doubles.chosen() || luring;
  $("toWar").hidden = ready;
  $("wake").classList.toggle("go", ready || !!trial);
  $("toWar").classList.toggle("go", !trial);
}

/** `aside` : le message attend derrière les familles ou la guerre, si on les regarde. */
function tell(message: string, aside = false) {
  if (!aside) {
    kin.toggle(false);
    war.leave();
  }
  $("hint").textContent = message;
  face();
  $("wake").textContent = doubles.chosen()
    ? t.release
    : luring
      ? t.train
      : t.wake;
}

function onWorldClick(e: MouseEvent) {
  // Une guerre se regarde : un clic égaré n'y envoie personne.
  if (performance.now() < deaf || war.live()) return;
  const r = canvas.getBoundingClientRect(),
    place = nearest((e.clientX - r.left) / cell, (e.clientY - r.top) / cell);
  if (place) wake([place], false);
}

/** La case libre la plus proche : les lettres et les murs ne se réveillent pas. */
function nearest(x: number, y: number): [number, number] | null {
  let best: [number, number] | null = null,
    least = Infinity;
  for (const i of living) {
    const [cx, cy] = cellAt(i),
      d = (cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2;
    if (d < least) {
      least = d;
      best = [cx + 0.5, cy + 0.5];
    }
  }
  return least < 1 ? [x, y] : best;
}

const patch = () => Math.max(3, Math.sqrt(living.length) / 19);

/** Parmi quelques endroits, celui où ce réseau bat le mieux ceux qui l'entourent. */
function promising(genome: Float32Array): [number, number] {
  let best: [number, number] = [0, 0],
    most = -Infinity;
  for (let k = 0; k < 16; k++) {
    const [x, y] = openPlace(20).map((v) => v + 10) as [number, number],
      around = Array.from({ length: 16 }, (_, i): [number, number] => {
        const a = (i / 16) * 2 * Math.PI,
          d = patch() + 2;
        return [
          Math.floor(x + Math.cos(a) * d + world.w) % world.w,
          Math.floor(y + Math.sin(a) * d + world.h) % world.h,
        ];
      }).filter(([cx, cy]) => !wall[cy * world.w + cx]);
    if (around.length < 8) continue;
    const score = match(genome, world.pick(around), params.rounds);
    if (score > most) {
      most = score;
      best = [x, y];
    }
  }
  return most > -Infinity ? best : nearest(world.w / 2, world.h / 2)!;
}

type Champion = { genome: Float32Array; wins: number };
/** Le double choisi, ou le meilleur de l'époque choisie. */
const champ = (): Champion | null => {
  const fighters = doubles.chosen()?.genome ?? chosen?.fighters;
  return fighters
    ? champion(fighters, sample(), sample(), params.rounds)
    : null;
};

/** Un anneau se referme là où quelqu'un vient d'être semé. */
function mark(x: number, y: number, radius: number) {
  const ring = document.createElement("i");
  ring.className = "mark";
  ring.style.left = `${x * cell}px`;
  ring.style.top = `${y * cell}px`;
  ring.style.setProperty("--size", `${2 * radius * cell}px`);
  canvas.after(ring);
  setTimeout(() => ring.remove(), 1800);
}

function wake(places: [number, number][], aimed: boolean, ready = champ()) {
  // Pendant un entraînement, le monde reste tel que l'attaquant l'étudie.
  if (!ready || siege.busy()) return;
  const { genome, wins } = ready,
    double = doubles.chosen(),
    radius = patch() * (places.length > 1 ? 0.6 : 1),
    tag = nextTag++;
  if (nextTag > 2000) nextTag = 1;
  for (const [x, y] of places) {
    world.drop(genome, x, y, radius, tag);
    mark(x, y, radius);
  }
  trial = {
    tag,
    who: double?.who ?? null,
    attacker: double?.attacker ?? 0,
    era: chosen?.time ?? 0,
    wins,
    born: world.time,
    shares: [],
    peak: 0,
    copies: 0,
    aimed,
    at: before,
    ended: 0,
    done: false,
  };
  kin.toggle(false);
  war.leave();
  face();
  $("wake").textContent = double ? t.releaseAgain : t.another;
  hurry = 0;
  luring = false;
  if (!running) setRunning(true);
  const states = world.states();
  report(
    trial,
    0,
    living.filter((i) => Math.round(states[i * 4 + 3]) === tag).length,
  );
  announce(`${$("share").textContent} ${$("shareText").textContent}`);
}

/** Demande la part du monde qui descend du réseau semé. */
function measure() {
  if (!trial) return;
  const asked = trial,
    age = world.time - trial.born;
  world.count(trial.tag, (n) => {
    if (trial === asked && !asked.done) report(asked, age, n);
  });
}

/** Raconte le réveil, avec `n` cases à cet âge. */
function report(trial: Trial, age: number, n: number) {
  trial.copies ||= n;
  const share = n / living.length;
  $("share").textContent = percent(share);
  const peak = (trial.peak = Math.max(trial.peak, share));
  if (age % TRIAL_EVERY === 0 || !n) trial.shares.push(share);
  let text =
    age < 90 ? t.sown(num(trial.copies), trial.aimed) : t.alive(num(age));
  if (n === 0) {
    trial.done = true;
    text =
      peak >= 0.05
        ? t.fell(num(age), percent(peak))
        : t.died(num(age), percent(trial.wins), trial.wins >= 0.55);
    if (!trial.who) $("wake").textContent = t.again;
  } else if (age >= TRIAL_LENGTH) {
    trial.done = true;
    text =
      share >= 0.1 ? t.empire(num(age), num(trial.era)) : t.survived(num(age));
  }
  if (trial.who)
    text = t.story(trial.who, {
      age: num(age),
      one: age <= 1,
      peak: percent(peak),
      wins: percent(trial.wins),
      strong: trial.wins >= 0.55,
      great: peak >= 0.1,
      empire: share >= 0.1,
      ebbed: peak > 1.5 * share,
      dead: !n,
      over: trial.done,
    });
  $("shareText").textContent = text;
  drawSpark(
    $<HTMLCanvasElement>("spark"),
    trial.shares,
    TRIAL_LENGTH / TRIAL_EVERY,
  );
  // Sans attendre la fin : un autre attaquant peut prendre la place de celui-ci.
  if (trial.attacker && (trial.done || age >= 90))
    siege.record(
      trial.attacker,
      laws ? "mixed" : params.strangers ? "open" : "closed",
      peak,
    );
  if (!trial.done) return;
  trial.ended = before;
  announce(`${percent(share)} ${text}`);
  // Animations réduites : le monde ne bouge que le temps d'un réveil.
  if (still) setRunning(false);
}

// ------------------------------------------------------------ Le tournoi

/** Joue une rencontre en attente. Une par image, pour ne pas ralentir le monde. */
function playPending(): boolean {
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
      return true;
    }
  return false;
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
    eras.flatMap((e, i) => (i && eras[i - 1].laws !== e.laws ? [i] : [])),
  );
  if ($<HTMLDetailsElement>("table").closest("details")!.open) paintTable();
  const waiting = n < ENOUGH || all.flat().includes(null);
  // Un tableau de trois époques ne montre rien : il attend d'en avoir huit.
  $("matrix").closest("figure")!.hidden = n < 8 && $("split").hidden;
  if (waiting && !$("split").hidden) return;
  const shares =
    !waiting && explain(results[0] as number[][], results[1] as number[][]);
  if (!shares) {
    tease();
    return;
  }
  $("split").hidden = false;
  for (const [id, v] of Object.entries(whole(shares))) {
    $(`${id}Bar`).style.flexGrow = String(v);
    $(`${id}Out`).textContent = percent(v);
  }
  const first = (all[n - 1][0]! + 1) / 2,
    [[name, most], [, next]] = (
      Object.entries(shares) as [keyof typeof shares, number][]
    ).sort((a, b) => b[1] - a[1]),
    // Deux parts trop proches : le hasard peut encore les échanger.
    verdict = most - next > 0.1 ? name : "none";
  $("result").textContent = [
    t.verdict[verdict],
    verdict === "cycles" && first > 0.55
      ? t.ahead(percent(first))
      : t.first(percent(first), Math.abs(first - 0.5) < 0.05),
    eras[0].laws === eras[n - 1].laws ? "" : t.mixed,
  ]
    .filter(Boolean)
    .join(" ");
  $("verdict").firstElementChild!.textContent = t.short[verdict];
}

/** Arrondit des parts à 1 % près, pour que leur somme affichée reste 100 %. */
function whole(shares: Record<string, number>) {
  const all = Object.entries(shares).map(([id, v]) => ({
      id,
      n: Math.floor(v * 100),
      rest: (v * 100) % 1,
    })),
    missing = 100 - all.reduce((a, p) => a + p.n, 0);
  [...all]
    .sort((a, b) => b.rest - a.rest)
    .slice(0, Math.max(0, missing))
    .forEach((p) => p.n++);
  return Object.fromEntries(all.map((p) => [p.id, p.n / 100]));
}

/** Sans verdict, le lien dit quand il viendra : un monde arrêté n'en donnera pas. */
function tease() {
  if (!$("split").hidden) return;
  const left = Math.max(0, ENOUGH - eras.length) * span;
  $("verdict").firstElementChild!.textContent = running
    ? t.teaser(left / speed())
    : t.halted;
  $("result").textContent = !running
    ? t.stopped
    : left
      ? t.waiting(left / speed())
      : t.played;
}

function paintTable() {
  const table = document.createElement("table"),
    head = table.insertRow();
  const th = (row: HTMLTableRowElement, text: string) => {
    const c = document.createElement("th");
    c.textContent = text;
    row.append(c);
  };
  th(head, t.corner);
  eras.forEach((e) => th(head, num(e.time)));
  // Le plus récent en haut, comme dans le dessin.
  [...eras.entries()].reverse().forEach(([i, e]) => {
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
  tip.textContent = t.tip(
    num(eras[i].time),
    percent((v! + 1) / 2),
    num(eras[j].time),
  );
  tip.style.left = `${Math.min(r.width - 220, Math.max(0, x + 16))}px`;
  tip.style.top = `${y + 18}px`;
});
matrixCanvas.addEventListener("pointerleave", () => ($("tip").hidden = true));

// --------------------------------------------------------- Les commandes

function setRunning(on: boolean) {
  running = on;
  $("pause").textContent = on ? t.pause : t.resume;
  tease();
}
$("pause").addEventListener("click", () => {
  if (siege.busy()) return;
  // La guerre s'est arrêtée sur son score : la suite est une autre histoire.
  if (!running && war.over()) return peace(true);
  setRunning(!running);
});
/** Après une guerre, le monde retrouve ses couleurs. Animations réduites : sans bouger. */
function peace(run = !still) {
  war.leave();
  setRunning(run);
  tell(run ? t.rules : t.still);
}
$("speed").addEventListener("click", () => {
  fast = !fast;
  $("speed").setAttribute("aria-pressed", String(fast));
  tease();
});
function again(plant?: (saved: Saved) => Saved) {
  world.reset((Math.random() * 2 ** 32) >>> 0);
  if (plant) rewall();
  restart(!!plant);
  if (!plant) return;
  world.load(plant(world.save()));
  world.draw(0, false, 1);
}
$("again").addEventListener("click", () => again());
function lawChanged() {
  // Un ancien résultat ne dit rien du monde qui vient.
  if (trial?.done && !trial.who && chosen) {
    trial = null;
    tell(invitation(), true);
  }
}
function setStrangers(on: boolean) {
  params.strangers = on ? OPEN : 0;
  $<HTMLInputElement>("strangers").checked = on;
  siege.opened(on);
}
$("strangers").addEventListener("input", (e) => {
  setStrangers((e.target as HTMLInputElement).checked);
  lawChanged();
});
$<HTMLInputElement>("reach").addEventListener("input", (e) => {
  siege.forget();
  params.reach = Number((e.target as HTMLInputElement).value);
  $("reachOut").textContent = String(params.reach);
  lawChanged();
});
$<HTMLInputElement>("rate").addEventListener("input", (e) => {
  siege.forget();
  const k = 2 ** Number((e.target as HTMLInputElement).value);
  params.rate = DEFAULTS.rate * k;
  $("rateOut").textContent = k < 1 ? `÷ ${1 / k}` : `× ${k}`;
  lawChanged();
});
$("wake").addEventListener("click", () => {
  if (performance.now() < deaf) return;
  if (!luring) return release();
  $("toAttack").click();
  $("train").click();
});
$("wake").addEventListener("keydown", (e) => {
  if (e.repeat && e.key === "Enter") e.preventDefault();
});
const settle = (ms: number) => (deaf = performance.now() + ms);
/** Lâche le double choisi, ou réveille le meilleur de l'époque choisie. */
function release() {
  const ready = champ();
  if (!ready) return;
  const places = doubles.chosen()?.places ?? 1;
  if (places === 1) return wake([promising(ready.genome)], true, ready);
  // Un double tente sa chance un peu partout, sans qu'on choisisse pour lui.
  wake(
    Array.from({ length: places }, () => {
      const [x, y] = openPlace(8);
      return [x + 4, y + 4];
    }),
    false,
    ready,
  );
}
// Sans toucher à l'adresse : elle porte peut-être un double, que « Retour » relancerait.
for (const id of ["verdict", "toAttack", "toPlay"])
  $<HTMLAnchorElement>(id).addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const section = $((e.currentTarget as HTMLAnchorElement).hash.slice(1));
    section.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    section.focus({ preventScroll: true });
  });
$("toTop").addEventListener("click", () => {
  $<HTMLDetailsElement>("laws").open = true;
  $("reach").focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
});
$("toKin").addEventListener("click", () => {
  kin.toggle(true);
  $("families").focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
});
const lawsBox = $<HTMLDetailsElement>("laws"),
  /** Sur petit écran, les lois sont une feuille posée sur le bas de la page. */
  sheet = () => lawsBox.open && media("(max-width: 860px)");
function closeLaws() {
  lawsBox.open = false;
  lawsBox.querySelector("summary")!.focus({ preventScroll: true });
}
$("closeLaws").addEventListener("click", closeLaws);
lawsBox.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && lawsBox.open) closeLaws();
});
lawsBox.addEventListener("focusout", (e) => {
  const to = e.relatedTarget as Node | null;
  if (sheet() && to && !lawsBox.contains(to)) lawsBox.open = false;
});
// Le monde doit être au-dessus de la feuille ; sans lui, elle n'a plus de raison d'être.
lawsBox.addEventListener("toggle", () => {
  if (sheet()) scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
});
new IntersectionObserver(([e]) => {
  if (!e.isIntersecting && sheet()) lawsBox.open = false;
}).observe(stage);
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

const doubles = createDoubles({
  tiles,
  picked(message) {
    trial = null;
    luring = false;
    chosen?.tile.setAttribute("aria-pressed", "false");
    for (const e of eras) e.tile.setAttribute("aria-pressed", "false");
    tell(message);
    announce(message);
  },
  dropped: () => eras.length && choose(eras[0]),
  wake: release,
  settle: () => settle(1500),
  challenge: (genome, label) => play.challenge(genome, label),
  look: () => play.look(),
});

const kin = createKin({
  world: () => world,
  living: () => living,
  shown: face,
  point: (x, y) => mark(x, y, patch()),
});

const war = createWar({
  world: () => world,
  living: () => living,
  canvas: () => canvas,
  hole: () => ({
    x: 0,
    y: panel.offsetTop / cell,
    w: Math.min(canvas.width, Math.ceil(panel.offsetWidth / cell)),
    h: panel.offsetHeight / cell,
  }),
  front: () => kin.toggle(false),
  begin: (plant) => {
    doubles.leave();
    again(plant);
  },
  shown: face,
  title: rewall,
  finish() {
    kin.toggle(false);
    hurry = 0;
    setRunning(false);
  },
  leave: () => peace(),
  announce,
});

const siege = createSiege({
  rounds: params.rounds,
  sample,
  armed: (genome, id) => doubles.armed(genome, id),
  release: () => doubles.release("attacker"),
  hold() {
    // L'attaquant étudie le monde, pas une guerre : le titre reprend sa place.
    war.leave();
    setRunning(false);
  },
  restart(open) {
    setStrangers(open);
    again();
    settle(800);
    luring = true;
    const message = `${open ? t.opened : t.closed} ${still ? t.grown : t.wait}`;
    tell(message);
    announce(message);
    $("wake").focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
  },
});

const ancestor = () => {
  const era = eras[Math.floor(Math.random() * eras.length)];
  if (!era) return null;
  const k = Math.floor(Math.random() * FIGHTERS) * STRIDE;
  return {
    genome: era.fighters.slice(k, k + STRIDE),
    label: t.from(num(era.time)),
  };
};
const play = createPlay(DEFAULTS.rounds, ancestor, doubles);

/** Générations par seconde, quand l'appareil suit. */
const speed = () => (world.kind === "cpu" ? 12 : fast ? 480 : 60);

let drawSamples: (steps: number) => void = () => {};
let owed = 0,
  slow = 0;
function advance() {
  // Seules comptent les lois vraiment vécues : la frise marque où elles changent.
  const now = `${params.reach} ${params.rate} ${params.strangers}`;
  if (lived && now !== lived && eras.at(-1)?.laws === laws) laws++;
  lived = now;
  world.step(params);
  if (trial && !trial.done) {
    // Au ralenti du début, chaque génération compte.
    const age = world.time - trial.born;
    if (age < 24 || age % TRIAL_EVERY === 0) measure();
  }
  kin.advance(world.time);
  war.advance(world.time);
  if (world.time % span === 0) {
    keepEra();
    if (eras.length === 3) play.ready();
  }
}

/** Un réveil commence au ralenti : il faut voir l'ancêtre avant de le voir tomber. */
function pace() {
  if (war.live()) return war.pace(before);
  if (!trial || trial.done) return 1;
  const age = (before - trial.at) / 1000;
  return age < 0.7 ? 0 : Math.min(1, 0.12 + (age - 0.7) / 2.5);
}

function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(100, now - before));
  before = now;
  // Un appareil lent garde une page fluide : le monde y avance moins vite.
  slow = slow * 0.95 + (dt > 45 ? 0.05 : 0);
  if (hurry > 0) {
    // Sur processeur, une génération est longue : la page doit rester vivante.
    const until = performance.now() + 30;
    for (let k = 0; k < 40 && hurry > 0 && !war.due(); k++, hurry--) {
      advance();
      if (performance.now() > until) break;
    }
    if (war.due()) hurry = 0;
    playPending();
    if (hurry > 0) return;
    setRunning(false);
    kin.refresh();
    // Un double reçu ou une époque choisie pendant ce temps gardent leur message.
    if ($("hint").textContent === t.forming) {
      const double = doubles.chosen();
      tell(double ? t.how(double.who, double.places) : t.still, true);
    }
  }
  if (luring && now - opened > 9000 && eras.length > 1 && !trial && running) {
    opened = Infinity;
    tell(t.grown);
  }
  if (running && !(slow > 0.5 && Math.random() < 0.6)) {
    const most = world.kind === "cpu" ? 1 : fast ? 8 : 2;
    owed = Math.min(most, owed + (dt / 1000) * pace() * speed());
    while (owed >= 1 && !war.due()) {
      owed--;
      advance();
    }
  }
  playPending();
  siege.advance();
  drawSamples(running ? 1 : 0);
  // La lignée reste éclairée un moment après le verdict, et son absence aussi.
  const left = trial?.shares.at(-1) ? 12000 : 3000,
    lit = trial && (!trial.done || now - trial.ended < left);
  world.draw(
    lit ? trial!.tag : 0,
    // Une seule famille : le monde retrouve les couleurs du jeu.
    kin.on() && !kin.alone(),
    war.contrast(),
  );
}

/** Trois petits mondes, identiques sauf la portée des attaques. */
function samples() {
  const side = 128,
    shown = new Set<Element>(),
    watch = new IntersectionObserver((list) =>
      list.forEach((e) => shown[e.isIntersecting ? "add" : "delete"](e.target)),
    ),
    made = [...document.querySelectorAll<HTMLCanvasElement>(".sample")].map(
      (c) => ({
        c,
        w: null as World | null,
        p: { ...DEFAULTS, reach: Number(c.dataset.reach) },
      }),
    );
  const start = (m: (typeof made)[number]) => {
    try {
      m.c.width = m.c.height = side;
      m.w = createGpuWorld(m.c, side, side, new Uint8Array(side * side), 7);
    } catch (error) {
      console.warn("Petit monde impossible.", error);
    }
    if (!m.w) return hideSamples();
    watch.observe(m.c);
    // La carte graphique peut être retirée : le petit monde renaît sur une toile neuve.
    m.c.addEventListener("webglcontextlost", () => {
      m.w = null;
      watch.unobserve(m.c);
      shown.delete(m.c);
      setTimeout(() => {
        const fresh = m.c.cloneNode() as HTMLCanvasElement;
        m.c.replaceWith(fresh);
        m.c = fresh;
        start(m);
      }, 500);
    });
  };
  made.forEach(start);
  return (steps: number) => {
    for (const { c, w, p } of made) {
      if (!w || !shown.has(c)) continue;
      // Les formes prennent un instant à naître : on les rattrape hors champ.
      const n = w.time < 400 ? 12 : steps;
      for (let k = 0; k < n; k++) w.step(p);
      w.draw(0);
    }
  };
}

function hideSamples() {
  $("samples").hidden = $("samplesIntro").hidden = true;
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
  // La barre d’adresse des téléphones change la hauteur : on ne refait pas un monde pour ça.
  const slack = media("(pointer: coarse)") ? 140 : 1;
  if (w === ow && Math.abs(h - oh) < slack) return;
  const first = !size;
  size = `${w}x${h}`;
  build(!first);
}
let pending = 0;
addEventListener("resize", () => {
  clearTimeout(pending);
  pending = window.setTimeout(fit, 300);
});
// Le panneau est un mur du monde : il faut sa vraie taille, donc sa vraie police.
Promise.race([
  document.fonts.load("600 20px Archivo"),
  new Promise((r) => setTimeout(r, 1200)),
]).then(() => {
  models();
  play.redraw();
  fit();
  if (!doubles.welcome()) war.welcome();
  if (world.kind === "gpu") drawSamples = samples();
  else hideSamples();
  requestAnimationFrame(frame);
});

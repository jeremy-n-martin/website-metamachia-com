// La page de l'étude : un bandeau vivant et deux figures.
import { carve } from "./lettering.js";
import { data } from "./study-data.js";
import { num, t } from "./text.js";
import { DEFAULTS, type World } from "./world.js";
import { createGpuWorld } from "./world-gpu.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const english = document.documentElement.lang === "en";
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

type Kind = keyof typeof data.conditions;
const names: Record<Kind, string> = english
  ? {
      site: "The site’s world",
      empty: "Nobody",
      random: "Random networks",
      past: "Fossils",
      far: "Distant living networks",
    }
  : {
      site: "Le monde du site",
      empty: "Personne",
      random: "Réseaux au hasard",
      past: "Fossiles",
      far: "Vivants venus de loin",
    };
const words = english
  ? {
      wins: "Duels won",
      age: "Age of the opponent, in generations",
      even: "evenly matched, 50%",
      older: (g: string) => `Opponent ${g} generations older`,
      from: (a: string, b: string) => `between ${a} and ${b}`,
      condition: "Extra opponents",
    }
  : {
      wins: "Duels gagnés",
      age: "Âge de l’adversaire, en générations",
      even: "à égalité, 50\u00a0%",
      older: (g: string) => `Adversaire plus vieux de ${g} générations`,
      from: (a: string, b: string) => `entre ${a} et ${b}`,
      condition: "Adversaires ajoutés",
    };
const points = (v: number, digits = 1) =>
  t.percent(
    v.toLocaleString(t.locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
  );

const INK = "#150f1f",
  SOFT = "#5d556b",
  LINE = "#cbc6d6",
  COLORS: Record<Kind, string> = {
    site: SOFT,
    empty: SOFT,
    random: SOFT,
    past: "#a3229b",
    far: "#b86a00",
  };

type Attributes = Record<string, string | number>;
function draw(
  into: Element,
  tag: string,
  attributes: Attributes,
  text?: string,
) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  if (text) e.textContent = text;
  into.append(e);
  return e;
}
/** Une figure à la taille de l'écran : le texte garde sa taille. */
function sheet(box: HTMLElement, height: number, label: string) {
  box.querySelector("svg")?.remove();
  const width = box.clientWidth,
    svg = draw(box, "svg", {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": label,
    });
  box.prepend(svg);
  return { svg, width };
}
function tip(box: HTMLElement) {
  const p = box.querySelector<HTMLElement>(".tip")!;
  return {
    hide: () => (p.hidden = true),
    show(x: number, y: number, title: string, lines: string[]) {
      const b = document.createElement("strong");
      b.textContent = title;
      p.replaceChildren(
        b,
        ...lines.flatMap((l) => [document.createElement("br"), l]),
      );
      p.hidden = false;
      p.style.left = `${Math.max(0, Math.min(box.clientWidth - p.offsetWidth, x + 14))}px`;
      p.style.top = `${y + 14}px`;
    },
  };
}

// ----------------------------------------------- Les victoires selon l'âge

const LINES = ["site", "far", "past"] as const;

function ages() {
  const box = $("ages"),
    height = 380,
    { svg, width } = sheet(box, height, $("agesTitle").textContent!),
    left = 48,
    right = width - 8,
    top = 14,
    bottom = height - 52,
    low = 48,
    high = 54,
    n = data.age.site.length,
    x = (i: number) => left + 8 + (i / (n - 1)) * (right - left - 16),
    y = (v: number) => bottom - ((v - low) / (high - low)) * (bottom - top);
  for (let v = low; v <= high; v += 2) {
    const even = v === 50;
    draw(svg, "line", {
      x1: left,
      x2: right,
      y1: y(v),
      y2: y(v),
      stroke: even ? SOFT : LINE,
      "stroke-width": even ? 1.5 : 1,
      ...(even && { "stroke-dasharray": "6 4" }),
    });
    draw(
      svg,
      "text",
      { x: left - 8, y: y(v) + 4, "text-anchor": "end", class: "tick" },
      points(v, 0),
    );
  }
  draw(svg, "text", { x: left + 6, y: y(50) + 17, class: "tick" }, words.even);
  const every = width < 560 ? 7 : 3;
  for (let i = every === 7 ? 0 : 1; i < n; i += every)
    draw(
      svg,
      "text",
      { x: x(i), y: bottom + 20, "text-anchor": "middle", class: "tick" },
      num((i + 1) * data.span),
    );
  draw(
    svg,
    "text",
    { x: (left + right) / 2, y: height - 6, "text-anchor": "middle" },
    words.age,
  );
  const path = (v: number[]) => v.map((p, i) => `${x(i)},${y(p)}`).join("L");
  for (const k of LINES) {
    const band = data.age[k];
    draw(svg, "path", {
      d: `M${path(band.map((p) => p[1]))}L${band
        .map((p, i) => `${x(i)},${y(p[2])}`)
        .reverse()
        .join("L")}Z`,
      fill: COLORS[k],
      opacity: 0.12,
    });
  }
  for (const k of LINES)
    draw(svg, "path", {
      d: `M${path(data.age[k].map((p) => p[0]))}`,
      fill: "none",
      stroke: COLORS[k],
      "stroke-width": k === "site" ? 3 : 2,
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
    });
  // Une ligne suit la souris ou les flèches et lit les trois courbes.
  const cursor = draw(svg, "line", {
      y1: top,
      y2: bottom,
      stroke: INK,
      "stroke-width": 1,
      visibility: "hidden",
    }),
    dots = LINES.map((k) =>
      draw(svg, "circle", {
        r: 5,
        fill: COLORS[k],
        stroke: "#eceaf2",
        "stroke-width": 2,
        visibility: "hidden",
      }),
    ),
    note = tip(box);
  let at = 0;
  const read = (i: number, ty: number) => {
    at = Math.max(0, Math.min(n - 1, i));
    cursor.setAttribute("x1", String(x(at)));
    cursor.setAttribute("x2", String(x(at)));
    cursor.setAttribute("visibility", "visible");
    LINES.forEach((k, j) => {
      dots[j].setAttribute("cx", String(x(at)));
      dots[j].setAttribute("cy", String(y(data.age[k][at][0])));
      dots[j].setAttribute("visibility", "visible");
    });
    note.show(
      x(at),
      ty,
      words.older(num((at + 1) * data.span)),
      LINES.map((k) => `${names[k]} : ${points(data.age[k][at][0])}`).map(
        (s) => (english ? s.replace(" :", ":") : s),
      ),
    );
  };
  const leave = () => {
    note.hide();
    for (const e of [cursor, ...dots]) e.setAttribute("visibility", "hidden");
  };
  svg.setAttribute("tabindex", "0");
  svg.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect();
    read(
      Math.round(((e.clientX - r.left - x(0)) / (x(n - 1) - x(0))) * (n - 1)),
      e.clientY - r.top,
    );
  });
  svg.addEventListener("pointerleave", leave);
  svg.addEventListener("blur", leave);
  svg.addEventListener(
    "focus",
    () => svg.matches(":focus-visible") && read(at, 40),
  );
  svg.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[(e as KeyboardEvent).key];
    if (!step) return;
    e.preventDefault();
    read(at + step, 40);
  });
}

// ------------------------------------------------------ Les cinq conditions

const PANELS = {
  worst: { low: 45, high: 52, ticks: [46, 48, 50, 52] },
  strangers: { low: 45, high: 52, ticks: [46, 48, 50, 52] },
  attacker: { low: 78, high: 100, ticks: [80, 90, 100] },
} as const;

function panel(id: keyof typeof PANELS) {
  const box = $(id),
    kinds = Object.keys(data.conditions) as Kind[],
    row = 48,
    height = kinds.length * row + 30,
    { svg, width } = sheet(box, height, $(`${id}Title`).textContent!),
    { low, high, ticks } = PANELS[id],
    x = (v: number) => 6 + ((v - low) / (high - low)) * (width - 24),
    note = tip(box);
  for (const v of ticks) {
    const even = v === 50;
    draw(svg, "line", {
      x1: x(v),
      x2: x(v),
      y1: 4,
      y2: height - 26,
      stroke: even ? SOFT : LINE,
      "stroke-width": even ? 1.5 : 1,
      ...(even && { "stroke-dasharray": "6 4" }),
    });
    draw(
      svg,
      "text",
      { x: x(v), y: height - 8, "text-anchor": "middle", class: "tick" },
      points(v, 0),
    );
  }
  kinds.forEach((k, i) => {
    const [v, a, b] = data.conditions[k][id],
      cy = i * row + 34;
    // Le fond du nom coupe les repères : le texte reste lisible.
    const name = draw(
      svg,
      "text",
      { x: 0, y: cy - 15, class: "row" },
      names[k],
    ) as SVGTextElement;
    const size = name.getBBox();
    name.before(
      draw(svg, "rect", {
        x: 0,
        y: size.y,
        width: size.width + 6,
        height: size.height,
        fill: "#eceaf2",
      }),
    );
    draw(svg, "line", {
      x1: x(a),
      x2: x(b),
      y1: cy,
      y2: cy,
      stroke: COLORS[k],
      "stroke-width": 2,
    });
    draw(svg, "circle", {
      cx: x(v),
      cy,
      r: 6,
      fill: COLORS[k],
      stroke: "#eceaf2",
      "stroke-width": 2,
    });
    const after = x(b) + 52 < width;
    draw(
      svg,
      "text",
      {
        x: after ? x(b) + 8 : x(a) - 8,
        y: cy + 4,
        "text-anchor": after ? "start" : "end",
        class: "value",
      },
      points(v, id === "attacker" ? 0 : 1),
    );
    const hit = draw(svg, "rect", {
      x: 0,
      y: cy - row / 2 - 4,
      width,
      height: row,
      fill: "transparent",
    });
    hit.addEventListener("pointermove", () =>
      note.show(x(v), cy, names[k], [
        `${points(v)}, ${words.from(points(a), points(b))}`,
      ]),
    );
    hit.addEventListener("pointerleave", note.hide);
  });
}

// --------------------------------------------------------------- Les tables

function table(into: string, head: string[], rows: string[][]) {
  const e = document.createElement("table"),
    line = (cells: string[], tag: "th" | "td") => {
      const row = e.insertRow();
      cells.forEach((text, i) => {
        const c = document.createElement(i ? tag : "th");
        c.textContent = text;
        row.append(c);
      });
    };
  line(head, "th");
  rows.forEach((r) => line(r, "td"));
  $(into).replaceChildren(e);
}
const full = ([v, a, b]: number[]) =>
  `${points(v)} (${words.from(points(a), points(b))})`;

table(
  "agesTable",
  [words.age, ...LINES.map((k) => names[k])],
  data.age.site.map((_, i) => [
    num((i + 1) * data.span),
    ...LINES.map((k) => full(data.age[k][i])),
  ]),
);
const ids = Object.keys(PANELS) as (keyof typeof PANELS)[];
table(
  "measuresTable",
  [words.condition, ...ids.map((id) => $(`${id}Title`).textContent!)],
  (Object.keys(data.conditions) as Kind[]).map((k) => [
    names[k],
    ...ids.map((id) => full(data.conditions[k][id])),
  ]),
);

// -------------------------------------------------------------- Le bandeau

/** Un bandeau est trop étroit pour les lois du grand monde : un empire y prend tout. */
const laws = { ...DEFAULTS, reach: 1, rate: DEFAULTS.rate * 8 };
let strip: World | null = null;
/** Une tranche du monde, avec le nom du site gravé dedans. */
function banner() {
  const link = $("banner"),
    old = link.querySelector("canvas")!,
    canvas = old.cloneNode() as HTMLCanvasElement,
    cell = link.clientWidth < 700 ? 3 : 4,
    w = Math.ceil(link.clientWidth / cell),
    h = Math.ceil(link.clientHeight / cell),
    wall = new Uint8Array(w * h),
    margin = Math.round((link.clientWidth < 700 ? 20 : 32) / cell);
  // Les lettres occupent presque toute la hauteur du bandeau, ou toute la largeur.
  const probe = carve(
      new Uint8Array(w * h),
      w,
      h,
      ["METAMACHIA"],
      margin,
      5,
      w - 2 * margin,
    ),
    wide = (w - 2 * margin) * Math.min(1, (h - 10) / probe);
  carve(wall, w, h, ["METAMACHIA"], margin, 5, wide);
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w * cell}px`;
  canvas.style.height = `${h * cell}px`;
  strip?.dispose();
  old.replaceWith(canvas);
  const world = createGpuWorld(
    canvas,
    w,
    h,
    wall,
    (Math.random() * 2 ** 32) >>> 0,
  );
  strip = world;
  if (!world) return;
  link.classList.add("alive");
  canvas.addEventListener("webglcontextlost", () => {
    if (canvas.isConnected) link.classList.remove("alive");
  });
  for (let k = 0; k < 300; k++) world.step(laws);
  world.draw(0);
  if (calm) return;
  let odd = false;
  const frame = () => {
    if (!canvas.isConnected) return;
    requestAnimationFrame(frame);
    odd = !odd;
    if (odd || scrollY > link.clientHeight) return;
    world.step(laws);
    world.draw(0);
  };
  requestAnimationFrame(frame);
}

function figures() {
  ages();
  ids.forEach(panel);
}
let wide = 0,
  pending = 0;
addEventListener("resize", () => {
  clearTimeout(pending);
  pending = window.setTimeout(() => {
    if (innerWidth === wide) return;
    wide = innerWidth;
    figures();
    start();
  }, 200);
});
function start() {
  try {
    banner();
  } catch (error) {
    console.warn("Bandeau immobile.", error);
  }
}
document.fonts.ready.then(() => {
  wide = innerWidth;
  figures();
  start();
});

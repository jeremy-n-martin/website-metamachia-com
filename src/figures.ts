// Les figures de l'étude : elles ne bougent pas, mais se lisent à la souris et au clavier.
import {
  FAR,
  INK,
  LINE,
  PAST,
  SOFT,
  $,
  balance,
  draw,
  sheet,
  tip,
} from "./draw.js";
import { data } from "./study-data.js";
import { num, points, power, signed, t } from "./text.js";
import { DEFAULTS } from "./world.js";

type Kind = keyof typeof data.conditions;
const COLORS: Record<Kind, string> = {
  site: SOFT,
  empty: SOFT,
  random: SOFT,
  past: PAST,
  far: FAR,
};

// ------------------------------------------------------------ Le score d'un coup

function payoff() {
  const box = $("payoff"),
    height = 220,
    { svg, width } = sheet(box, height, t.payoff),
    left = 40,
    right = width - 14,
    x = (a: number) => left + ((a + 180) / 360) * (right - left),
    y = (v: number) => 92 - v * 72;
  for (const v of [-1, 0, 1]) {
    draw(svg, "line", {
      x1: left,
      x2: right,
      y1: y(v),
      y2: y(v),
      stroke: v ? LINE : SOFT,
    });
    draw(
      svg,
      "text",
      { x: left - 8, y: y(v) + 4, "text-anchor": "end", class: "tick" },
      v ? signed(v, 0) : "0",
    );
  }
  for (const a of [-180, -90, 0, 90, 180])
    draw(
      svg,
      "text",
      {
        x: x(a),
        y: 186,
        "text-anchor": a === 180 ? "end" : a === -180 ? "start" : "middle",
        class: "tick",
      },
      `${a < 0 ? "−" : ""}${Math.abs(a)}°`,
    );
  draw(
    svg,
    "text",
    { x: (left + right) / 2, y: 212, "text-anchor": "middle" },
    t.angle,
  );
  const d = Array.from({ length: 121 }, (_, i) => {
    const a = -180 + i * 3;
    return `${x(a).toFixed(1)},${y(Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
  }).join("L");
  draw(svg, "path", {
    d: `M${d}`,
    fill: "none",
    stroke: PAST,
    "stroke-width": 2,
  });
  for (const a of [-90, 90])
    draw(svg, "circle", {
      cx: x(a),
      cy: y(a / 90),
      r: 4,
      fill: PAST,
      stroke: "#fff",
      "stroke-width": 2,
    });
}

// ------------------------------------------------------ Le tournoi entre générations

/** `value(i, j)` : score de la génération i contre la génération j, de −1 à 1, ou null. */
export function tournament(
  id: string,
  label: string,
  value: (i: number, j: number) => number | null,
) {
  const box = $(id),
    n = data.paths.first[0].length,
    left = 46,
    size = box.clientWidth - left,
    cell = size / n,
    { svg } = sheet(box, size + 44, label),
    note = tip(box);
  const squares = Array.from({ length: n * n }, (_, k) =>
    draw(svg, "rect", {
      x: left + (k % n) * cell,
      y: size - (Math.floor(k / n) + 1) * cell,
      width: cell - 0.75,
      height: cell - 0.75,
      fill: "#f7f8f9",
    }),
  );
  for (let i = 0; i < n; i += 5) {
    const text = num(i * data.span);
    draw(
      svg,
      "text",
      {
        x: left - 6,
        y: size - (i + 0.5) * cell + 4,
        "text-anchor": "end",
        class: "tick",
      },
      text,
    );
    draw(
      svg,
      "text",
      {
        x: left + (i + 0.5) * cell,
        y: size + 16,
        "text-anchor": "middle",
        class: "tick",
      },
      text,
    );
  }
  draw(
    svg,
    "text",
    { x: left + size / 2, y: size + 38, "text-anchor": "middle" },
    t.faced,
  );
  svg.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top,
      j = Math.floor((x - left) / cell),
      i = Math.floor((size - y) / cell),
      v = i >= 0 && j >= 0 && i < n && j < n && i !== j ? value(i, j) : null;
    if (v === null) return note.hide();
    note.show(x, y, points(50 + 50 * v), [
      t.cell(num(i * data.span), num(j * data.span), points(50 + 50 * v)),
    ]);
  });
  svg.addEventListener("pointerleave", note.hide);
  return () =>
    squares.forEach((s, k) => {
      const i = Math.floor(k / n),
        v = i === k % n ? 0 : value(i, k % n);
      s.setAttribute("fill", v === null ? "#f7f8f9" : balance(v, 0.2));
    });
}
const average = (i: number, j: number): number =>
  i < j ? -average(j, i) : data.matrix[(i * (i - 1)) / 2 + j] / 50 - 1;

// ------------------------------------------------------------- Les deux paramètres

function laws() {
  const box = $("laws"),
    reaches = [...new Set(data.laws.map((c) => c[0]))],
    rates = [...new Set(data.laws.map((c) => c[1]))],
    left = 92,
    row = 46,
    { svg, width } = sheet(
      box,
      rates.length * row + 46,
      $("lawsTitle").textContent!,
    ),
    w = (width - left) / reaches.length,
    note = tip(box);
  for (const [r, k, v] of data.laws) {
    const x = left + reaches.indexOf(r) * w,
      y = (rates.length - 1 - rates.indexOf(k)) * row,
      // Une seule teinte, du clair au foncé : plus c'est foncé, plus l'attaquant gagne.
      mix = (a: number, b: number) => Math.round(a + (b - a) * v);
    const square = draw(svg, "rect", {
      x,
      y,
      width: w - 2,
      height: row - 2,
      fill: `rgb(${mix(238, 20)} ${mix(242, 52)} ${mix(249, 110)})`,
    });
    draw(
      svg,
      "text",
      {
        x: x + w / 2 - 1,
        y: y + row / 2 + 4,
        "text-anchor": "middle",
        class: "value",
        fill: v > 0.6 ? "#fff" : INK,
        "pointer-events": "none",
      },
      num(v, 2),
    );
    square.addEventListener("pointermove", () =>
      note.show(
        x,
        y + 20,
        t.law(String(r), power(DEFAULTS.rate * k), num(v, 2)),
      ),
    );
    square.addEventListener("pointerleave", note.hide);
    if (r === DEFAULTS.reach && k === 1)
      draw(svg, "rect", {
        x: x - 1,
        y: y - 1 + 1,
        width: w,
        height: row - 2,
        fill: "none",
        stroke: FAR,
        "stroke-width": 2.5,
      });
  }
  rates.forEach((k, i) =>
    draw(
      svg,
      "text",
      {
        x: left - 8,
        y: (rates.length - 1 - i) * row + row / 2 + 4,
        "text-anchor": "end",
        class: "tick",
      },
      power(DEFAULTS.rate * k),
    ),
  );
  reaches.forEach((r, i) =>
    draw(
      svg,
      "text",
      {
        x: left + (i + 0.5) * w,
        y: rates.length * row + 16,
        "text-anchor": "middle",
        class: "tick",
      },
      String(r),
    ),
  );
  draw(
    svg,
    "text",
    {
      x: left + (width - left) / 2,
      y: rates.length * row + 40,
      "text-anchor": "middle",
    },
    t.reach,
  );
}

// ----------------------------------------------- Les victoires selon l'âge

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
    n = data.age.length,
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
  draw(svg, "text", { x: left + 6, y: y(50) + 17, class: "tick" }, t.even);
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
    t.age,
  );
  const path = (v: number[]) => v.map((p, i) => `${x(i)},${y(p)}`).join("L");
  draw(svg, "path", {
    d: `M${path(data.age.map((p) => p[1]))}L${data.age
      .map((p, i) => `${x(i)},${y(p[2])}`)
      .reverse()
      .join("L")}Z`,
    fill: PAST,
    opacity: 0.14,
  });
  draw(svg, "path", {
    d: `M${path(data.age.map((p) => p[0]))}`,
    fill: "none",
    stroke: PAST,
    "stroke-width": 2,
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
  });
  // Un repère suit la souris ou les flèches et lit la courbe.
  const cursor = draw(svg, "line", {
      y1: top,
      y2: bottom,
      stroke: INK,
      "stroke-width": 1,
      visibility: "hidden",
    }),
    dot = draw(svg, "circle", {
      r: 5,
      fill: PAST,
      stroke: "#fff",
      "stroke-width": 2,
      visibility: "hidden",
    }),
    note = tip(box);
  let at = 0;
  const read = (i: number, ty: number) => {
    at = Math.max(0, Math.min(n - 1, i));
    cursor.setAttribute("x1", String(x(at)));
    cursor.setAttribute("x2", String(x(at)));
    cursor.setAttribute("visibility", "visible");
    dot.setAttribute("cx", String(x(at)));
    dot.setAttribute("cy", String(y(data.age[at][0])));
    dot.setAttribute("visibility", "visible");
    note.show(x(at), ty, t.older(num((at + 1) * data.span)), [
      `${t.wins}${t.colon} ${full(data.age[at])}`,
    ]);
  };
  const leave = () => {
    note.hide();
    for (const e of [cursor, dot]) e.setAttribute("visibility", "hidden");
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
      t.names[k],
    ) as SVGTextElement;
    const size = name.getBBox();
    name.before(
      draw(svg, "rect", {
        x: 0,
        y: size.y,
        width: size.width + 6,
        height: size.height,
        fill: "#fff",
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
      stroke: "#fff",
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
      note.show(x(v), cy, t.names[k], [full(data.conditions[k][id])]),
    );
    hit.addEventListener("pointerleave", note.hide);
  });
}

// ------------------------------------------------------ Les attaquants lâchés

const RELEASED = ["site", "past", "far"] as const;

function released() {
  const box = $("released"),
    wide = box.clientWidth,
    r = wide < 560 ? 3 : 4,
    x = (v: number) => 8 + (v / 100) * (wide - 32);
  // Des points trop proches s'empilent : chaque ligne prend la hauteur qu'il lui faut.
  let bottom = 0;
  const rows = RELEASED.map((k) => {
    const { mean, peaks } = data.released[k],
      dots: { v: number; dy: number }[] = [];
    for (const v of [...peaks].sort((a, b) => a - b)) {
      let dy = 0;
      for (let n = 1; ; n++) {
        if (
          dots.every((d) => Math.hypot(x(d.v) - x(v), d.dy - dy) >= 2 * r - 1)
        )
          break;
        dy = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 2;
      }
      dots.push({ v, dy });
    }
    const half = Math.max(20, ...dots.map((d) => Math.abs(d.dy) + r + 3)),
      top = bottom + 18,
      cy = top + 10 + half;
    bottom = cy + half + 8;
    return { k, mean: mean[0], dots, half, top, cy };
  });
  const { svg } = sheet(box, bottom + 26, $("releasedTitle").textContent!),
    note = tip(box);
  for (const v of [0, 25, 50, 75, 100]) {
    draw(svg, "line", {
      x1: x(v),
      x2: x(v),
      y1: 4,
      y2: bottom,
      stroke: LINE,
    });
    draw(
      svg,
      "text",
      {
        x: x(v),
        y: bottom + 18,
        "text-anchor": v ? "middle" : "start",
        class: "tick",
      },
      points(v, 0),
    );
  }
  for (const { k, mean, dots, half, top, cy } of rows) {
    draw(
      svg,
      "text",
      { x: x(0) + 4, y: top, class: "value" },
      `${t.names[k]}${t.colon} ${t.onAverage(points(mean, 0))}`,
    );
    for (const { v, dy } of dots) {
      const dot = draw(svg, "circle", {
        cx: x(v),
        cy: cy + dy,
        r,
        fill: COLORS[k],
        opacity: 0.75,
      });
      dot.addEventListener("pointerenter", () =>
        note.show(x(v), cy + dy, t.names[k], [points(v)]),
      );
      dot.addEventListener("pointerleave", note.hide);
    }
    draw(svg, "line", {
      x1: x(mean),
      x2: x(mean),
      y1: cy - half,
      y2: cy + half,
      stroke: INK,
      "stroke-width": 3,
    });
  }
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
  `${points(v)} (${t.interval("95", points(a), points(b))})`;

table(
  "agesTable",
  [t.age, t.wins],
  data.age.map((v, i) => [num((i + 1) * data.span), full(v)]),
);
const ids = Object.keys(PANELS) as (keyof typeof PANELS)[];
table(
  "measuresTable",
  [t.condition, ...ids.map((id) => $(`${id}Title`).textContent!)],
  (Object.keys(data.conditions) as Kind[]).map((k) => [
    t.names[k],
    ...ids.map((id) => full(data.conditions[k][id])),
  ]),
);

table(
  "releasedTable",
  [t.condition, t.average, t.largest],
  RELEASED.map((k) => [
    t.names[k],
    full(data.released[k].mean),
    points(Math.max(...data.released[k].peaks)),
  ]),
);

table(
  "plannedTable",
  t.table,
  data.planned.map(({ measure, against, gap, verdict }) => {
    const score = measure === "exploitabilite",
      f = (v: number) => signed(v, score ? 2 : 1);
    return [
      t.against[against as "site" | "far"],
      t.measures[measure],
      score ? f(gap[0]) : t.point(f(gap[0])),
      `${f(gap[1])} ; ${f(gap[2])}`,
      t.verdicts[verdict],
    ];
  }),
);

/** Redessine tout à la largeur actuelle de la page. */
export function figures() {
  payoff();
  tournament("matrix", $("matrixTitle").textContent!, average)();
  ages();
  ids.forEach(panel);
  released();
  laws();
}

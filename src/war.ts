// La guerre des prénoms : au premier jour, le monde est coupé en deux moitiés égales, et
// un prénom est écrit dans chacune. Tous les réseaux sont tirés au hasard : les deux camps
// ont les mêmes chances. main.ts ne connaît que l'objet rendu par createWar.
import { drawFront } from "./charts.js";
import { CAMP, css } from "./palette.js";
import { num, percent, t } from "./text.js";
import { CAMPS, type Saved, type World } from "./world.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Durée d'une guerre, en générations : trente secondes à vitesse normale. */
export const WAR = 1800;
const LONGEST = 14;

export type Names = [string, string];
export type Box = { x: number; y: number; w: number; h: number };

/** Ni caractère invisible, ni prénom trop long pour son camp. */
export const clean = (name: string) =>
  [...name.replace(/[\p{C}\p{Z}\s]+/gu, " ").trim()]
    .slice(0, LONGEST)
    .join("")
    .trim();

export const encodeWar = ([a, b]: Names) =>
  `guerre=${encodeURIComponent(a)}&contre=${encodeURIComponent(b)}`;

/** Lit un lien reçu. Il faut deux prénoms. */
export function decodeWar(hash: string): Names | null {
  if (hash.length > 400) return null;
  const q = new URLSearchParams(hash.replace(/^#/, "")),
    names = [q.get("guerre"), q.get("contre")].map((n) => clean(n ?? ""));
  return names[0] && names[1] ? (names as Names) : null;
}

/** Coupe les cases habitées en deux moitiés égales, côte à côte ou l'une sur l'autre. */
export function halves(
  living: number[],
  w: number,
  beside: boolean,
): [number[], number[]] {
  const key = (i: number) => (beside ? i % w : Math.floor(i / w)),
    order = [...living].sort((a, b) => key(a) - key(b) || a - b),
    half = order.length >> 1;
  return [order.slice(0, half), order.slice(half)];
}

/**
 * Le plus grand rectangle de cette proportion (largeur / hauteur) qui tient dans ces cases,
 * placé au milieu de ce qui lui est permis. S'il reste de la hauteur, il s'étire un peu :
 * un long prénom gagne ainsi en force.
 */
export function room(
  cells: number[],
  w: number,
  h: number,
  ratio: number,
  stretch = 1.6,
): Box {
  // Somme des cases libres au-dessus et à gauche de chaque point.
  const sum = new Uint32Array((w + 1) * (h + 1));
  for (const i of cells)
    sum[(Math.floor(i / w) + 1) * (w + 1) + (i % w) + 1] = 1;
  for (let y = 1; y <= h; y++)
    for (let x = 1; x <= w; x++) {
      const k = y * (w + 1) + x;
      sum[k] += sum[k - 1] + sum[k - w - 1] - sum[k - w - 2];
    }
  const places = (bw: number, bh: number) => {
      const found: [number, number][] = [];
      for (let y = 0; y + bh <= h; y++)
        for (let x = 0; x + bw <= w; x++) {
          const a = y * (w + 1) + x,
            b = (y + bh) * (w + 1) + x;
          if (sum[b + bw] - sum[a + bw] - sum[b] + sum[a] === bw * bh)
            found.push([x, y]);
        }
      return found;
    },
    /** La plus grande valeur qui a encore une place, entre `low`, qui en a une, et `high`. */
    most = (low: number, high: number, fits: (v: number) => boolean) => {
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (fits(mid)) low = mid;
        else high = mid - 1;
      }
      return low;
    },
    wide = (bh: number) => Math.max(1, Math.round(bh * ratio)),
    // Un cran de moins que le maximum, pour avoir le choix de la place.
    size = Math.max(1, most(1, h, (v) => places(wide(v), v).length > 0) - 1),
    bw = wide(size),
    bh = most(
      size,
      Math.min(h, Math.floor(size * stretch)),
      (v) => places(bw, v).length > 0,
    ),
    found = places(bw, bh);
  if (!found.length) return { x: 0, y: 0, w: 0, h: 0 };
  const [mx, my] = [0, 1].map(
      (k) => found.reduce((a, p) => a + p[k], 0) / found.length,
    ),
    off = ([x, y]: [number, number]) => (x - mx) ** 2 + (y - my) ** 2,
    [x, y] = found.reduce((a, p) => (off(p) < off(a) ? p : a));
  return { x, y, w: bw, h: bh };
}

/** Écrit les deux prénoms dans un monde du premier jour, et donne chaque case à un camp. */
export function plant(saved: Saved, living: number[], names: Names): Saved {
  const { w, h, states } = saved,
    canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true })!,
    // Mesurées en grand : des lettres, sans le vide que la police laisse autour.
    words = names.map((name) =>
      ["expanded ", ""].map((style) => {
        const text = name.toLocaleUpperCase(t.locale),
          font = `${style}800 200px Archivo, sans-serif`;
        c.font = font;
        const m = c.measureText(text),
          up = m.actualBoundingBoxAscent,
          left = m.actualBoundingBoxLeft,
          wide = Math.max(1, left + m.actualBoundingBoxRight),
          high = Math.max(1, up + m.actualBoundingBoxDescent);
        return { text, font, up, left, wide, high };
      }),
    ),
    // Camps côte à côte ou superposés, lettres larges ou non : au plus grand des prénoms.
    plans = [true, false].map((beside) => {
      const camps = halves(living, w, beside),
        places = camps.map((cells, k) => {
          const [a, b] = words[k].map((word) => ({
            word,
            // Une marge autour du mot.
            box: room(
              cells,
              w,
              h,
              (word.wide + 0.2 * word.high) / (1.25 * word.high),
            ),
          }));
          return b.box.h > a.box.h ? b : a;
        });
      return { camps, places, size: Math.min(...places.map((p) => p.box.h)) };
    }),
    { camps, places } = plans[plans[0].size >= plans[1].size ? 0 : 1];
  camps.forEach((cells, k) => {
    const {
      box,
      word: { text, font, up, left, wide, high },
    } = places[k];
    c.clearRect(0, 0, w, h);
    c.save();
    c.translate(box.x, box.y);
    c.scale(box.w / (wide + 0.2 * high), box.h / (1.25 * high));
    c.font = font;
    c.fillText(text, left + 0.1 * high, up + 0.125 * high);
    c.restore();
    const ink = c.getImageData(0, 0, w, h).data;
    for (const i of cells)
      states[i * 4 + 3] = CAMPS + 2 * k + (ink[i * 4 + 3] > 110 ? 1 : 0);
  });
  return saved;
}

export function createWar(host: {
  world(): World;
  living(): number[];
  canvas(): HTMLCanvasElement;
  /** Un monde neuf, où les prénoms sont écrits. */
  begin(plant: (saved: Saved) => Saved): void;
  /** Le panneau montre la guerre, ou revient à ce qu'il disait. */
  shown(): void;
  /** Le titre laisse sa place, ou la reprend. */
  title(): void;
  /** La guerre est finie : le monde s'arrête sur sa dernière image. */
  finish(): void;
  /** Le visiteur quitte la guerre : le monde reprend sa vie. */
  leave(): void;
  announce(message: string): void;
}) {
  let state: "off" | "form" | "live" | "over" = "off",
    names: Names = ["", ""],
    past: [time: number, share: number][] = [],
    asked: object | null = null,
    /** Heure réelle du début : les prénoms se lisent avant de se défaire. */
    at = 0;
  const colors = CAMP.map(([a, b]) =>
    css(a.map((v, i) => v * 0.55 + b[i] * 0.45) as typeof a),
  ) as [string, string];
  ["warA", "warB"].forEach((id, k) => ($(id).style.color = colors[k]));

  const on = () => state !== "off",
    fought = () => state === "live" || state === "over";
  function show(next: typeof state) {
    state = next;
    $("warForm").hidden = state !== "form";
    $("warLive").hidden = state === "form" || state === "off";
    $("rematch2").classList.toggle("go", state === "over");
    host.shown();
  }

  function paint() {
    const [time, share] = past.at(-1)!,
      tied = Math.abs(share - 0.5) < 0.005,
      leader = names[share > 0.5 ? 0 : 1],
      // Les deux nombres affichés font toujours 100.
      a =
        share > 0 && share < 1
          ? Math.min(0.99, Math.max(0.01, Math.round(share * 100) / 100))
          : share;
    $("warA").textContent = percent(a);
    $("warB").textContent = percent(1 - a);
    $("nameA").textContent = names[0];
    $("nameB").textContent = names[1];
    const all = share === 0 || share === 1;
    $("warText").textContent = !time
      ? t.warStart
      : state === "over"
        ? tied
          ? t.warEven
          : all
            ? t.warAll(leader, num(time))
            : t.warWon(leader, num(time))
        : tied
          ? t.warTied(num(time))
          : t.warLead(leader, num(time));
    drawFront($<HTMLCanvasElement>("front"), past, WAR, colors);
  }

  function start(next: Names) {
    names = next;
    past = [[0, 0.5]];
    asked = null;
    at = performance.now();
    history.replaceState(null, "", `#${encodeWar(names)}`);
    $<HTMLAnchorElement>("lang").hash = location.hash;
    $("sent").textContent = "";
    show("live");
    host.begin((saved) => plant(saved, host.living(), names));
    paint();
    host.announce(`${names.join(" – ")}. ${t.warStart}`);
  }

  function ask(last: boolean) {
    if (asked && !last) return;
    const mine = (asked = {}),
      time = host.world().time;
    host.world().count(
      CAMPS,
      (cells) => {
        if (asked !== mine || state !== "live") return;
        asked = null;
        const share = cells / host.living().length;
        if (time > past.at(-1)![0]) past.push([time, share]);
        const done = last || share === 0 || share === 1;
        if (done) {
          show("over");
          host.finish();
        }
        paint();
        if (done)
          host.announce(
            `${$("warText").textContent} ${names[0]} ${$("warA").textContent}, ${names[1]} ${$("warB").textContent}.`,
          );
      },
      CAMPS + 1,
    );
  }

  /** L'adresse ne porte plus cette guerre : recharger la page ne la relance pas. */
  function forget() {
    if (!decodeWar(location.hash)) return;
    history.replaceState(null, "", location.pathname + location.search);
    $<HTMLAnchorElement>("lang").hash = "";
  }

  function leave() {
    if (!on()) return;
    const fought = state !== "form";
    asked = null;
    forget();
    show("off");
    if (fought) host.title();
  }

  const link = () =>
    `${location.origin}${location.pathname}#${encodeWar(names)}`;

  /** L'image à garder : le monde tel qu'il est, et le score dessous. */
  function picture(): HTMLCanvasElement {
    const big = document.createElement("canvas"),
      c = big.getContext("2d")!,
      from = host.canvas(),
      W = (big.width = 1200),
      H = (big.height = 1200),
      top = 850,
      k = Math.max(W / from.width, top / from.height);
    c.fillStyle = "#150f1f";
    c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = false;
    c.save();
    c.beginPath();
    c.rect(0, 0, W, top);
    c.clip();
    // Le panneau est à gauche : s'il faut couper, on garde la droite.
    c.drawImage(
      from,
      W - from.width * k,
      (top - from.height * k) * (from.height * k > top ? 0.5 : 0),
      from.width * k,
      from.height * k,
    );
    c.restore();
    const share = $("warA").textContent!,
      other = $("warB").textContent!;
    [
      { name: names[0], share, x: 48, align: "left" as const },
      { name: names[1], share: other, x: W - 48, align: "right" as const },
    ].forEach(({ name, share, x, align }, k) => {
      c.textAlign = align;
      c.fillStyle = colors[k];
      c.font = "expanded 800 104px Archivo, sans-serif";
      c.fillText(share, x, top + 130);
      c.fillStyle = "#f4f1fa";
      c.font = "700 46px Archivo, sans-serif";
      c.fillText(name, x, top + 190, W / 2 - 70);
    });
    const front = $<HTMLCanvasElement>("front");
    c.drawImage(front, 48, top + 220, W - 96, 70);
    c.textAlign = "left";
    c.fillStyle = "#c9c1d8";
    c.font = "500 26px Archivo, sans-serif";
    c.fillText("metamachia.com", 48, H - 20);
    return big;
  }

  $("toWar").addEventListener("click", () => {
    show("form");
    $("first").focus({ preventScroll: true });
  });
  $("warForm").addEventListener("submit", (e) => {
    e.preventDefault();
    start(
      ["first", "second"].map(
        (id, k) => clean($<HTMLInputElement>(id).value) || t.warNames[k],
      ) as Names,
    );
    $("rematch2").focus({ preventScroll: true });
  });
  $("warForm").addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("warCancel").click();
  });
  $("warCancel").addEventListener("click", () => {
    show("off");
    $("toWar").focus({ preventScroll: true });
  });
  $("rematch2").addEventListener("click", () => start(names));
  $("warQuit").addEventListener("click", () => {
    leave();
    host.leave();
    $("toWar").focus({ preventScroll: true });
  });
  $("sendWar").addEventListener("click", async () => {
    const text = t.warShare(...names);
    try {
      // Sur un téléphone, la feuille de partage ; ailleurs, le presse-papiers.
      if (navigator.share && matchMedia("(pointer: coarse)").matches)
        await navigator.share({ text, url: link() });
      else {
        await navigator.clipboard.writeText(link());
        $("warText").textContent = $("sent").textContent = t.warCopied;
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") prompt(t.copyThis, link());
    }
  });
  $("keepWar").addEventListener("click", () =>
    picture().toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `metamachia-${names.join("-")}.png`.replace(
        /[\\/:*?"<>|\s]+/g,
        "-",
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }, "image/png"),
  );

  /** Un lien partagé porte deux prénoms : leur guerre commence aussitôt. */
  function welcome(): boolean {
    const next = decodeWar(location.hash);
    if (!next) return false;
    $<HTMLInputElement>("first").value = next[0];
    $<HTMLInputElement>("second").value = next[1];
    start(next);
    return true;
  }
  addEventListener("hashchange", () => welcome() && scrollTo({ top: 0 }));

  return {
    on,
    /** Une guerre se joue ou vient de finir ; le formulaire, lui, n'arrête rien. */
    fought,
    live: () => state === "live",
    leave,
    welcome,
    /** À appeler à chaque génération. */
    advance(time: number) {
      if (state === "live" && (time % 8 === 0 || time >= WAR))
        ask(time === WAR);
    },
    over: () => state === "over",
    /** Les prénoms restent lisibles un instant, puis tout s'accélère. */
    pace(now: number) {
      if (state !== "live") return 1;
      const age = (now - at) / 1000;
      return age < 1.6 ? 0 : Math.min(1, 0.06 + ((age - 1.6) / 5) ** 2);
    },
    /** De combien les lettres ressortent sur leur camp ; 0 s'il n'y a pas de guerre. */
    contrast: () =>
      fought() ? Math.max(0.28, 1 - host.world().time / 500) : 0,
  };
}

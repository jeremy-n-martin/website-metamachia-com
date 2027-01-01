// La guerre des prénoms : au premier jour, le monde est coupé en deux moitiés égales, et
// un prénom est écrit dans chacune. Tous les réseaux sont tirés au hasard : les deux camps
// ont les mêmes chances. main.ts ne connaît que l'objet rendu par createWar.
import { drawFront } from "./charts.js";
import { CAMP, INK, css } from "./palette.js";
import { num, percent, t } from "./text.js";
import { CAMPS, type Saved, type World } from "./world.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Durée d'une guerre, en générations : trente secondes à vitesse normale. */
export const lasts = (world: World) => (world.kind === "cpu" ? 360 : 1800);
const LONGEST = 18;

export type Names = [string, string];
export type Box = { x: number; y: number; w: number; h: number };

/** Ni caractère invisible, ni prénom trop long pour son camp. */
export const clean = (name: string) =>
  [...name.replace(/[\p{C}\p{Z}\s\ufffd]+/gu, " ").trim()]
    .slice(0, LONGEST)
    .join("")
    .trim();

/** `score` : la part du premier, en pour cent, chez celui qui envoie le lien. */
export const encodeWar = ([a, b]: Names, score?: number) =>
  `guerre=${encodeURIComponent(a)}&contre=${encodeURIComponent(b)}${score === undefined ? "" : `&score=${score}`}`;

export type Invite = { names: Names; score: number | null };

/** Lit un lien reçu. Il faut deux prénoms ; un score abîmé est ignoré. */
export function decodeWar(hash: string): Invite | null {
  if (hash.length > 400) return null;
  const q = new URLSearchParams(hash.replace(/^#/, "")),
    names = [q.get("guerre"), q.get("contre")].map((n) => clean(n ?? ""));
  if (!names[0] || !names[1]) return null;
  const score = /^(\d{1,2}|100)$/.test(q.get("score") ?? "")
    ? Number(q.get("score"))
    : null;
  return { names: names as Names, score };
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
  /** La place du panneau dans le monde, en cases de l'image. */
  hole(): Box;
  /** La guerre passe devant les familles. */
  front(): void;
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
    at = 0,
    /** La hauteur du titre et de la règle, pour que le panneau garde sa taille. */
    tall = 0,
    /** Le monde tel qu'il était au dernier décompte. */
    last: HTMLCanvasElement | null = null,
    /** Les prénoms encore lisibles, pour l'image à garder. */
    poster: HTMLCanvasElement | null = null,
    /** Le score de celui qui a envoyé le lien. */
    theirs: number | null = null;
  const space = $("war").parentElement!;
  const colors = CAMP.map(([a, b]) =>
    css(a.map((v, i) => v * 0.55 + b[i] * 0.45) as typeof a),
  ) as [string, string];
  ["warA", "warB"].forEach((id, k) => ($(id).style.color = colors[k]));

  const on = () => state !== "off",
    fought = () => state === "live" || state === "over";
  /** De combien les lettres ressortent sur leur camp ; 0 s'il n'y a pas de guerre. */
  const contrast = () =>
    fought() ? Math.max(0.28, 1 - host.world().time / 500) : 0;

  function show(next: typeof state) {
    state = next;
    $("warForm").hidden = state !== "form";
    $("warLive").hidden = state === "form" || state === "off";
    const over = state === "over";
    for (const id of ["rematch2", "sendWar", "keepWar"]) $(id).hidden = !over;
    if (!over) space.style.height = "";
    $("warText").hidden = over;
    $("warLive").classList.toggle("over", over);
    $("warNames").textContent = over ? t.warTry : t.warYours;
    $("warLead").hidden = !fought();
    $("lead").hidden = fought();
    document.body.classList.toggle("at-war", fought());
    document.body.classList.toggle("at-end", over);
    host.shown();
  }

  /** La part du premier, en centièmes. Un camp vivant n'est jamais à 0. */
  function score() {
    const share = past.at(-1)![1];
    return share > 0 && share < 1
      ? Math.min(0.99, Math.max(0.01, Math.round(share * 100) / 100))
      : share;
  }

  function paint() {
    const [time, share] = past.at(-1)!,
      a = score(),
      // À égalité d'affichage, personne ne mène.
      tied = a === 0.5,
      leader = names[a > 0.5 ? 0 : 1];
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
    drawFront($<HTMLCanvasElement>("front"), past, lasts(host.world()), colors);
  }

  /** Une phrase sous le titre, puis le score de celui qui a envoyé le lien. */
  function rule(first: string) {
    $("warRule").textContent =
      theirs === null
        ? first
        : `${first} ${(state === "over" ? t.warSender : t.warTheirs)(names[0], percent(theirs / 100), names[1], percent(1 - theirs / 100))}`;
  }

  function start(next: Names) {
    names = next;
    past = [[0, 0.5]];
    asked = null;
    last = null;
    at = performance.now();
    $("warTitle").textContent = t.warTitle(...names);
    rule(t.warRule(num(lasts(host.world()))));
    host.front();
    history.replaceState(null, "", `#${encodeWar(names)}`);
    $<HTMLAnchorElement>("lang").hash = location.hash;
    $("sent").textContent = "";
    show("live");
    host.begin((saved) => plant(saved, host.living(), names));
    poster = snapshot();
    paint();
    host.announce(`${$("warTitle").textContent} ${$("warRule").textContent}`);
  }

  function ask(final: boolean) {
    if (asked && !final) return;
    const mine = (asked = {}),
      time = host.world().time;
    host.world().count(
      CAMPS,
      (cells) => {
        if (asked !== mine || state !== "live") return;
        asked = null;
        const share = cells / host.living().length;
        if (time > past.at(-1)![0]) past.push([time, share]);
        const done = final || share === 0 || share === 1;
        if (done) {
          last = snapshot();
          tall = $("warLead").offsetHeight;
          show("over");
          host.finish();
        }
        paint();
        if (!done) return;
        host.announce(
          `${$("warText").textContent} ${names[0]} ${$("warA").textContent}, ${names[1]} ${$("warB").textContent}.`,
        );
        // La règle a servi : le résultat prend sa place, et la courbe ce qui reste.
        rule($("warText").textContent!);
        space.style.height = `${space.offsetHeight + tall - $("warLead").offsetHeight}px`;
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
    `${location.origin}${location.pathname}#${encodeWar(names, Math.round(score() * 100))}`;

  /** Une copie du monde, sans ce que la page pose dessus. */
  function snapshot() {
    const from = host.canvas(),
      copy = document.createElement("canvas");
    host.world().draw(0, false, contrast());
    copy.width = from.width;
    copy.height = from.height;
    copy.getContext("2d")!.drawImage(from, 0, 0);
    return copy;
  }

  /**
   * L'image à garder : les prénoms au départ, puis le monde à la fin, et le score là où
   * était le panneau. Sur téléphone, il tenait toute la largeur : le score passe dessous.
   */
  function picture(): HTMLCanvasElement {
    const big = document.createElement("canvas"),
      c = big.getContext("2d")!,
      views = [poster ?? snapshot(), last ?? snapshot()],
      { width: w, height: h } = views[1],
      hole = host.hole(),
      side = hole.w >= w,
      W = side ? 1200 : 1400,
      k = (side ? W / 2 - 6 : W) / w,
      tall = Math.round((side ? hole.y : h) * k),
      // Deux cadres pour écrire : le vainqueur, puis la courbe.
      frames = side
        ? [0, 1].map((n) => ({ x: (n * W) / 2, y: tall, w: W / 2, h: 330 }))
        : [0, 1].map((n) => ({
            x: 0,
            y: n * (tall + 12) + hole.y * k,
            w: hole.w * k,
            h: hole.h * k,
          }));
    big.width = W;
    big.height = side ? tall + 330 : 2 * tall + 12;
    c.fillStyle = css(INK);
    c.fillRect(0, 0, big.width, big.height);
    c.imageSmoothingEnabled = false;
    views.forEach((v, n) =>
      c.drawImage(
        v,
        0,
        0,
        w,
        side ? hole.y : h,
        side ? n * (W / 2 + 6) : 0,
        side ? 0 : n * (tall + 12),
        w * k,
        tall,
      ),
    );
    frames.forEach((f) => c.fillRect(f.x, f.y, f.w, f.h));
    const write = (
      text: string,
      n: number,
      [x, y]: [number, number],
      size: number,
      color: string,
      align: CanvasTextAlign = "left",
      room = 0.88,
    ) => {
      const f = frames[n],
        // Sur une seule ligne, quitte à écrire plus petit.
        fit = (px: number) => {
          c.font = `${px > 40 ? "expanded " : ""}800 ${px}px Archivo, sans-serif`;
          return c.measureText(text).width;
        },
        most = f.w * room,
        px = Math.min(size, (size * most) / fit(size));
      fit(px);
      c.textAlign = align;
      c.fillStyle = color;
      c.fillText(text, f.x + x * f.w, f.y + y * f.h);
    };
    const a = score(),
      tied = a === 0.5,
      first = a > 0.5,
      size = Math.min(frames[0].h / 4.4, frames[0].w / 5),
      plain = "#f4f1fa";
    write(
      tied ? t.warTie : t.warVictory(names[first ? 0 : 1]),
      0,
      [0.06, 0.34],
      size * 1.2,
      tied ? plain : colors[first ? 0 : 1],
    );
    write(percent(a), 0, [0.06, 0.66], size, colors[0], "left", 0.42);
    write(percent(1 - a), 0, [0.94, 0.66], size, colors[1], "right", 0.42);
    write(names[0], 0, [0.06, 0.82], size * 0.42, plain, "left", 0.42);
    write(names[1], 0, [0.94, 0.82], size * 0.42, plain, "right", 0.42);
    const f = frames[1];
    c.drawImage(
      $<HTMLCanvasElement>("front"),
      f.x + 0.06 * f.w,
      f.y + 0.14 * f.h,
      0.88 * f.w,
      0.3 * f.h,
    );
    write(
      t.warCaption(num(past.at(-1)![0])),
      1,
      [0.06, 0.62],
      size * 0.34,
      plain,
    );
    write("metamachia.com", 1, [0.06, 0.82], size * 0.5, "#ffb800");
    return big;
  }

  /** Un nouveau duo : on quitte la guerre en cours, et le titre revient. */
  function form() {
    if (fought()) {
      leave();
      host.leave();
    }
    host.front();
    theirs = null;
    show("form");
    $("first").focus({ preventScroll: true });
  }

  ["first", "second"].forEach(
    (id, k) => ($<HTMLInputElement>(id).placeholder = t.warNames[k]),
  );
  $("toWar").addEventListener("click", form);
  $("warNames").addEventListener("click", form);
  $("warForm").addEventListener("submit", (e) => {
    e.preventDefault();
    start(
      ["first", "second"].map(
        (id, k) => clean($<HTMLInputElement>(id).value) || t.warNames[k],
      ) as Names,
    );
    $("warNames").focus({ preventScroll: true });
  });
  $("warForm").addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("warCancel").click();
  });
  $("warCancel").addEventListener("click", () => {
    show("off");
    $("toWar").focus({ preventScroll: true });
  });
  $("rematch2").addEventListener("click", () => {
    start(names);
    $("warNames").focus({ preventScroll: true });
  });
  // La touche qui valide le formulaire peut être encore tenue.
  for (const id of ["rematch2", "warNames"])
    $(id).addEventListener("keydown", (e) => {
      if (e.repeat && e.key === "Enter") e.preventDefault();
    });
  $("warQuit").addEventListener("click", () => {
    leave();
    host.leave();
    $("toWar").focus({ preventScroll: true });
  });
  let thanks = 0;
  $("sendWar").addEventListener("click", async () => {
    const a = score(),
      text = t.warShare(names[0], percent(a), names[1], percent(1 - a));
    try {
      // Sur un téléphone, la feuille de partage ; ailleurs, le presse-papiers.
      if (navigator.share && matchMedia("(pointer: coarse)").matches)
        await navigator.share({ text, url: link() });
      else {
        await navigator.clipboard.writeText(link());
        $("sent").textContent = t.warCopied;
        $("sendWar").textContent = t.warSent;
        clearTimeout(thanks);
        thanks = window.setTimeout(
          () => ($("sendWar").textContent = t.warSend),
          2000,
        );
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
    theirs = next.score;
    start(next.names);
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
      if (state !== "live") return;
      if (time >= lasts(host.world())) ask(true);
      else if (time % 8 === 0) ask(false);
    },
    /** Le temps est écoulé : le monde attend son dernier décompte sans bouger. */
    due: () => state === "live" && host.world().time >= lasts(host.world()),
    /** L'écran a changé de taille : les camps aussi, la guerre repart de zéro. */
    again: () => start(names),
    over: () => state === "over",
    /** Les prénoms restent lisibles un instant, puis tout s'accélère. */
    pace(now: number) {
      if (state !== "live") return 1;
      const age = (now - at) / 1000;
      return age < 1.6 ? 0 : Math.min(1, 0.06 + ((age - 1.6) / 5) ** 2);
    },
    contrast,
  };
}

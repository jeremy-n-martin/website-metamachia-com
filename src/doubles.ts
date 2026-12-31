// Les doubles dans le monde : celui du visiteur, et celui reçu par un lien.
// main.ts ne connaît que l’objet rendu par createDoubles.
import { decode } from "./double.js";
import { css, wheel } from "./palette.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Un réseau à lâcher, et comment l’appeler : « votre double », « le double de Léa ». */
export type Fighter = { genome: Float32Array; who: string };
type Double = Fighter & { tile: HTMLButtonElement };

/**
 * Un double est semé en plusieurs endroits, pour rencontrer d’autres voisins que ceux
 * du premier. Dans huit mondes simulés, la moitié des doubles étaient éteints en 26
 * générations sur un seul disque, en 115 sur douze plus petits.
 */
export const PLACES = 12;

const percent = (v: number) =>
  v > 0 && v < 0.01 ? "< 1 %" : `${Math.round(v * 100)} %`;

/** Ce que devient un double lâché. `over` : l’observation est finie. */
export function story(
  who: string,
  s: { age: number; share: number; peak: number; wins: number; over: boolean },
): string {
  const since = `${s.age.toLocaleString("fr-FR")} génération${s.age > 1 ? "s" : ""}`,
    of = `de ${who}`.replace(/^de le /, "du ");
  if (!s.share)
    return s.peak >= 0.1
      ? `Éteint après ${since}. Il avait pris jusqu’à ${percent(s.peak)} du monde.`
      : `Éteint après ${since}. Il gagnait ${percent(s.wins)} de ses duels contre le présent.`;
  if (!s.over) return `du monde descend ${of}, ${since} après son arrivée`;
  return s.share < 0.1
    ? `du monde descend encore ${of}. Il survit, sans conquérir.`
    : `du monde descend ${of}. Il s’est fait un empire.`;
}

export function createDoubles(host: {
  /** La frise des époques : les doubles se rangent à sa gauche. */
  tiles: HTMLElement;
  /** Un double vient d’être choisi : le panneau montre ce message. */
  picked(message: string): void;
  /** Il n’y a plus de double choisi : retour aux époques. */
  dropped(): void;
  /** Lâche le réseau choisi, comme le bouton du panneau. */
  wake(): void;
  challenge(genome: Float32Array, label: string): void;
  look(): void;
}) {
  const all: { mine?: Double; guest?: Double } = {};
  let chosen: Double | null = null;

  const mark = () =>
    Object.values(all).forEach((d) =>
      d.tile.setAttribute("aria-pressed", String(d === chosen)),
    );

  function pick(d: Double, message: string) {
    chosen = d;
    mark();
    $("wake").textContent = "Le lâcher";
    $("toDuel").hidden = false;
    $("toDuel").textContent =
      d === all.guest ? "Le défier en duel" : "Retour au duel";
    host.picked(message);
  }

  /** Range un double dans la frise. Il a la couleur de son premier coup. */
  function keep(owner: "mine" | "guest", fighter: Fighter, label: string) {
    const old = all[owner],
      tile = document.createElement("button"),
      name = document.createElement("span"),
      picture = document.createElement("canvas"),
      c = picture.getContext("2d")!,
      d: Double = { ...fighter, tile };
    picture.width = picture.height = 22;
    c.fillStyle = css(wheel(Math.atan2(d.genome[49], d.genome[48])));
    c.fillRect(0, 0, 22, 22);
    name.textContent = label;
    tile.type = "button";
    tile.className = "someone";
    tile.append(picture, name);
    tile.setAttribute("aria-label", `Choisir ${d.who}`);
    tile.addEventListener("click", () =>
      pick(
        d,
        `Le bouton lâche ${d.who} en ${PLACES} endroits. Un clic dans le monde le lâche là où vous visez.`,
      ),
    );
    if (old) old.tile.replaceWith(tile);
    else host.tiles.prepend(tile);
    all[owner] = d;
    if (old && chosen === old) chosen = d;
    mark();
    return d;
  }

  $("toDuel").addEventListener("click", () => {
    if (chosen && chosen === all.guest)
      host.challenge(chosen.genome, `C’est ${chosen.who}.`);
    host.look();
  });

  /** Un lien partagé porte un double après son # : il accueille le visiteur. */
  function welcome(): boolean {
    const guest = decode(location.hash);
    if (!guest) return false;
    const { genome, name } = guest,
      from = /^[aeiouyàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`;
    pick(
      keep(
        "guest",
        { genome, who: name ? `le double ${from}` : "le double reçu" },
        name || "reçu",
      ),
      `${name ? `Voici le double ${from}` : "On vous envoie un double"} : un réseau qui a appris à jouer comme ${name || "quelqu’un"}. Lâchez-le dans ce monde, ou affrontez-le.`,
    );
    return true;
  }
  addEventListener("hashchange", () => welcome() && scrollTo({ top: 0 }));

  return {
    /** Le double que le prochain clic lâchera, s’il y en a un. */
    chosen: (): Fighter | null => chosen,
    /** Une époque vient d’être choisie à la place. */
    leave() {
      if (!chosen) return;
      chosen = null;
      mark();
      $("wake").textContent = "Réveiller un ancêtre";
      $("toDuel").hidden = true;
    },
    tiles: () => Object.values(all).map((d) => d.tile),
    welcome,
    /** Le double du visiteur a changé, ou n’existe plus. */
    learned(genome: Float32Array | null) {
      if (genome)
        return void keep("mine", { genome, who: "votre double" }, "vous");
      const old = all.mine;
      if (!old) return;
      old.tile.remove();
      delete all.mine;
      if (chosen === old) host.dropped();
    },
    /** Du duel au monde : remonte la page, puis lâche le double sous les yeux du visiteur. */
    release() {
      if (!all.mine) return;
      pick(all.mine, "Votre double arrive dans le monde.");
      $("wake").focus({ preventScroll: true });
      const far =
        scrollY > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollTo({ top: 0, behavior: far ? "smooth" : "auto" });
      setTimeout(host.wake, far ? 1000 : 0);
    },
  };
}

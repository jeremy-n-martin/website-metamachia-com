// Les doubles dans le monde : celui du visiteur, et celui reçu par un lien.
// main.ts ne connaît que l’objet rendu par createDoubles.
import { decode } from "./double.js";
import { css, wheel } from "./palette.js";
import { t } from "./text.js";

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Un réseau à lâcher, et comment l’appeler : « votre double », « le double de Léa ». */
export type Fighter = {
  genome: Float32Array;
  who: string;
  /** En combien d'endroits le bouton le lâche. */
  places: number;
  /** Numéro d'un attaquant entraîné contre ce monde. */
  attacker?: number;
};
type Double = Fighter & { tile: HTMLButtonElement };

/**
 * Un double est semé en plusieurs endroits, pour rencontrer d’autres voisins que ceux
 * du premier. Dans huit mondes simulés, la moitié des doubles étaient éteints en 26
 * générations sur un seul disque, en 115 sur douze plus petits.
 */
export const PLACES = 12;

export function createDoubles(host: {
  /** La frise des époques : les doubles se rangent à sa gauche. */
  tiles: HTMLElement;
  /** Un double vient d’être choisi : le panneau montre ce message. */
  picked(message: string): void;
  /** Il n’y a plus de double choisi : retour aux époques. */
  dropped(): void;
  /** Lâche le réseau choisi, comme le bouton du panneau. */
  wake(): void;
  /** La page remonte : un second clic ou une touche tenue ne doivent rien lâcher. */
  settle(): void;
  challenge(genome: Float32Array, label: string): void;
  look(): void;
}) {
  const all: { mine?: Double; guest?: Double; attacker?: Double } = {};
  let chosen: Double | null = null,
    leaving = 0;

  const mark = () =>
    Object.values(all).forEach((d) =>
      d.tile.setAttribute("aria-pressed", String(d === chosen)),
    );

  function pick(d: Double, message: string) {
    clearTimeout(leaving);
    chosen = d;
    mark();
    $("wake").textContent = t.release;
    $("toDuel").hidden = false;
    $("toDuel").textContent = d.attacker
      ? t.toSiege
      : d === all.guest
        ? t.challengeIt
        : t.toDuel;
    host.picked(message);
  }

  /** Toujours dans le même ordre. */
  const tiles = () =>
    [all.guest, all.mine, all.attacker].flatMap((d) => (d ? [d.tile] : []));

  /** Range un double dans la frise. Il a la couleur de son premier coup. */
  function keep(
    owner: "mine" | "guest" | "attacker",
    fighter: Fighter,
    label: string,
  ) {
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
    tile.setAttribute("aria-label", t.choose(d.who));
    tile.addEventListener("click", () => pick(d, t.how(d.who, d.places)));
    if (old) old.tile.replaceWith(tile);
    all[owner] = d;
    if (!old) {
      // Une frise qui suivait les nouvelles époques continue de les suivre.
      const row = host.tiles,
        end =
          row.scrollLeft > 0 &&
          row.scrollLeft + row.clientWidth >= row.scrollWidth - 12;
      row.prepend(...tiles());
      if (end) row.scrollLeft = row.scrollWidth;
    }
    if (old && chosen === old) chosen = d;
    mark();
    return d;
  }

  $("toDuel").addEventListener("click", () => {
    if (chosen?.attacker) return $("toAttack").click();
    if (chosen && chosen === all.guest)
      host.challenge(chosen.genome, t.itIs(chosen.who));
    host.look();
  });

  function drop(owner: "mine" | "attacker") {
    const old = all[owner];
    if (!old) return;
    old.tile.remove();
    delete all[owner];
    if (chosen !== old) return;
    // Un monde neuf n'a pas encore d'époque à choisir : il ne reste alors personne.
    leave();
    host.dropped();
  }

  /** Plus aucun double n'est choisi. */
  function leave() {
    clearTimeout(leaving);
    if (!chosen) return;
    chosen = null;
    mark();
    $("wake").textContent = t.wake;
    $("toDuel").hidden = true;
  }

  /** Un lien partagé porte un double après son # : il accueille le visiteur. */
  function welcome(): boolean {
    const guest = decode(location.hash);
    if (!guest) return false;
    const { genome, name } = guest;
    // Il suit le visiteur dans l'autre langue.
    $<HTMLAnchorElement>("lang").hash = location.hash;
    pick(
      keep(
        "guest",
        { genome, who: t.guest(name), places: PLACES },
        name || t.unnamed,
      ),
      t.welcome(name),
    );
    return true;
  }
  addEventListener("hashchange", () => welcome() && scrollTo({ top: 0 }));

  return {
    /** Le double que le prochain clic lâchera, s’il y en a un. */
    chosen: (): Fighter | null => chosen,
    /** Une époque vient d’être choisie à la place. */
    leave,
    tiles,
    welcome,
    /** Le double du visiteur a changé, ou n’existe plus. */
    learned(genome: Float32Array | null) {
      if (genome) keep("mine", { genome, who: t.mine, places: PLACES }, t.you);
      else drop("mine");
    },
    /** Un attaquant vient d'être entraîné, ou son monde a disparu. */
    armed(genome: Float32Array | null, id: number) {
      if (!genome) return drop("attacker");
      const d = keep(
        "attacker",
        { genome, who: t.attacker, places: 1, attacker: id },
        t.attackerTile,
      );
      pick(d, t.how(d.who, d.places));
    },
    /** Du duel au monde : remonte la page, puis lâche le double sous les yeux du visiteur. */
    release(owner: "mine" | "attacker" = "mine") {
      const d = all[owner];
      if (!d) return;
      pick(d, t.arriving(d.who));
      $("wake").focus({ preventScroll: true });
      const far =
        scrollY > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollTo({ top: 0, behavior: far ? "smooth" : "auto" });
      host.settle();
      leaving = window.setTimeout(host.wake, far ? 1000 : 0);
    },
  };
}

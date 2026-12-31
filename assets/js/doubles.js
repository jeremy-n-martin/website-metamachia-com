// Les doubles dans le monde : celui du visiteur, et celui reçu par un lien.
// main.ts ne connaît que l’objet rendu par createDoubles.
import { decode } from "./double.js?v=1f32347257a3";
import { css, wheel } from "./palette.js?v=1f32347257a3";
import { t } from "./text.js?v=1f32347257a3";
const $ = (id) => document.getElementById(id);
/**
 * Un double est semé en plusieurs endroits, pour rencontrer d’autres voisins que ceux
 * du premier. Dans huit mondes simulés, la moitié des doubles étaient éteints en 26
 * générations sur un seul disque, en 115 sur douze plus petits.
 */
export const PLACES = 12;
export function createDoubles(host) {
    const all = {};
    let chosen = null, leaving = 0;
    const mark = () => Object.values(all).forEach((d) => d.tile.setAttribute("aria-pressed", String(d === chosen)));
    function pick(d, message) {
        chosen = d;
        mark();
        $("wake").textContent = t.release;
        $("toDuel").hidden = false;
        $("toDuel").textContent = d === all.guest ? t.challengeIt : t.toDuel;
        host.picked(message);
    }
    /** Range un double dans la frise. Il a la couleur de son premier coup. */
    function keep(owner, fighter, label) {
        const old = all[owner], tile = document.createElement("button"), name = document.createElement("span"), picture = document.createElement("canvas"), c = picture.getContext("2d"), d = { ...fighter, tile };
        picture.width = picture.height = 22;
        c.fillStyle = css(wheel(Math.atan2(d.genome[49], d.genome[48])));
        c.fillRect(0, 0, 22, 22);
        name.textContent = label;
        tile.type = "button";
        tile.className = "someone";
        tile.append(picture, name);
        tile.setAttribute("aria-label", t.choose(d.who));
        tile.addEventListener("click", () => pick(d, t.how(d.who, PLACES)));
        if (old)
            old.tile.replaceWith(tile);
        else if (owner === "mine" && all.guest)
            all.guest.tile.after(tile);
        else
            host.tiles.prepend(tile);
        all[owner] = d;
        if (old && chosen === old)
            chosen = d;
        mark();
        return d;
    }
    $("toDuel").addEventListener("click", () => {
        if (chosen && chosen === all.guest)
            host.challenge(chosen.genome, t.itIs(chosen.who));
        host.look();
    });
    /** Un lien partagé porte un double après son # : il accueille le visiteur. */
    function welcome() {
        const guest = decode(location.hash);
        if (!guest)
            return false;
        const { genome, name } = guest;
        // Il suit le visiteur dans l'autre langue.
        $("lang").hash = location.hash;
        pick(keep("guest", { genome, who: t.guest(name) }, name || t.unnamed), t.welcome(name));
        return true;
    }
    addEventListener("hashchange", () => welcome() && scrollTo({ top: 0 }));
    return {
        /** Le double que le prochain clic lâchera, s’il y en a un. */
        chosen: () => chosen,
        /** Une époque vient d’être choisie à la place. */
        leave() {
            if (!chosen)
                return;
            chosen = null;
            mark();
            $("wake").textContent = t.wake;
            $("toDuel").hidden = true;
        },
        tiles: () => [all.guest, all.mine].flatMap((d) => (d ? [d.tile] : [])),
        welcome,
        /** Le double du visiteur a changé, ou n’existe plus. */
        learned(genome) {
            if (genome)
                return void keep("mine", { genome, who: t.mine }, t.you);
            const old = all.mine;
            if (!old)
                return;
            old.tile.remove();
            delete all.mine;
            if (chosen === old)
                host.dropped();
        },
        /** Du duel au monde : remonte la page, puis lâche le double sous les yeux du visiteur. */
        release() {
            if (!all.mine)
                return;
            pick(all.mine, t.arriving);
            $("wake").focus({ preventScroll: true });
            const far = scrollY > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
            scrollTo({ top: 0, behavior: far ? "smooth" : "auto" });
            // Un double clic ne le lâche qu'une fois.
            clearTimeout(leaving);
            leaving = window.setTimeout(host.wake, far ? 1000 : 0);
        },
    };
}

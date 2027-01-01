// Le siège : le navigateur entraîne un attaquant contre ce monde, puis le visiteur l'y lâche.
// main.ts ne connaît que l'objet rendu par createSiege.
import { train } from "./attack.js?v=6d8f7c0de9d6";
import { drawClimb, drawWeights } from "./charts.js?v=6d8f7c0de9d6";
import { STRIDE, duel, makeRng } from "./duel.js?v=6d8f7c0de9d6";
import { num, percent, t } from "./text.js?v=6d8f7c0de9d6";
const $ = (id) => document.getElementById(id);
/** Tours d'entraînement. Au-delà, l'attaquant ne gagne presque plus rien. */
const TURNS = 150;
/** Variantes essayées par tour, voir attack.ts. */
const TRIES = 24;
/** Un quart de rivales venues de loin, comme dans l'étude. */
export const OPEN = 0.25;
export function createSiege(host) {
    let work = null, 
    /** Un entraînement est demandé, mais ses cibles ne sont pas encore tirées. */
    wanted = false, judges = new Float32Array(0), tries = 0, climb = [], open = false;
    /** Plus grande part du monde prise par chaque attaquant, même lâché plusieurs fois. */
    const peaks = new Map();
    /** Numéro du dernier attaquant entraîné. */
    let latest = 0;
    const busy = () => wanted || !!work;
    /** Le bouton garde le focus : il reste là, mais ne répond plus. */
    const lock = (on) => $("train").setAttribute("aria-disabled", String(on));
    /** Part de victoires contre des habitants qui n'ont pas servi à l'entraîner. */
    function wins(g) {
        const n = judges.length / STRIDE;
        let won = 0;
        for (let j = 0; j < n; j++)
            if (duel(g, 0, judges, j * STRIDE, host.rounds) > 0)
                won++;
        return won / n;
    }
    function start() {
        if (busy())
            return;
        wanted = true;
        tries = 0;
        climb = [];
        host.hold();
        host.armed(null, 0);
        $("assault").hidden = true;
        lock(true);
        $("siegeNews").textContent = t.trainingStarts;
    }
    /** Deux tirages d'habitants à la suite. */
    function crowd() {
        const a = host.sample(), b = host.sample(), all = new Float32Array(a.length + b.length);
        all.set(a);
        all.set(b, a.length);
        return all;
    }
    /** Quelques essais par image : la page reste vive pendant l'entraînement. */
    function advance() {
        if (wanted) {
            wanted = false;
            judges = crowd();
            work = train(crowd(), host.rounds, TURNS, makeRng((Math.random() * 2 ** 32) >>> 0));
        }
        if (!work)
            return;
        const until = performance.now() + 8;
        for (let k = 0; k < 2 * TRIES && performance.now() < until; k++) {
            const { value, done } = work.next();
            if (!done)
                tries++;
            if (!done && tries % TRIES)
                continue;
            if (!done)
                climb.push(wins(value.genome));
            show(value);
            if (!done)
                continue;
            work = null;
            $("assault").hidden = false;
            lock(false);
            $("train").textContent = t.trainAgain;
            $("siegeNews").textContent = $("siegeText").textContent;
            host.armed(value.genome, ++latest);
            return;
        }
    }
    function show({ genome }) {
        const last = climb.at(-1) ?? 0;
        drawClimb($("climb"), climb, TURNS);
        drawWeights($("siegeBrain"), genome);
        $("siegeText").textContent =
            climb.length < TURNS
                ? t.training(num(climb.length), num(TURNS), percent(last))
                : t.trained(percent(last), num(TURNS * TRIES));
    }
    /** Avant tout entraînement : une courbe vide et un réseau sans poids. */
    function blank() {
        climb = [];
        drawClimb($("climb"), climb, TURNS);
        drawWeights($("siegeBrain"), new Float32Array(STRIDE));
        $("siegeText").textContent = t.untrained;
    }
    function tally() {
        const all = [...peaks.values()], rows = ["closed", "open", "mixed"].flatMap((k) => {
            const mine = all.filter((p) => p.kind === k);
            if (!mine.length)
                return [];
            const row = document.createElement("li"), name = document.createElement("span"), bars = document.createElement("div");
            name.textContent = t.worlds[k];
            bars.append(...mine.slice(-6).map(({ peak: v }) => {
                const line = document.createElement("p"), bar = document.createElement("i");
                bar.className = k;
                bar.style.width = `${Math.max(0.5, v * 80)}%`;
                line.append(bar, percent(v));
                return line;
            }));
            row.append(name, bars);
            return row;
        });
        $("sieges").replaceChildren(...rows);
        $("siegesTitle").hidden = !rows.length;
        // La parade n'a de sens qu'après une première attaque.
        if (rows.length)
            $("parade").hidden = false;
    }
    function opened(on) {
        open = on;
        $("reopen").textContent = on ? t.close : t.open;
    }
    $("train").addEventListener("click", start);
    $("assault").addEventListener("click", () => host.release());
    $("reopen").addEventListener("click", () => host.restart(!open));
    return {
        advance,
        opened,
        /** Un attaquant tient `peak` du monde : on garde son meilleur moment. */
        record(id, kind, peak) {
            if (peak <= (peaks.get(id)?.peak ?? -1))
                return;
            peaks.set(id, { kind, peak });
            tally();
        },
        /** Les autres lois ont changé : les sièges passés ne se comparent plus. */
        forget() {
            peaks.clear();
            tally();
        },
        /** Un entraînement est en cours : le monde doit rester arrêté. */
        busy,
        /** Ce monde n'existe plus : son attaquant non plus. */
        reset() {
            work = null;
            wanted = false;
            host.armed(null, 0);
            blank();
            $("assault").hidden = true;
            lock(false);
            $("train").textContent = t.train;
        },
    };
}

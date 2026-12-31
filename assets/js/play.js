// Le duel jouable : le visiteur prend la place d’un réseau, et un second réseau
// apprend à jouer comme lui. Voir double.ts pour l’apprentissage.
import { open, points, think } from "./duel.js?v=8f2118e70c77";
import { BET, READY, encode, expect, learn, pack, right, tally, unpack, } from "./double.js?v=8f2118e70c77";
import { drawWeights } from "./charts.js?v=8f2118e70c77";
import { css, wheel } from "./palette.js?v=8f2118e70c77";
const $ = (id) => document.getElementById(id);
const TURN = 2 * Math.PI;
const INK = "#150f1f", PAPER = "#eceaf2";
/** Manches jouées avant que le double commence à parier : le temps d’apprendre le duel. */
const QUIET = 4;
/** Paris affichés dans la frise. */
const STRIP = 32;
const MEMORY = "metamachia.double.v1";
const remember = (games) => {
    try {
        if (games.length)
            localStorage.setItem(MEMORY, pack(games));
        else
            localStorage.removeItem(MEMORY);
    }
    catch {
        // Stockage refusé ou plein : le double vivra le temps de la visite.
    }
};
const recall = () => {
    try {
        return unpack(localStorage.getItem(MEMORY));
    }
    catch {
        return [];
    }
};
export function createPlay(rounds, opponent, world) {
    const ring = $("ring"), c = ring.getContext("2d"), text = $("duelText"), list = $("rounds");
    let genome = null, me = new Float64Array(4), it = new Float64Array(4), played = [], aim = null, games = recall(), now = { you: [], it: [], bet: [] }, double = learn(games), 
    /** Part affichée du dernier pari, de 0 à 1 : il s’ouvre après le coup. */
    opened = 1;
    const over = () => played.length >= rounds;
    const seen = () => games.reduce((n, g) => n + g.you.length, 0);
    // ------------------------------------------------------------ Le cercle
    function draw() {
        const s = ring.width, m = s / 2, 
        // Taille d’un pixel de l’écran, pour que le texte reste lisible sur téléphone.
        px = s / (ring.clientWidth || 540), band = 25 * px, outer = m - band - 4 * px, inner = outer - 38 * px, last = played.length > 0, bet = last ? now.bet[played.length - 1] : null;
        c.clearRect(0, 0, s, s);
        for (let k = 0; k < 180; k++) {
            const a = (k / 180) * TURN;
            c.fillStyle = css(wheel(a + TURN / 360));
            c.beginPath();
            c.arc(m, m, outer, a, a + TURN / 180 + 0.01);
            c.arc(m, m, inner, a + TURN / 180 + 0.01, a, true);
            c.fill();
        }
        const mine = Math.atan2(me[1], me[0]), angle = aim ?? (last ? mine : null);
        if (angle !== null) {
            // Le demi-tour battu par ce coup : plus c’est plein, plus il rapporte.
            const shade = c.createConicGradient(angle, m, m);
            for (let k = 0; k <= 12; k++)
                shade.addColorStop(k / 24, `rgb(21 15 31 / ${0.22 * Math.sin((k / 12) * Math.PI)})`);
            c.fillStyle = shade;
            c.beginPath();
            c.moveTo(m, m);
            c.arc(m, m, inner - 6 * px, angle, angle + Math.PI);
            c.fill();
        }
        if (bet !== null)
            awaited(bet);
        if (last)
            hand(Math.atan2(it[1], it[0]), 3, "lui");
        if (last)
            hand(mine, 8, "vous");
        if (aim !== null)
            hand(aim, 0, "");
        c.fillStyle = INK;
        c.beginPath();
        c.arc(m, m, 7 * px, 0, TURN);
        c.fill();
        /** Le quart de cercle où le double attendait le visiteur. */
        function awaited(at) {
            const half = (BET / 2) * opened, r = outer + band / 2;
            c.strokeStyle = INK;
            c.lineWidth = band;
            c.beginPath();
            c.arc(m, m, r, at - half, at + half);
            c.stroke();
            if (opened < 1)
                return;
            const words = "il vous attendait ici", low = Math.sin(at) > 0, side = low ? -1 : 1;
            c.font = `650 ${15 * px}px Archivo, sans-serif`;
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillStyle = PAPER;
            // Lettre par lettre, le long de l’arc, sans jamais écrire à l’envers.
            const widths = [...words].map((w) => c.measureText(w).width);
            let along = -widths.reduce((a, b) => a + b, 0) / 2;
            [...words].forEach((w, i) => {
                const a = at + (side * (along + widths[i] / 2)) / r;
                along += widths[i];
                c.save();
                c.translate(m + Math.cos(a) * r, m + Math.sin(a) * r);
                c.rotate(a + (side * TURN) / 4);
                c.fillText(w, 0, px);
                c.restore();
            });
        }
        /** Une aiguille. Sans épaisseur, c’est la visée : un trait creux. */
        function hand(a, width, name) {
            const x = Math.cos(a), y = Math.sin(a), end = inner - 7 * px;
            c.lineCap = "butt";
            c.strokeStyle = INK;
            c.beginPath();
            c.moveTo(m, m);
            c.lineTo(m + x * end, m + y * end);
            c.lineWidth = (width || 8) * px;
            c.stroke();
            if (!width) {
                c.strokeStyle = PAPER;
                c.lineWidth = 4.5 * px;
                c.stroke();
            }
            c.lineWidth = 4 * px;
            c.strokeStyle = "#fff";
            c.beginPath();
            c.arc(m + x * (inner + 19 * px), m + y * (inner + 19 * px), 13 * px, 0, TURN);
            c.stroke();
            if (!name)
                return;
            c.font = `700 ${16 * px}px Archivo, sans-serif`;
            c.textAlign = "center";
            c.textBaseline = "middle";
            const tx = m + x * (inner - 52 * px) - y * 21 * px, ty = m + y * (inner - 52 * px) + x * 21 * px;
            c.lineWidth = 5 * px;
            c.lineJoin = "round";
            c.strokeStyle = PAPER;
            c.strokeText(name, tx, ty);
            c.fillStyle = INK;
            c.fillText(name, tx, ty);
        }
    }
    /** Le pari s’ouvre depuis son centre, en un cinquième de seconde. */
    function reveal() {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
        const start = performance.now();
        opened = 0;
        const grow = (t) => {
            const k = Math.min(1, Math.max(0, (t - start) / 200));
            opened = 1 - (1 - k) ** 3;
            draw();
            if (k < 1)
                requestAnimationFrame(grow);
        };
        requestAnimationFrame(grow);
    }
    // -------------------------------------------------------------- Le texte
    function show() {
        list.replaceChildren(...Array.from({ length: rounds }, (_, k) => {
            const li = document.createElement("li"), v = played[k];
            if (v !== undefined) {
                const bar = document.createElement("i");
                bar.className = v > 0 ? "win" : "lose";
                bar.style.height = `${Math.max(3, Math.abs(v) * 50)}%`;
                li.append(bar);
                li.ariaLabel = `Manche ${k + 1} : ${v.toFixed(2)}`;
            }
            return li;
        }));
        const sum = played.reduce((a, b) => a + b, 0);
        const fmt = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") +
            Math.abs(v).toFixed(1).replace(".", ",");
        const n = played.length, bet = n ? now.bet[n - 1] : null;
        if (over())
            text.textContent =
                sum > 0
                    ? `Vous gagnez le duel, ${fmt(sum)}. Dans le monde, vous prendriez l’avantage sur sa case.`
                    : `Il gagne le duel, ${fmt(-sum)}. Il n’a que 52 nombres pour le faire.`;
        else if (n) {
            const v = played[n - 1];
            text.textContent =
                `Manche ${n} : ${v > 0.05 ? "vous marquez" : v < -0.05 ? "il marque" : "égalité"} (${fmt(v)}). Total ${fmt(sum)}. ` +
                    (bet !== null
                        ? right(bet, now.you[n - 1])
                            ? "Votre double l’avait prévu."
                            : "Votre double vous attendait ailleurs."
                        : seen() === QUIET
                            ? "Un second réseau vous observait. Il parie maintenant sur votre prochain coup."
                            : "");
        }
        else
            text.textContent = "Choisissez votre premier coup sur le cercle.";
        showDouble();
        draw();
    }
    function showDouble() {
        const total = seen(), t = tally(games);
        $("double").hidden = total < QUIET;
        $("bets").hidden = !t.bets;
        if (total < QUIET)
            return;
        drawWeights($("doubleBrain"), double);
        const left = READY - total;
        $("doubleActs").hidden = left > 0;
        $("doubleText").textContent =
            left > 0
                ? `Votre double : 52 nombres, réglés sur vos coups. Encore ${left} manche${left > 1 ? "s" : ""} et vous pourrez le lâcher dans le monde.`
                : "Votre double est prêt. Lâché dans le monde, il jouera comme vous : il prendra du terrain, ou s’éteindra.";
        if (!t.bets)
            return;
        $("betsText").textContent =
            `Votre double a vu juste ${t.hits} fois sur ${t.bets}. Au hasard, ce serait ${Math.round(t.bets / 4)}.` +
                (over() && t.bets >= 8 ? ` ${judge(t)}` : "");
        const done = games.flatMap((g) => g.you.flatMap((a, k) => (g.bet[k] === null ? [] : [[a, g.bet[k]]])));
        $("strip").replaceChildren(...done.slice(-STRIP).map(([move, b]) => {
            const i = document.createElement("i");
            if (right(b, move))
                i.style.background = css(wheel(move));
            return i;
        }));
    }
    const judge = (t) => t.verdict === "escapes"
        ? "Vous lui échappez."
        : t.verdict === "unsure"
            ? "Rien ne prouve encore qu’il vous lise."
            : t.simple >= t.hits
                ? "Il vous lit : vous revenez souvent dans la même direction."
                : `Il vous lit. Miser toujours sur votre direction favorite n’aurait donné que ${t.simple}.`;
    // --------------------------------------------------------------- Le duel
    function restart() {
        played = [];
        now = { you: [], it: [], bet: [] };
        aim = null;
        show();
    }
    function challenge(next, label) {
        genome = next.slice();
        drawWeights($("brain"), genome);
        $("brainText").textContent =
            `Votre adversaire en entier : 52 nombres. ${label}`;
        restart();
    }
    function other() {
        const next = opponent();
        if (next)
            challenge(next.genome, next.label);
    }
    function play(angle) {
        if (!genome)
            other();
        if (!genome || over())
            return;
        // Le pari est fait avant le coup, avec ce que le double a appris jusqu’ici.
        const bet = seen() >= QUIET ? expect(double, now) : null;
        const mine = new Float64Array([
            Math.cos(angle),
            Math.sin(angle),
            0,
            0,
        ]), reply = new Float64Array(4);
        if (played.length)
            think(genome, 0, me[0], me[1], it, reply);
        else
            open(genome, 0, reply);
        me = mine;
        it = reply;
        aim = null;
        played.push(points(me, it));
        if (!now.you.length)
            games.push(now);
        now.you.push(Math.atan2(me[1], me[0]));
        now.it.push(Math.atan2(it[1], it[0]));
        now.bet.push(bet);
        double = learn(games);
        remember(games);
        show();
        if (bet !== null)
            reveal();
        if (seen() >= READY)
            world.learned(double);
    }
    /** Amène le cercle sous les yeux du visiteur. */
    function look() {
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        ring.scrollIntoView({
            block: "center",
            behavior: calm ? "auto" : "smooth",
        });
        ring.focus({ preventScroll: true });
    }
    const at = (e) => {
        const r = ring.getBoundingClientRect();
        return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    };
    ring.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || over())
            return;
        // Juste après un coup, un frisson de la souris ne cache pas le résultat.
        const a = at(e);
        if (aim === null && played.length && right(a, now.you.at(-1))) {
            const d = Math.abs(a - now.you.at(-1)) % TURN;
            if (Math.min(d, TURN - d) < 0.12)
                return;
        }
        aim = a;
        draw();
    });
    ring.addEventListener("pointerleave", () => {
        aim = null;
        draw();
    });
    ring.addEventListener("click", (e) => play(at(e)));
    ring.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (step && !over()) {
            aim = (aim ?? Math.atan2(me[1], me[0])) + (step * TURN) / 24;
            draw();
            // Le cercle est lu comme un cadran : 24 pas, donc des demi-heures.
            const half = (((Math.round((aim / TURN) * 24) + 6) % 24) + 24) % 24;
            $("aimText").textContent =
                `${Math.floor(half / 2) || 12} h${half % 2 ? " 30" : ""}`;
        }
        else if (e.key === "Enter" || e.key === " ")
            play(aim ?? 0);
        else
            return;
        e.preventDefault();
    });
    $("rematch").addEventListener("click", restart);
    $("other").addEventListener("click", other);
    $("release").addEventListener("click", () => world.release());
    $("mirror").addEventListener("click", () => {
        challenge(double, "C’est votre double.");
        look();
    });
    $("send").addEventListener("submit", async (e) => {
        e.preventDefault();
        const link = location.origin +
            location.pathname +
            "#" +
            encode(double, $("signature").value);
        try {
            await navigator.clipboard.writeText(link);
            $("copied").textContent =
                "Lien copié. Il contient les 52 nombres : rien n’est envoyé à un serveur.";
        }
        catch {
            prompt("Copiez ce lien :", link);
        }
    });
    $("forget").addEventListener("click", () => {
        if (!confirm("Effacer tout ce que votre double a appris de vos duels ?"))
            return;
        games = [];
        double = learn(games);
        remember(games);
        world.learned(null);
        restart();
    });
    show();
    if (seen() >= READY)
        world.learned(double);
    return { ready: () => !genome && other(), redraw: draw, challenge, look };
}

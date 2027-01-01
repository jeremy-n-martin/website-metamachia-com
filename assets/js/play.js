// Le duel jouable : le visiteur prend la place d’un réseau, et un second réseau
// apprend à jouer comme lui. Voir double.ts pour l’apprentissage.
import { open, points, think } from "./duel.js?v=6d8f7c0de9d6";
import { BET, READY, encode, expect, learn, pack, right, tally, unpack, } from "./double.js?v=6d8f7c0de9d6";
import { drawWeights } from "./charts.js?v=6d8f7c0de9d6";
import { PLACES } from "./doubles.js?v=6d8f7c0de9d6";
import { css, wheel } from "./palette.js?v=6d8f7c0de9d6";
import { t } from "./text.js?v=6d8f7c0de9d6";
const $ = (id) => document.getElementById(id);
const TURN = 2 * Math.PI;
const INK = "#150f1f", PAPER = "#eceaf2";
/** Manches jouées avant que le double commence à parier : le temps d’apprendre le duel. */
const QUIET = 4;
/** Paris affichés dans la frise. */
const STRIP = 24;
/** Le coup montré en exemple : vers le haut, il bat la moitié droite. */
const EXAMPLE = -TURN / 4;
const MEMORY = "metamachia.double.v1";
/** Les points, toujours du côté du visiteur : + il mène, − il est mené. */
function fmt(v) {
    const text = Math.abs(v).toFixed(1);
    if (text === "0.0")
        return "0";
    return (v > 0 ? "+" : "−") + text.replace(".", t.decimal);
}
/** Un écart de points, sans signe : le texte dit qui mène. */
const amount = (v) => t.points(Math.abs(v).toFixed(1).replace(".", t.decimal));
/** Une direction, dite comme sur un cadran, à la demi-heure près : « 4 h 30, vert ». */
function name(angle) {
    const turn = (((angle / TURN) % 1) + 1) % 1, half = (Math.round(turn * 24) + 6) % 24;
    return t.clock(Math.floor(half / 2) || 12, half % 2 === 1, t.colors[Math.round(turn * 6) % 6]);
}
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
    /** Qui joue en face, en une phrase. */
    let facing = "";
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
        const mine = Math.atan2(me[1], me[0]), theirs = Math.atan2(it[1], it[0]), 
        // Avant le premier coup, un exemple montre ce qu’un coup bat.
        example = !last && aim === null, angle = aim ?? (last ? mine : EXAMPLE);
        {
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
            hand(theirs, 3, t.himHere);
        if (last)
            hand(mine, 8, t.youHere);
        if (aim !== null)
            hand(aim, 0, "");
        if (example) {
            hand(EXAMPLE, 0, "");
            c.font = `650 ${15 * px}px Archivo, sans-serif`;
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillStyle = INK;
            const a = EXAMPLE + TURN / 4, x = m + Math.cos(a) * inner * 0.52, y = m + Math.sin(a) * inner * 0.52;
            t.example.forEach((line, i) => c.fillText(line, x, y + (i - 1) * 20 * px));
        }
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
            const words = t.expected, low = Math.sin(at) > 0, side = low ? -1 : 1;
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
        function hand(a, width, label) {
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
            if (!label)
                return;
            c.font = `700 ${16 * px}px Archivo, sans-serif`;
            c.textAlign = "center";
            c.textBaseline = "middle";
            // Quand les deux aiguilles sont proches, chaque nom reste de son côté.
            const side = Math.sin(mine - theirs) < 0 === (label === t.youHere) ? -1 : 1, tx = m + x * (inner - 52 * px) - side * y * 21 * px, ty = m + y * (inner - 52 * px) + side * x * 21 * px;
            c.lineWidth = 5 * px;
            c.lineJoin = "round";
            c.strokeStyle = PAPER;
            c.strokeText(label, tx, ty);
            c.fillStyle = INK;
            c.fillText(label, tx, ty);
        }
    }
    /** Le pari s’ouvre depuis son centre, en un cinquième de seconde. */
    function reveal() {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches)
            return;
        const start = performance.now();
        opened = 0;
        const grow = (at) => {
            const k = Math.min(1, Math.max(0, (at - start) / 200));
            opened = 1 - (1 - k) ** 3;
            draw();
            if (k < 1)
                requestAnimationFrame(grow);
        };
        requestAnimationFrame(grow);
    }
    // -------------------------------------------------------------- Le texte
    function show() {
        // Ses 52 nombres se découvrent après coup : on vient de jouer contre eux.
        $("foe").hidden = !over();
        list.replaceChildren(...Array.from({ length: rounds }, (_, k) => {
            const li = document.createElement("li"), v = played[k];
            if (v !== undefined) {
                const bar = document.createElement("i");
                bar.className = v > 0 ? "win" : "lose";
                bar.style.height = `${Math.max(3, Math.abs(v) * 50)}%`;
                li.append(bar);
                li.ariaLabel = t.roundBar(k + 1, fmt(v));
            }
            return li;
        }));
        const sum = played.reduce((a, b) => a + b, 0);
        const n = played.length, bet = n ? now.bet[n - 1] : null;
        if (over()) {
            const end = Math.abs(sum) < 0.05 ? t.even : sum > 0 ? t.won : t.lost;
            text.textContent = end(amount(sum));
        }
        else if (n) {
            const v = played[n - 1], who = v > 0.05 ? 1 : v < -0.05 ? -1 : 0;
            const lead = sum > 0.05 ? 1 : sum < -0.05 ? -1 : 0, round = t.round(n, rounds, who, amount(v), lead, amount(sum));
            text.textContent =
                seen() === QUIET
                    ? t.enters(round)
                    : round +
                        (bet === null
                            ? ""
                            : right(bet, now.you[n - 1])
                                ? t.foreseen
                                : t.missed);
        }
        else
            text.textContent = t.first4(facing).trim();
        showDouble();
        draw();
    }
    function showDouble() {
        const total = seen(), score = tally(games);
        $("double").hidden = $("bets").hidden = total < QUIET;
        $("strip").replaceChildren();
        $("betsText").textContent = "";
        if (total < QUIET)
            return;
        drawWeights($("doubleBrain"), double);
        const left = READY - total;
        $("doubleActs").hidden = left > 0;
        $("doubleText").textContent =
            left > 0 ? t.learning(left) : t.readyDouble(PLACES);
        if (!score.bets) {
            $("betsText").textContent = t.betting;
            return;
        }
        $("betsText").textContent =
            t.bets(score.hits, score.bets) +
                (over() && score.bets >= 8 ? ` ${judge(score)}` : "");
        const done = games.flatMap((g) => g.you.flatMap((a, k) => (g.bet[k] === null ? [] : [[a, g.bet[k]]])));
        $("strip").replaceChildren(...done.slice(-STRIP).map(([move, b]) => {
            const i = document.createElement("i");
            if (right(b, move)) {
                i.className = "hit";
                i.style.background = css(wheel(move));
            }
            return i;
        }));
    }
    const judge = (s) => s.verdict === "escapes"
        ? t.escapes
        : s.verdict === "unsure"
            ? t.unsure
            : s.simple >= s.hits
                ? t.readsHabit
                : t.reads(s.simple);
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
        facing = label;
        $("brainText").textContent = t.foe(label);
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
    /** La direction visée, ou null trop près du centre pour en désigner une. */
    const at = (e) => {
        const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        return Math.hypot(x, y) < r.width * 0.07 ? null : Math.atan2(y, x);
    };
    // On vise en glissant et on joue en relâchant. À la souris, survoler suffit pour viser.
    let pressed = false, settled = null;
    ring.addEventListener("pointerdown", (e) => {
        if (e.button || over())
            return;
        pressed = true;
        ring.setPointerCapture(e.pointerId);
        aim = at(e);
        draw();
    });
    ring.addEventListener("pointermove", (e) => {
        if (over() || (!pressed && e.pointerType !== "mouse"))
            return;
        // Juste après un coup, un frisson de la souris ne cache pas le résultat.
        if (!pressed && settled) {
            if (Math.hypot(e.x - settled.x, e.y - settled.y) < 24)
                return;
            settled = null;
        }
        aim = at(e);
        draw();
    });
    ring.addEventListener("pointerup", (e) => {
        if (!pressed)
            return;
        pressed = false;
        settled = e;
        const a = at(e);
        aim = null;
        if (a === null)
            draw();
        else
            play(a);
    });
    for (const type of ["pointerleave", "pointercancel"])
        ring.addEventListener(type, () => {
            if (pressed && type === "pointerleave")
                return;
            pressed = false;
            aim = null;
            draw();
        });
    /** Au clavier, on part de ce que montre le cercle : la visée, le dernier coup, l'exemple. */
    const from = () => aim ?? (played.length ? Math.atan2(me[1], me[0]) : EXAMPLE);
    ring.addEventListener("keydown", (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (step && !over()) {
            aim = from() + (step * TURN) / 24;
            draw();
            $("aimText").textContent = name(aim);
        }
        else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            // Une touche gardée enfoncée ne joue pas tout le duel.
            if (over() || e.repeat)
                return;
            play(from());
            const k = now.you.length - 1;
            $("aimText").textContent = t.both(name(now.you[k]), name(now.it[k]));
        }
        else
            return;
        e.preventDefault();
    });
    $("rematch").addEventListener("click", restart);
    $("other").addEventListener("click", other);
    $("release").addEventListener("click", () => world.release());
    $("mirror").addEventListener("click", () => {
        challenge(double, t.itIs(t.mine));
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
            $("copied").textContent = t.copied;
        }
        catch {
            prompt(t.copyThis, link);
        }
    });
    $("forget").addEventListener("click", () => {
        if (!confirm(t.forget))
            return;
        games = [];
        double = learn(games);
        remember(games);
        world.learned(null);
        restart();
        ring.focus({ preventScroll: true });
    });
    show();
    if (seen() >= READY)
        world.learned(double);
    return { ready: () => !genome && other(), redraw: draw, challenge, look };
}

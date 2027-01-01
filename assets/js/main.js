// La figure 1 : une population vivante, suivie avec le protocole de l'étude, et son
// tournoi dans la figure 3. Le reste de la page est du texte et des figures fixes.
import { STRIDE } from "./duel.js?v=f4e078000c08";
import { $, INK, LINE, PAST, SOFT, draw, sheet } from "./draw.js?v=f4e078000c08";
import { figures, tournament } from "./figures.js?v=f4e078000c08";
import { explain, founders, match } from "./fossils.js?v=f4e078000c08";
import { cellColor, css, familyColor, wheel } from "./palette.js?v=f4e078000c08";
import { data } from "./study-data.js?v=f4e078000c08";
import { num, points, power, t } from "./text.js?v=f4e078000c08";
import { DEFAULTS, createCpuWorld } from "./world.js?v=f4e078000c08";
import { createGpuWorld } from "./world-gpu.js?v=f4e078000c08";
/** Le protocole de l'étude : mêmes cellules, mêmes époques, même durée. */
const SIDE = 256, SPAN = data.span, EPOCHS = data.paths.first[0].length, END = SPAN * (EPOCHS - 1), FIGHTERS = 64, HALF = (FIGHTERS / 2) * STRIDE, 
/** Écart entre deux mesures, en générations. */
EVERY = 60;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const params = { ...DEFAULTS };
let canvas = $("world"), world, 
/** Change à chaque population : une mesure en retard ne se trompe pas de monde. */
run = {}, 
/** Combattants mis de côté à chaque époque. */
eras = [], 
/** Deux tournois séparés, joués par des combattants différents. */
results = [[], []], 
/** Dernières parts de cellules conquises : l'étude en fait la moyenne sur une époque. */
recent = [], running = true, fast = false, lineages = false, owed = 0, before = 0;
// ---------------------------------------------------------------- La population
const seed = () => (Math.random() * 2 ** 32) >>> 0;
function build() {
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    canvas.width = canvas.height = SIDE;
    let made = null;
    try {
        if (!new URLSearchParams(location.search).has("cpu"))
            made = createGpuWorld(canvas, SIDE, SIDE, new Uint8Array(SIDE ** 2), seed());
    }
    catch (error) {
        console.warn("Carte graphique indisponible, calcul sur le processeur.", error);
    }
    // Un téléphone peut retirer la carte graphique à une page en veille.
    canvas.addEventListener("webglcontextlost", (e) => {
        if (e.target === canvas)
            setTimeout(build, 500);
    });
    world = made ?? slowWorld();
    begin();
}
/** Secours sans WebGL 2 : une population seize fois plus petite. */
function slowWorld() {
    const side = SIDE / 4, fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    canvas.width = canvas.height = side;
    const c = canvas.getContext("2d", { alpha: false }), image = c.createImageData(side, side);
    $("small").textContent = t.small;
    $("small").hidden = false;
    return createCpuWorld(side, side, new Uint8Array(side ** 2), seed(), (s, ids) => {
        for (let i = 0; i < side ** 2; i++) {
            const o = ids ? familyColor(ids[i]) : cellColor(s[i * 4], s[i * 4 + 1]);
            image.data.set([o[0] * 255, o[1] * 255, o[2] * 255, 255], i * 4);
        }
        c.putImageData(image, 0, 0);
    });
}
/** Une population neuve : tout repart de la génération 0. */
function begin() {
    run = {};
    eras = [];
    results = [[], []];
    recent = [];
    owed = 0;
    for (const s of Object.values(series))
        s.clear();
    series.founders.add(0, world.w * world.h);
    keep();
    setRunning(true);
    shares();
    // Animations réduites : une population déjà formée, à l'arrêt.
    if (still && world.kind === "gpu") {
        while (world.time < SPAN)
            advance();
        setRunning(false);
    }
}
/** Met de côté 64 réseaux tirés au sort, pour le tournoi entre époques. */
function keep() {
    eras.push(world.pick(Array.from({ length: FIGHTERS }, () => [
        Math.floor(Math.random() * world.w),
        Math.floor(Math.random() * world.h),
    ])));
    for (const m of results) {
        m.forEach((row) => row.push(null));
        m.push(eras.map((_, i) => (i === eras.length - 1 ? 0 : null)));
    }
}
function advance() {
    world.step(params);
    const { time } = world, mine = run;
    if (time % EVERY === 0) {
        world.families((ids) => {
            if (mine === run)
                series.founders.add(time, founders(ids));
        });
        // Une cellule conquise à cette génération porte une chaleur de 1.
        const s = world.states();
        let won = 0;
        for (let i = 2; i < s.length; i += 4)
            if (s[i] > 0.99)
                won++;
        recent = [...recent, (100 * won) / (s.length / 4)].slice(-SPAN / EVERY);
        series.conquests.add(time, recent.reduce((a, b) => a + b) / recent.length);
    }
    if (time % SPAN === 0)
        keep();
}
// ------------------------------------------------------------------- Le tournoi
/** Joue une rencontre en attente. Une par image, pour garder la page fluide. */
function playPending() {
    for (let i = eras.length - 1; i > 0; i--)
        for (let j = 0; j < i; j++) {
            if (results[0][i][j] !== null)
                continue;
            results.forEach((m, half) => {
                const team = (e) => e.subarray(half * HALF, (half + 1) * HALF);
                m[i][j] = match(team(eras[i]), team(eras[j]), params.rounds);
                m[j][i] = -m[i][j];
            });
            if (!j)
                series.first.add(i * SPAN, 50 + 50 * mean(i, 0));
            if (j === i - 1) {
                paintMatrix();
                shares();
            }
            return;
        }
}
function mean(i, j) {
    const a = results[0][i]?.[j] ?? null, b = results[1][i]?.[j] ?? null;
    return a === null || b === null ? null : (a + b) / 2;
}
/** Les trois parts de votre population, à la fin du protocole seulement. */
function shares() {
    const ready = eras.length === EPOCHS && !results[0].flat().includes(null), s = ready && explain(results[0], results[1]);
    for (const k of ["progress", "moods", "cycles"])
        $(`${k}Yours`).textContent = s
            ? points(100 * s[k], 0)
            : ready
                ? t.none
                : "–";
    $("yoursWhen").textContent = ready ? "" : t.waiting;
}
function track(id, title, ticks, label, study, log = false) {
    let past = [], line = null, dot = null, x = (_) => 0, y = (_) => 0;
    const path = (list) => list.length
        ? `M${list.map(([a, b]) => `${x(a).toFixed(1)},${y(b).toFixed(1)}`).join("L")}`
        : "", refresh = () => {
        const end = past.at(-1);
        line?.setAttribute("d", path(past));
        dot?.setAttribute("visibility", end ? "visible" : "hidden");
        if (end) {
            dot?.setAttribute("cx", String(x(end[0])));
            dot?.setAttribute("cy", String(y(end[1])));
        }
        $(`${id}Now`).textContent = end ? label(end[1]) : "–";
    };
    return {
        add(a, b) {
            past.push([a, b]);
            refresh();
        },
        clear() {
            past = [];
            refresh();
        },
        paint() {
            const height = 128, { svg, width } = sheet($(id), height, title), left = 52, right = width - 6, bottom = height - 22, scale = (v) => (log ? Math.log(v) : v), low = scale(ticks[0]), high = scale(ticks.at(-1));
            x = (v) => left + (v / END) * (right - left);
            y = (v) => bottom -
                ((Math.min(high, Math.max(low, scale(v))) - low) / (high - low)) *
                    (bottom - 8);
            for (const v of ticks) {
                draw(svg, "line", {
                    x1: left,
                    x2: right,
                    y1: y(v),
                    y2: y(v),
                    stroke: LINE,
                });
                draw(svg, "text", { x: left - 7, y: y(v) + 4, "text-anchor": "end", class: "tick" }, label(v));
            }
            for (const v of [0, 1200, 2400, 3600, 4800])
                draw(svg, "text", {
                    x: x(v),
                    y: height - 5,
                    "text-anchor": v ? "middle" : "start",
                    class: "tick",
                }, num(v));
            // Les 24 populations de l'étude, en fond.
            for (const one of study)
                draw(svg, "path", {
                    d: path(one
                        .map((v, i) => [i * SPAN, v])
                        .filter(([, v]) => v > 0)),
                    fill: "none",
                    stroke: SOFT,
                    "stroke-width": 0.75,
                    opacity: 0.38,
                });
            line = draw(svg, "path", {
                fill: "none",
                stroke: PAST,
                "stroke-width": 2.25,
                "stroke-linejoin": "round",
            });
            dot = draw(svg, "circle", {
                r: 4,
                fill: PAST,
                stroke: "#fff",
                "stroke-width": 1.5,
            });
            refresh();
        },
    };
}
const series = {
    first: track("first", t.first, [40, 50, 60, 70], (v) => points(v, 0), data.paths.first),
    founders: track("founders", t.founders, [1, 10, 100, 1000, 10000, 100000], (v) => num(v, v < 10 && v % 1 ? 1 : 0), data.paths.founders, true),
    conquests: track("conquests", t.conquests, [0, 20, 40, 60], (v) => points(v, 0), data.paths.conquests),
};
let paintMatrix = () => { };
/** La légende des couleurs : un cercle de directions. */
function legend() {
    const c = $("dial").getContext("2d"), size = c.canvas.width, r = size / 2;
    c.clearRect(0, 0, size, size);
    for (let k = 0; k < 180; k++) {
        const a = (k / 180) * 2 * Math.PI;
        c.beginPath();
        // L'image du monde a son axe vertical vers le bas, comme ce cercle.
        c.arc(r, r, r * 0.8, a - 0.02, a + 0.04);
        c.strokeStyle = css(wheel(a));
        c.lineWidth = r * 0.36;
        c.stroke();
    }
    c.strokeStyle = INK;
}
// ---------------------------------------------------------------- Les commandes
function setRunning(on) {
    running = on;
    $("pause").textContent = on ? t.pause : t.resume;
}
$("pause").addEventListener("click", () => setRunning(!running));
$("again").addEventListener("click", restart);
function restart() {
    world.reset(seed());
    begin();
}
$("speed").addEventListener("click", () => {
    fast = !fast;
    $("speed").setAttribute("aria-pressed", String(fast));
});
for (const id of ["moves", "lines"])
    $(id).addEventListener("click", () => {
        lineages = id === "lines";
        for (const k of ["moves", "lines"])
            $(k).setAttribute("aria-pressed", String(k === id));
        $("dialBox").hidden = lineages;
    });
const field = (id) => $(id);
function read() {
    params.reach = Number(field("reach").value);
    params.rate = DEFAULTS.rate * 2 ** Number(field("rate").value);
    params.strangers = Number(field("far").value);
    $("reachOut").textContent = String(params.reach);
    $("rateOut").textContent = power(params.rate);
    $("farOut").textContent = num(params.strangers, 2);
}
for (const id of ["reach", "rate", "far"]) {
    // La valeur suit le doigt ; la population ne repart qu'une fois le choix fait.
    field(id).addEventListener("input", read);
    field(id).addEventListener("change", () => {
        read();
        restart();
    });
}
$("reset").addEventListener("click", () => {
    for (const id of ["reach", "rate", "far"])
        field(id).value = field(id).defaultValue;
    read();
    restart();
});
// -------------------------------------------------------------------- La boucle
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - before);
    before = now;
    const over = world.time >= END;
    if (running && !over) {
        const speed = world.kind === "cpu" ? 30 : fast ? 480 : 60;
        owed = Math.min(fast ? 8 : 2, owed + (dt / 1000) * speed);
        for (; owed >= 1 && world.time < END; owed--)
            advance();
    }
    $("pause").disabled = over;
    $("clock").textContent = over
        ? t.done(num(END))
        : t.generation(num(world.time), num(END));
    playPending();
    world.draw(lineages);
}
function paint() {
    figures();
    for (const s of Object.values(series))
        s.paint();
    paintMatrix = tournament("yours", $("yoursTitle").textContent, mean);
    paintMatrix();
}
let wide = 0, pending = 0;
addEventListener("resize", () => {
    clearTimeout(pending);
    pending = window.setTimeout(() => {
        if (innerWidth === wide)
            return;
        wide = innerWidth;
        paint();
    }, 200);
});
document.fonts.ready.then(() => {
    wide = innerWidth;
    read();
    legend();
    paint();
    build();
    requestAnimationFrame(frame);
});
// Les histoires de l'ancien atelier restent dans le navigateur de leurs auteurs.
try {
    const kept = ["metamachia.timeline.v1", "metamachia.library.v1"].filter((k) => localStorage.getItem(k));
    $("old").hidden = !kept.length;
    $("oldSave").addEventListener("click", () => {
        for (const k of kept) {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([localStorage.getItem(k)], { type: "application/json" }));
            a.download = `${k}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        }
    });
}
catch {
    // Stockage refusé par le navigateur : il n'y a rien à récupérer.
}

import { STRIDE } from "./duel.js?v=a08893c1a459";
import { champion, explain, match } from "./fossils.js?v=a08893c1a459";
import { carve } from "./lettering.js?v=a08893c1a459";
import { INK, cellColor } from "./palette.js?v=a08893c1a459";
import { drawMatrix, drawSpark } from "./charts.js?v=a08893c1a459";
import { PLACES, createDoubles, story } from "./doubles.js?v=a08893c1a459";
import { createPlay } from "./play.js?v=a08893c1a459";
import { DEFAULTS, createCpuWorld } from "./world.js?v=a08893c1a459";
import { createGpuWorld } from "./world-gpu.js?v=a08893c1a459";
const $ = (id) => document.getElementById(id);
const num = (n) => Math.round(n).toLocaleString("fr-FR");
const percent = (v) => v > 0 && v < 0.01 ? "< 1 %" : `${Math.round(v * 100)} %`;
const FIGHTERS = 64;
const HALF = (FIGHTERS / 2) * STRIDE;
const MAX_ERAS = 24;
const FIRST_SPAN = 240;
const TRIAL_LENGTH = 480;
const TRIAL_EVERY = 8;
/** Beaucoup de lignées s’éteignent très vite : on suit les premières générations au ralenti. */
const TRIAL_START = 64;
const stage = $("stage"), panel = $("panel"), tiles = $("tiles"), matrixCanvas = $("matrix");
let canvas = $("world");
const params = { ...DEFAULTS };
let world, wall, living = [], cell = 4, eras = [], 
/** Deux tournois séparés ; null tant que le duel n’a pas été joué. */
results = [[], []], span = FIRST_SPAN, chosen = null, trial = null, nextTag = 1, running = true, fast = false, grid = null;
// ---------------------------------------------------------------- Le monde
function build() {
    const width = stage.clientWidth, height = stage.clientHeight -
        document.querySelector(".bar").clientHeight;
    // Un monde trop petit finit avalé par un seul empire : les cases y sont plus fines.
    const narrow = width < 700;
    cell = narrow ? 2 : 4;
    while ((width / cell) * (height / cell) > 90000)
        cell++;
    const w = Math.ceil(width / cell), h = Math.ceil(height / cell);
    wall = new Uint8Array(w * h);
    const margin = Math.round((narrow ? 20 : 32) / cell);
    carve(wall, w, h, narrow ? ["META", "MACHIA"] : ["METAMACHIA"], margin, margin, w - 2 * margin);
    const top = Math.floor(panel.offsetTop / cell), right = Math.min(w, Math.ceil(panel.offsetWidth / cell));
    for (let y = top; y < h; y++)
        wall.fill(255, y * w, y * w + right);
    living = [];
    for (let i = 0; i < w * h; i++)
        if (!wall[i])
            living.push(i);
    world?.dispose();
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    listen();
    canvas.style.width = `${w * cell}px`;
    canvas.style.height = `${h * cell}px`;
    canvas.width = w;
    canvas.height = h;
    const seed = (Math.random() * 2 ** 32) >>> 0;
    let made = null;
    try {
        if (!new URLSearchParams(location.search).has("cpu"))
            made = createGpuWorld(canvas, w, h, wall, seed);
    }
    catch (error) {
        console.warn("Carte graphique indisponible, calcul sur le processeur.", error);
    }
    world = made ?? slowWorld(seed);
    $("count").textContent = num(living.length);
    restart();
}
function listen() {
    canvas.addEventListener("click", onWorldClick);
    // Un téléphone peut retirer la carte graphique à une page en veille.
    canvas.addEventListener("webglcontextlost", (e) => {
        if (e.target === canvas)
            setTimeout(build, 500);
    });
}
/** Secours sans WebGL 2 : un monde plus petit, étiré à l’écran. */
function slowWorld(seed) {
    const old = { w: canvas.width, h: canvas.height }, k = Math.max(1, Math.ceil(Math.sqrt((old.w * old.h) / 3500))), w = Math.floor(old.w / k), h = Math.floor(old.h / k), small = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
            small[y * w + x] = wall[y * k * old.w + x * k];
    wall = small;
    living = [];
    for (let i = 0; i < w * h; i++)
        if (!wall[i])
            living.push(i);
    cell *= k;
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    listen();
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w * cell}px`;
    canvas.style.height = `${h * cell}px`;
    const c = canvas.getContext("2d", { alpha: false }), image = c.createImageData(w, h);
    return createCpuWorld(w, h, wall, seed, (s, tag) => {
        for (let i = 0; i < w * h; i++) {
            const focus = tag ? (Math.round(s[i * 4 + 3]) === tag ? 1 : -1) : 0, o = wall[i]
                ? INK
                : cellColor(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], focus);
            image.data.set([o[0] * 255, o[1] * 255, o[2] * 255, 255], i * 4);
        }
        c.putImageData(image, 0, 0);
    });
}
function restart() {
    eras = [];
    results = [[], []];
    span = world.kind === "gpu" ? FIRST_SPAN : FIRST_SPAN / 4;
    chosen = null;
    trial = null;
    tiles.replaceChildren(...doubles.tiles());
    tell("Laissez-leur quelques secondes pour former des empires.");
    $("split").hidden = true;
    $("result").textContent = "Le tournoi commence avec la quatrième époque.";
    paintMatrix();
    world.draw(0);
    keepEra();
}
const cellAt = (i) => [
    i % world.w,
    Math.floor(i / world.w),
];
const sample = () => world.pick(Array.from({ length: FIGHTERS }, () => cellAt(living[Math.floor(Math.random() * living.length)])));
// ------------------------------------------------------------ Les fossiles
function keepEra() {
    if (eras.length === MAX_ERAS)
        thin();
    const time = world.time, tile = document.createElement("button"), picture = document.createElement("canvas"), era = { time, fighters: sample(), tile };
    picture.width = picture.height = 22;
    // Au tout premier instant, personne n’a encore joué : on attend quelques coups.
    if (!time)
        for (let k = 0; k < 3; k++)
            world.step(params);
    const [x, y] = openPlace(22);
    world.draw(0);
    picture.getContext("2d").drawImage(canvas, x, y, 22, 22, 0, 0, 22, 22);
    tile.type = "button";
    tile.append(picture, num(time));
    tile.setAttribute("aria-label", `Choisir la génération ${num(time)}`);
    tile.addEventListener("click", () => choose(era));
    tiles.append(tile);
    tiles.scrollLeft = tiles.scrollWidth;
    eras.push(era);
    for (const m of results) {
        m.forEach((row) => row.push(null));
        m.push(eras.map((_, i) => (i === eras.length - 1 ? 0 : null)));
    }
    if (doubles.chosen())
        return;
    if (eras.length <= 2)
        choose(era, true);
    if (eras.length === 2 && !trial)
        tell(invitation());
}
/** Quand la frise est pleine, on garde une époque sur deux et on espace les suivantes. */
function thin() {
    const keep = (_, i) => i % 2 === 0;
    eras.filter((e, i) => !keep(e, i)).forEach((e) => e.tile.remove());
    if (chosen && !eras.filter(keep).includes(chosen) && !doubles.chosen())
        choose(eras[2]);
    eras = eras.filter(keep);
    results = results.map((m) => m.filter(keep).map((row) => row.filter(keep)));
    span *= 2;
}
/** Un carré sans mur, pour l’image d’une époque. */
function openPlace(size) {
    let best = [0, 0], fewest = Infinity;
    for (let k = 0; k < 24 && fewest; k++) {
        const x = Math.floor(Math.random() * Math.max(1, world.w - size)), y = Math.floor(Math.random() * Math.max(1, world.h - size));
        let walls = 0;
        for (let j = 0; j < size; j += 3)
            for (let i = 0; i < size; i += 3)
                if (wall[(y + j) * world.w + x + i])
                    walls++;
        if (walls < fewest) {
            fewest = walls;
            best = [x, y];
        }
    }
    return best;
}
function choose(era, silent = false) {
    doubles.leave();
    chosen = era;
    for (const e of eras)
        e.tile.setAttribute("aria-pressed", String(e === era));
    era.tile.setAttribute("aria-pressed", "true");
    if (!silent && (!trial || trial.done)) {
        trial = null;
        tell(invitation());
    }
}
const invitation = () => `Cliquez n’importe où dans le monde : vous y réveillerez le meilleur duelliste de la génération ${num(chosen.time)}.`;
// ------------------------------------------------------- Le réveil
function tell(message) {
    $("trial").hidden = true;
    $("hint").hidden = false;
    $("hint").textContent = message;
}
function onWorldClick(e) {
    const r = canvas.getBoundingClientRect();
    wake([[(e.clientX - r.left) / cell, (e.clientY - r.top) / cell]]);
}
/** Réveille le meilleur de l’époque choisie, ou lâche le double choisi. */
function wake(places) {
    const double = doubles.chosen(), fighters = double?.genome ?? chosen?.fighters;
    if (!fighters)
        return;
    places = places.filter(([x, y]) => !wall[Math.floor(y) * world.w + Math.floor(x)]);
    if (!places.length)
        return;
    const { genome, wins } = champion(fighters, sample(), params.rounds);
    const tag = nextTag++;
    if (nextTag > 2000)
        nextTag = 1;
    const radius = Math.max(3, Math.sqrt(living.length) / 19);
    for (const [x, y] of places)
        world.drop(genome, x, y, places.length > 1 ? radius * 0.6 : radius, tag);
    trial = {
        tag,
        who: double?.who ?? null,
        era: chosen?.time ?? 0,
        wins,
        born: world.time,
        shares: [],
        peak: 0,
        done: false,
    };
    $("hint").hidden = true;
    $("trial").hidden = false;
    $("news").textContent = double
        ? "Le double est dans le monde."
        : "L’ancêtre est réveillé.";
    if (double)
        $("wake").textContent = "Le relâcher";
    if (!running)
        setRunning(true);
    measure();
}
/** La part du monde qui descend de l’ancêtre réveillé. */
function measure() {
    if (!trial)
        return;
    const s = world.states();
    let n = 0;
    for (const i of living)
        if (Math.round(s[i * 4 + 3]) === trial.tag)
            n++;
    const share = n / living.length;
    $("share").textContent = percent(share);
    const age = world.time - trial.born, peak = (trial.peak = Math.max(trial.peak, share));
    if (age % TRIAL_EVERY === 0 || !n)
        trial.shares.push(share);
    let text = `du monde descend de votre ancêtre, ${num(age)} générations après son réveil`;
    if (n === 0) {
        trial.done = true;
        text =
            peak >= 0.05
                ? `Éteint après ${num(age)} générations. Il a pourtant tenu jusqu’à ${percent(peak)} du monde.`
                : `Éteint après ${num(age)} générations. Il gagnait pourtant ${percent(trial.wins)} de ses duels contre le présent.`;
    }
    else if (age >= TRIAL_LENGTH) {
        trial.done = true;
        text =
            share >= 0.1
                ? `du monde lui appartient. Venu de la génération ${num(trial.era)}, il s’est refait un empire.`
                : `du monde : il survit, sans conquérir. Il gagnait ${percent(trial.wins)} de ses duels au réveil.`;
    }
    if (trial.who)
        text = story(trial.who, {
            age,
            share,
            peak,
            wins: trial.wins,
            over: trial.done,
        });
    if (trial.done)
        $("news").textContent = `${percent(share)} : ${text}`;
    $("shareText").textContent = text;
    drawSpark($("spark"), trial.shares, TRIAL_LENGTH / TRIAL_EVERY);
}
// ------------------------------------------------------------ Le tournoi
/** Joue une rencontre en attente. Une par image, pour ne pas ralentir le monde. */
function playPending() {
    for (let i = eras.length - 1; i > 0; i--)
        for (let j = 0; j < i; j++) {
            if (results[0][i][j] !== null)
                continue;
            results.forEach((m, half) => {
                const team = (e) => e.fighters.subarray(half * HALF, (half + 1) * HALF);
                const v = match(team(eras[i]), team(eras[j]), params.rounds);
                m[i][j] = v;
                m[j][i] = -v;
            });
            if (j === i - 1)
                paintMatrix();
            return;
        }
}
const mean = (i, j) => {
    const a = results[0][i][j], b = results[1][i][j];
    return a === null || b === null ? null : (a + b) / 2;
};
function paintMatrix() {
    const n = eras.length, all = eras.map((_, i) => eras.map((_, j) => mean(i, j)));
    grid = drawMatrix(matrixCanvas, all.length ? all : [[null]], eras.length ? eras.map((e) => num(e.time)) : [""]);
    if (n < 4 || all.flat().includes(null))
        return;
    const shares = explain(results[0], results[1]);
    if (!shares)
        return;
    $("split").hidden = false;
    for (const [id, v] of Object.entries(shares)) {
        $(`${id}Bar`).style.flexGrow = String(v);
        $(`${id}Out`).textContent = percent(v);
    }
    const first = (all[n - 1][0] + 1) / 2, { progress, moods, cycles } = shares;
    $("result").textContent =
        `Aujourd’hui, ce monde gagne ${percent(first)} de ses duels contre son premier jour. ` +
            (progress > 0.45
                ? "Il progresse vraiment."
                : cycles > moods
                    ? "Il tourne surtout en rond."
                    : "Il a surtout des hauts et des bas.");
    if ($("table").closest("details").open)
        paintTable();
}
function paintTable() {
    const table = document.createElement("table"), head = table.insertRow();
    const th = (row, text) => {
        const c = document.createElement("th");
        c.textContent = text;
        row.append(c);
    };
    th(head, "victoires %");
    eras.forEach((e) => th(head, num(e.time)));
    eras.forEach((e, i) => {
        const row = table.insertRow();
        th(row, num(e.time));
        eras.forEach((_, j) => {
            const v = mean(i, j);
            row.insertCell().textContent =
                i === j || v === null ? "" : String(Math.round((v + 1) * 50));
        });
    });
    $("table").replaceChildren(table);
}
matrixCanvas.addEventListener("pointermove", (e) => {
    const tip = $("tip"), r = matrixCanvas.getBoundingClientRect(), k = matrixCanvas.width / r.width, x = e.clientX - r.left, y = e.clientY - r.top;
    if (!grid)
        return;
    const j = Math.floor((x * k - grid.left) / grid.cell), i = grid.size - 1 - Math.floor((y * k) / grid.cell);
    const v = eras[i] && eras[j] ? mean(i, j) : null;
    tip.hidden = v === null || i === j;
    if (tip.hidden)
        return;
    tip.textContent = `La génération ${num(eras[i].time)} gagne ${Math.round((v + 1) * 50)} % de ses duels contre la génération ${num(eras[j].time)}.`;
    tip.style.left = `${Math.min(r.width - 220, Math.max(0, x + 16))}px`;
    tip.style.top = `${y + 18}px`;
});
matrixCanvas.addEventListener("pointerleave", () => ($("tip").hidden = true));
// --------------------------------------------------------- Les commandes
function setRunning(on) {
    running = on;
    $("pause").textContent = on ? "Pause" : "Reprendre";
}
$("pause").addEventListener("click", () => setRunning(!running));
$("speed").addEventListener("click", () => {
    fast = !fast;
    $("speed").setAttribute("aria-pressed", String(fast));
});
$("again").addEventListener("click", () => {
    world.reset((Math.random() * 2 ** 32) >>> 0);
    setRunning(true);
    restart();
});
$("reach").addEventListener("input", (e) => {
    params.reach = Number(e.target.value);
    $("reachOut").textContent = String(params.reach);
});
$("rate").addEventListener("input", (e) => {
    const k = 2 ** Number(e.target.value);
    params.rate = DEFAULTS.rate * k;
    $("rateOut").textContent = k < 1 ? `÷ ${1 / k}` : `× ${k}`;
});
$("wake").addEventListener("click", () => {
    // Au clavier ou sans viser : au hasard, loin des bords des murs.
    const count = doubles.chosen() ? PLACES : 1, room = count > 1 ? 8 : 20;
    wake(Array.from({ length: count }, () => {
        const [x, y] = openPlace(room);
        return [x + room / 2, y + room / 2];
    }));
});
$("toTop").addEventListener("click", () => {
    $("laws").open = true;
    scrollTo({ top: 0, behavior: "smooth" });
});
$("table").closest("details").addEventListener("toggle", paintTable);
// Les histoires de l’ancien atelier restent dans le navigateur de leurs auteurs.
const OLD = ["metamachia.timeline.v1", "metamachia.library.v1"];
try {
    const kept = OLD.filter((k) => localStorage.getItem(k));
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
    // Stockage refusé par le navigateur : il n’y a rien à récupérer.
}
// ------------------------------------------------------------- La boucle
const doubles = createDoubles({
    tiles,
    picked(message) {
        trial = null;
        for (const e of eras)
            e.tile.setAttribute("aria-pressed", "false");
        tell(message);
    },
    dropped: () => eras.length && choose(eras[0]),
    wake: () => $("wake").click(),
    challenge: (genome, label) => play.challenge(genome, label),
    look: () => play.look(),
});
const ancestor = () => {
    const era = eras[Math.floor(Math.random() * eras.length)];
    if (!era)
        return null;
    const k = Math.floor(Math.random() * FIGHTERS) * STRIDE;
    return {
        genome: era.fighters.slice(k, k + STRIDE),
        label: `Il vient de la génération ${num(era.time)}.`,
    };
};
const play = createPlay(DEFAULTS.rounds, ancestor, doubles);
let drawSamples = () => { };
let before = 0, owed = 0, slow = 0;
function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(100, now - before));
    before = now;
    // Un appareil lent garde une page fluide : le monde y avance moins vite.
    slow = slow * 0.95 + (dt > 45 ? 0.05 : 0);
    if (running && !(slow > 0.5 && Math.random() < 0.6)) {
        const most = world.kind === "cpu" ? 1 : fast ? 8 : 2;
        const age = trial && !trial.done && !fast ? world.time - trial.born : 1000;
        owed = Math.min(most, owed +
            (dt / 1000) *
                Math.min(5 + age / 2, world.kind === "cpu" ? 12 : fast ? 480 : 60));
        while (owed >= 1) {
            owed--;
            world.step(params);
            if (trial && !trial.done) {
                const age = world.time - trial.born;
                if (age < TRIAL_START || age % TRIAL_EVERY === 0)
                    measure();
            }
            if (world.time % span === 0) {
                keepEra();
                if (eras.length === 3)
                    play.ready();
            }
        }
    }
    playPending();
    drawSamples(running ? 1 : 0);
    // La lignée reste éclairée un moment après le verdict.
    const lit = trial &&
        world.time - trial.born < TRIAL_LENGTH * 1.4 &&
        trial.shares.at(-1);
    world.draw(lit ? trial.tag : 0);
}
/** Trois petits mondes, identiques sauf la portée des attaques. */
function samples() {
    const side = 128, shown = new Set();
    const made = [...document.querySelectorAll(".sample")].map((c) => {
        c.width = c.height = side;
        const w = createGpuWorld(c, side, side, new Uint8Array(side * side), 7);
        return { c, w, p: { ...DEFAULTS, reach: Number(c.dataset.reach) } };
    });
    if (made.some((m) => !m.w)) {
        $("samples").hidden = true;
        return () => { };
    }
    const watch = new IntersectionObserver((list) => list.forEach((e) => shown[e.isIntersecting ? "add" : "delete"](e.target)));
    made.forEach((m) => watch.observe(m.c));
    return (steps) => {
        for (const { c, w, p } of made) {
            if (!shown.has(c))
                continue;
            // Les formes prennent un instant à naître : on les rattrape hors champ.
            const n = w.time < 400 ? 12 : steps;
            for (let k = 0; k < n; k++)
                w.step(p);
            w.draw(0);
        }
    };
}
function models() {
    const n = 12, make = (f) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i - j)));
    drawMatrix($("modelUp"), make((d) => Math.sign(d) * Math.min(0.34, Math.abs(d) * 0.08 + 0.08)));
    drawMatrix($("modelTurn"), make((d) => 0.34 * Math.sin((d * 2 * Math.PI) / 8)));
}
let size = "";
function fit() {
    const w = stage.clientWidth, h = stage.clientHeight, [ow, oh] = size.split("x").map(Number);
    // La barre d’adresse des téléphones change la hauteur : on n’efface pas un monde pour ça.
    if (w === ow && Math.abs(h - oh) < 140)
        return;
    size = `${w}x${h}`;
    build();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        return;
    // Animations réduites : un monde déjà formé, à l'arrêt. Réveiller un ancêtre le relance.
    for (let k = 0; k < 2 * FIRST_SPAN; k++) {
        world.step(params);
        if (world.time % span === 0)
            keepEra();
    }
    setRunning(false);
}
let pending = 0;
addEventListener("resize", () => {
    clearTimeout(pending);
    pending = window.setTimeout(fit, 300);
});
// Le panneau est un mur du monde : il faut sa vraie taille, donc sa vraie police.
Promise.race([
    document.fonts.ready,
    new Promise((r) => setTimeout(r, 1500)),
]).then(() => {
    models();
    play.redraw();
    fit();
    doubles.welcome();
    if (world.kind === "gpu")
        drawSamples = samples();
    else
        $("samples").hidden = true;
    requestAnimationFrame(frame);
});

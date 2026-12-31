// Le duel jouable : le visiteur prend la place d’un réseau.
import { open, points, think } from "./duel.js?v=79a238098bf8";
import { drawWeights } from "./charts.js?v=79a238098bf8";
import { css, wheel } from "./palette.js?v=79a238098bf8";
const $ = (id) => document.getElementById(id);
const TURN = 2 * Math.PI;
export function createPlay(rounds, opponent) {
    const ring = $("ring"), c = ring.getContext("2d"), text = $("duelText"), list = $("rounds");
    let genome = null, me = new Float64Array(4), it = new Float64Array(4), played = [], aim = null;
    const over = () => played.length >= rounds;
    function draw() {
        const s = ring.width, m = s / 2, outer = m - 26, inner = outer - 64;
        c.clearRect(0, 0, s, s);
        for (let k = 0; k < 180; k++) {
            const a = (k / 180) * TURN;
            c.fillStyle = css(wheel(a + TURN / 360));
            c.beginPath();
            c.arc(m, m, outer, a, a + TURN / 180 + 0.01);
            c.arc(m, m, inner, a + TURN / 180 + 0.01, a, true);
            c.fill();
        }
        const last = played.length > 0;
        const angle = aim ?? (last ? Math.atan2(me[1], me[0]) : null);
        if (angle !== null) {
            // Le demi-tour battu par ce coup : plus c’est plein, plus il rapporte.
            const shade = c.createConicGradient(angle, m, m);
            for (let k = 0; k <= 12; k++)
                shade.addColorStop(k / 24, `rgb(21 15 31 / ${0.22 * Math.sin((k / 12) * Math.PI)})`);
            c.fillStyle = shade;
            c.beginPath();
            c.moveTo(m, m);
            c.arc(m, m, inner - 10, angle, angle + Math.PI);
            c.fill();
            hand(angle, "#150f1f", 14, "vous");
        }
        if (last && aim === null)
            hand(Math.atan2(it[1], it[0]), "#150f1f", 5, "lui");
        c.fillStyle = "#150f1f";
        c.beginPath();
        c.arc(m, m, 11, 0, TURN);
        c.fill();
        function hand(a, color, width, name) {
            const x = Math.cos(a), y = Math.sin(a);
            c.strokeStyle = color;
            c.lineWidth = width;
            c.beginPath();
            c.moveTo(m, m);
            c.lineTo(m + x * (inner - 12), m + y * (inner - 12));
            c.stroke();
            c.lineWidth = 7;
            c.strokeStyle = "#fff";
            c.beginPath();
            c.arc(m + x * (inner + 32), m + y * (inner + 32), 22, 0, TURN);
            c.stroke();
            c.font = "700 27px Archivo, sans-serif";
            c.textAlign = "center";
            c.textBaseline = "middle";
            const tx = m + x * (inner - 86) - y * 34, ty = m + y * (inner - 86) + x * 34;
            c.lineWidth = 9;
            c.strokeStyle = "#eceaf2";
            c.strokeText(name, tx, ty);
            c.fillStyle = color;
            c.fillText(name, tx, ty);
        }
    }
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
        if (over())
            text.textContent =
                sum > 0
                    ? `Vous gagnez le duel, ${fmt(sum)}. Dans le monde, vous prendriez l’avantage sur sa case.`
                    : `Il gagne le duel, ${fmt(-sum)}. Il n’a que 52 nombres pour le faire.`;
        else if (played.length) {
            const v = played[played.length - 1];
            text.textContent = `Manche ${played.length} : ${v > 0.05 ? "vous marquez" : v < -0.05 ? "il marque" : "égalité"} (${fmt(v)}). Total ${fmt(sum)}.`;
        }
        else
            text.textContent = "Choisissez votre premier coup sur le cercle.";
        draw();
    }
    function restart() {
        played = [];
        aim = null;
        show();
    }
    function other() {
        const next = opponent();
        if (!next)
            return;
        genome = next.genome;
        drawWeights($("brain"), genome);
        $("brainText").textContent =
            `Votre adversaire en entier : 52 nombres. ${next.label}`;
        restart();
    }
    function play(angle) {
        if (!genome)
            other();
        if (!genome || over())
            return;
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
        show();
    }
    const at = (e) => {
        const r = ring.getBoundingClientRect();
        return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
    };
    ring.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || over())
            return;
        aim = at(e);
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
        }
        else if (e.key === "Enter" || e.key === " ")
            play(aim ?? 0);
        else
            return;
        e.preventDefault();
    });
    $("rematch").addEventListener("click", restart);
    $("other").addEventListener("click", other);
    show();
    return { ready: () => !genome && other(), redraw: draw };
}

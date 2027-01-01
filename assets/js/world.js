// Ce que tout monde sait faire, et sa version sur processeur. Elle sert de secours
// quand la carte graphique ne convient pas, et de référence pour les tests.
import { LIMIT, RIVALS, SPREAD, STRIDE, WEIGHTS, duel, gauss, makeRng, open, } from "./duel.js?v=57f78cb4aab7";
export const DEFAULTS = {
    rounds: 8,
    reach: 3,
    margin: 0.07,
    rate: 0.00007,
    strength: 0.6,
    strangers: 0,
};
/** Recadre un monde : le sol est répété s'il manque, coupé s'il déborde. */
export function replant(old, oldWall, w, h, wall) {
    const genomes = new Float32Array(w * h * STRIDE), states = new Float32Array(w * h * 4);
    const free = [];
    for (let i = 0; i < oldWall.length; i++)
        if (!oldWall[i])
            free.push(i);
    for (let i = 0; i < w * h; i++) {
        let j = (Math.floor(i / w) % old.h) * old.w + ((i % w) % old.w);
        // Sous un ancien mur, il n'y a personne : on prolonge un autre endroit.
        if (oldWall[j])
            j = free[(j * 7) % free.length];
        genomes.set(old.genomes.subarray(j * STRIDE, (j + 1) * STRIDE), i * STRIDE);
        if (!wall[i])
            states.set(old.states.subarray(j * 4, (j + 1) * 4), i * 4);
    }
    return { w, h, time: old.time, genomes, states };
}
const AROUND = [-1, -1, 0, -1, 1, -1, -1, 0, 1, 0, -1, 1, 0, 1, 1, 1];
export function createCpuWorld(w, h, wall, seed, paint) {
    const n = w * h;
    let g = new Float32Array(n * STRIDE), g2 = new Float32Array(n * STRIDE), s = new Float32Array(n * 4), s2 = new Float32Array(n * 4), r = makeRng(seed), time = 0;
    const a = new Float64Array(4);
    const reset = (seed, spread = SPREAD) => {
        r = makeRng(seed);
        time = 0;
        s.fill(0);
        for (let i = 0; i < n; i++)
            for (let k = 0; k < WEIGHTS; k++)
                g[i * STRIDE + k] = gauss(r) * spread;
    };
    reset(seed);
    return {
        kind: "cpu",
        w,
        h,
        get time() {
            return time;
        },
        reset,
        step(p) {
            g2.set(g);
            s2.set(s);
            for (let i = 0; i < n; i++) {
                if (wall[i])
                    continue;
                let from = i, best = 0, push = 0;
                for (let c = 0; c < RIVALS; c++) {
                    const far = 1 + Math.floor(r() * p.reach);
                    if (p.strangers && r() < p.strangers) {
                        let j = Math.floor(r() * n);
                        // Un tirage tombé dans un mur est refait : sinon, il y en aurait trop peu.
                        for (let k = 0; k < 9 && wall[j]; k++)
                            j = Math.floor(r() * n);
                        if (!wall[j])
                            push += duel(g, j * STRIDE, g, i * STRIDE, p.rounds);
                        continue;
                    }
                    const x = (i % w) + AROUND[c * 2] * far, y = Math.floor(i / w) + AROUND[c * 2 + 1] * far, j = (((y % h) + h) % h) * w + (((x % w) + w) % w);
                    if (wall[j])
                        continue;
                    const score = duel(g, j * STRIDE, g, i * STRIDE, p.rounds);
                    push += score;
                    if (score > best) {
                        best = score;
                        from = j;
                    }
                }
                if (push <= p.margin * RIVALS)
                    from = i;
                open(g, from * STRIDE, a);
                if (from !== i) {
                    s2[i * 4] = a[0];
                    s2[i * 4 + 1] = a[1];
                    s2[i * 4 + 2] = 1;
                    s2[i * 4 + 3] = s[from * 4 + 3];
                    for (let k = 0; k < WEIGHTS; k++) {
                        let v = g[from * STRIDE + k];
                        if (r() < p.rate)
                            v = Math.max(-LIMIT, Math.min(LIMIT, v + gauss(r) * p.strength));
                        g2[i * STRIDE + k] = v;
                    }
                }
                else {
                    s2[i * 4] += (a[0] - s2[i * 4]) * 0.2;
                    s2[i * 4 + 1] += (a[1] - s2[i * 4 + 1]) * 0.2;
                    s2[i * 4 + 2] *= 0.93;
                }
            }
            [g, g2] = [g2, g];
            [s, s2] = [s2, s];
            time++;
        },
        save: () => ({ w, h, time, genomes: g.slice(), states: s.slice() }),
        load(saved) {
            g.set(saved.genomes);
            s.set(saved.states);
            time = saved.time;
        },
        pick(cells) {
            const out = new Float32Array(cells.length * STRIDE);
            cells.forEach(([x, y], k) => {
                const i = (y * w + x) * STRIDE;
                out.set(g.subarray(i, i + STRIDE), k * STRIDE);
            });
            return out;
        },
        drop(genomes, x, y, radius, tag) {
            const count = genomes.length / STRIDE;
            for (let i = 0; i < n; i++) {
                let dx = Math.abs((i % w) + 0.5 - x), dy = Math.abs(Math.floor(i / w) + 0.5 - y);
                dx = Math.min(dx, w - dx);
                dy = Math.min(dy, h - dy);
                if (Math.hypot(dx, dy) > radius)
                    continue;
                const k = Math.floor(r() * count) * STRIDE;
                g.set(genomes.subarray(k, k + STRIDE), i * STRIDE);
                s.set([0, 0, 1, tag], i * 4);
            }
        },
        states: () => s.slice(),
        count(tag, done) {
            let cells = 0;
            for (let i = 0; i < n; i++)
                if (!wall[i] && Math.round(s[i * 4 + 3]) === tag)
                    cells++;
            done(cells);
        },
        draw: (tag) => paint?.(s, tag),
        dispose() { },
    };
}

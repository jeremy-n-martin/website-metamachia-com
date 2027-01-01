import test from "node:test";
import assert from "node:assert/strict";
import { STRIDE, WEIGHTS, duel, gauss, makeRng } from "../src/duel.js";
import { train } from "../src/attack.js";
import { clean, decodeWar, encodeWar, halves, room } from "../src/war.js";
import { census } from "../src/kin.js";
import { champion, explain, match } from "../src/fossils.js";
import {
  DEFAULTS,
  SOWN,
  createCpuWorld,
  mainland,
  replant,
} from "../src/world.js";

const team = (n: number, seed: number) => {
  const r = makeRng(seed),
    g = new Float32Array(n * STRIDE);
  for (let i = 0; i < n; i++)
    for (let k = 0; k < WEIGHTS; k++) g[i * STRIDE + k] = gauss(r) * 0.8;
  return g;
};
/** Réseau qui joue toujours la même direction. */
const fixed = (angle: number) => {
  const g = new Float32Array(STRIDE);
  g[44] = g[48] = Math.cos(angle);
  g[45] = g[49] = Math.sin(angle);
  return g;
};
const grid = (n: number, f: (i: number, j: number) => number) =>
  Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => f(i, j)),
  );

test("un duel est à somme nulle, et un réseau fait jeu égal avec lui-même", () => {
  const g = team(12, 1);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const a = duel(g, i * STRIDE, g, j * STRIDE, 8),
        b = duel(g, j * STRIDE, g, i * STRIDE, 8);
      assert.ok(Math.abs(a + b) < 1e-9);
      assert.ok(Math.abs(a) <= 1);
      if (i === j) assert.ok(Math.abs(a) < 1e-9);
    }
});

test("un coup bat celui qui le suit d'un quart de tour, sans meilleur coup absolu", () => {
  const third = (2 * Math.PI) / 3;
  assert.ok(duel(fixed(0), 0, fixed(Math.PI / 2), 0, 8) > 0.99);
  assert.ok(duel(fixed(0), 0, fixed(-Math.PI / 2), 0, 8) < -0.99);
  for (const k of [0, 1, 2])
    assert.ok(duel(fixed(k * third), 0, fixed((k + 1) * third), 0, 8) > 0.8);
});

test("un progrès pur, un recul pur et un manège pur sont reconnus", () => {
  const up = grid(9, (i, j) => (i - j) * 0.05);
  assert.ok(explain(up, up)!.progress > 0.999);
  const down = grid(9, (i, j) => (j - i) * 0.05);
  assert.equal(explain(down, down)!.progress, 0);
  assert.ok(explain(down, down)!.moods > 0.999);
  const ring = grid(9, (i, j) => Math.sin(((i - j) * 2 * Math.PI) / 9));
  assert.ok(explain(ring, ring)!.cycles > 0.999);
});

test("le hasard du tirage n'est pas compté comme un manège", () => {
  const r = makeRng(5),
    noisy = () => {
      const m = grid(20, (i, j) => (i - j) * 0.02);
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < i; j++) {
          const e = gauss(r) * 0.15;
          m[i][j] += e;
          m[j][i] -= e;
        }
      return m;
    };
  const one = noisy(),
    two = noisy();
  assert.ok(explain(one, two)!.cycles < 0.1);
  assert.ok(explain(one, one)!.cycles > 0.25, "un seul tournoi se tromperait");
});

test("les murs ne sont jamais conquis et une lignée se transmet", () => {
  const w = 24,
    h = 16,
    wall = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) wall[5 * w + x] = 255;
  const world = createCpuWorld(w, h, wall, 3);
  const walls: [number, number][] = [
    [2, 5],
    [20, 5],
  ];
  const before = world.pick(walls);
  world.drop(fixed(1), 12, 10, 3, 7);
  const born = world.states().filter((v, i) => i % 4 === 3 && v === 7).length;
  assert.ok(born >= 24 && born <= 32);
  for (let k = 0; k < 30; k++) world.step(DEFAULTS);
  assert.equal(world.time, 30);
  assert.deepEqual(world.pick(walls), before);
  const s = world.states();
  for (let x = 0; x < w; x++) assert.equal(s[(5 * w + x) * 4 + 2], 0);
});

test("le champion est bien celui qui marque le plus", () => {
  const present = fixed(0),
    past = new Float32Array(2 * STRIDE);
  past.set(fixed(Math.PI / 2), 0);
  past.set(fixed(-Math.PI / 2), STRIDE);
  const best = champion(past, present, present, 8);
  assert.equal(best.wins, 1);
  assert.deepEqual(best.genome, fixed(-Math.PI / 2));
  assert.equal(match(best.genome, present, 8), 1);
});

test("un monde replanté dans un autre écran garde ses réseaux et son âge", () => {
  const wall = new Uint8Array(12 * 10);
  for (let x = 0; x < 12; x++) wall[x] = 255;
  const old = createCpuWorld(12, 10, wall, 4);
  for (let k = 0; k < 5; k++) old.step(DEFAULTS);
  const next = createCpuWorld(17, 9, new Uint8Array(17 * 9), 5);
  next.load(replant(old.save(), wall, 17, 9, new Uint8Array(17 * 9)));
  assert.equal(next.time, 5);
  assert.deepEqual(next.pick([[3, 4]]), old.pick([[3, 4]]));
  assert.deepEqual(next.pick([[14, 4]]), old.pick([[2, 4]]));
  next.step(DEFAULTS);
  assert.equal(next.time, 6);
});

test("une rivale venue de loin ne s'installe jamais", () => {
  const w = 16,
    h = 12,
    all = Array.from({ length: w * h }, (_, i): [number, number] => [
      i % w,
      Math.floor(i / w),
    ]),
    changed = (strangers: number) => {
      const world = createCpuWorld(w, h, new Uint8Array(w * h), 6),
        before = world.pick(all);
      for (let k = 0; k < 10; k++) world.step({ ...DEFAULTS, strangers });
      return world.pick(all).some((v, i) => v !== before[i]);
    };
  assert.ok(changed(0));
  assert.ok(changed(0.25));
  assert.ok(!changed(1));
});

test("un attaquant entraîné bat ses cibles, dans les limites permises", () => {
  const targets = team(24, 8),
    steps = train(targets, 8, 30, makeRng(9));
  let first: number | null = null,
    count = 0,
    step = steps.next();
  while (!step.done) {
    first ??= step.value.score;
    count++;
    step = steps.next();
  }
  const { genome, score } = step.value;
  assert.equal(count, 30 * 24);
  assert.ok(score > 0.3 && score > first!);
  let sum = 0;
  for (let j = 0; j < 24; j++) sum += duel(genome, 0, targets, j * STRIDE, 8);
  assert.ok(Math.abs(sum / 24 - score) < 1e-9);
  assert.ok(genome.every((v) => Math.abs(v) <= 4));
  assert.ok(genome.subarray(WEIGHTS).every((v) => v === 0));
});

test("les murs ne réduisent pas le nombre de rivales venues de loin", () => {
  // Une case entourée de murs ne peut tomber que devant des étrangères.
  const w = 30,
    h = 30,
    wall = new Uint8Array(w * h).fill(255);
  for (let y = 0; y < h; y += 3)
    for (let x = 0; x < w; x += 3) wall[y * w + x] = 0;
  let duels = 0;
  const world = createCpuWorld(w, h, wall, 6),
    rounds = {
      valueOf() {
        duels++;
        return 1;
      },
    } as unknown as number;
  world.step({ ...DEFAULTS, reach: 1, strangers: 1, rounds });
  // 100 cases, 8 rivales ; sans nouveau tirage, 8 sur 9 tomberaient dans un mur.
  assert.ok(duels > 100 * 8 * 0.6, String(duels));
});

test("les familles ne font que disparaître, sauf quand on sème", () => {
  const w = 24,
    h = 20,
    wall = new Uint8Array(w * h);
  for (let x = 0; x < w; x++) wall[x] = 255;
  const world = createCpuWorld(w, h, wall, 11),
    living = mainland(wall, w, h),
    count = () => {
      let c = census(new Float32Array(1), []);
      world.families((ids) => (c = census(ids, living)));
      return c;
    };
  assert.equal(count().families, w * (h - 1));
  let before = count().families;
  for (let k = 0; k < 40; k++) {
    world.step(DEFAULTS);
    const now = count().families;
    assert.ok(now <= before);
    before = now;
  }
  assert.ok(before < 100);
  const { top, id } = count();
  assert.ok(top > 1 / (w * h) && id > 0);
  world.drop(fixed(0), 12, 10, 3, 5);
  const ids: number[] = [];
  world.families((f) => ids.push(...f));
  assert.ok(ids.includes(SOWN + 5));
  const next = createCpuWorld(30, 20, new Uint8Array(600), 1);
  next.load(replant(world.save(), wall, 30, 20, new Uint8Array(600)));
  next.families((f) => assert.equal(f[10 * 30 + 3], ids[10 * w + 3]));
});

test("une poche fermée ne fait pas partie du monde", () => {
  const w = 12,
    h = 10,
    wall = new Uint8Array(w * h);
  // Un anneau de murs autour de deux cases.
  for (let y = 3; y < 6; y++) for (let x = 4; x < 8; x++) wall[y * w + x] = 255;
  wall[4 * w + 5] = wall[4 * w + 6] = 0;
  const land = mainland(wall, w, h);
  assert.equal(land.length, w * h - 12);
  assert.ok(land.includes(0) && !land.includes(4 * w + 5));
  // Les bords se touchent : une bande murée ne coupe pas le monde en deux.
  for (let y = 0; y < h; y++) wall[y * w + 9] = 255;
  assert.equal(mainland(wall, w, h).length, w * h - 12 - h);
});

test("les deux camps d'une guerre sont égaux, et un prénom tient dans le sien", () => {
  const w = 40,
    h = 30,
    wall = new Uint8Array(w * h);
  for (let y = 18; y < h; y++) wall.fill(255, y * w, y * w + 14);
  const living = mainland(wall, w, h);
  for (const beside of [true, false]) {
    const camps = halves(living, w, beside);
    assert.ok(Math.abs(camps[0].length - camps[1].length) <= 1);
    assert.equal(new Set(camps.flat()).size, living.length);
    for (const cells of camps) {
      const own = new Set(cells),
        box = room(cells, w, h, 2);
      assert.ok(box.h >= 5, `${box.h}`);
      for (let y = box.y; y < box.y + box.h; y++)
        for (let x = box.x; x < box.x + box.w; x++)
          assert.ok(own.has(y * w + x));
    }
  }
});

test("un lien de guerre se relit, et refuse ce qui n'en est pas un", () => {
  const names: [string, string] = ["Zoé & Cie", "Jean-Pierre"];
  assert.deepEqual(decodeWar(`#${encodeWar(names)}`), { names, score: null });
  assert.deepEqual(decodeWar(`#${encodeWar(names, 18)}`), { names, score: 18 });
  assert.equal(decodeWar(`#${encodeWar(names)}&score=180`)?.score, null);
  assert.equal(decodeWar("#guerre=L%C3%A9a"), null);
  assert.equal(decodeWar("#guerre=%20%20&contre=Max"), null);
  assert.equal(decodeWar(`#guerre=a&contre=${"b".repeat(500)}`), null);
  assert.equal(clean("  Anne\u200b   Marie-Charlotte "), "Anne Marie-Charlot");
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  LIMIT,
  STRIDE,
  WEIGHTS,
  gauss,
  makeRng,
  open,
  think,
} from "../src/duel.js";
import {
  READY,
  cleanName,
  decode,
  encode,
  expect,
  gap,
  learn,
  pack,
  right,
  tally,
  unpack,
  type Duel,
  type Game,
} from "../src/double.js";

const TURN = 2 * Math.PI;
type Player = (now: Duel) => number;

const network = (r: () => number) => {
  const g = new Float32Array(STRIDE);
  for (let k = 0; k < WEIGHTS; k++) g[k] = gauss(r) * 0.8;
  return g;
};

/** Un joueur simulé contre un réseau tiré au hasard. */
function play(player: Player, r: () => number): Duel {
  const g = network(r),
    d: Duel = { you: [], it: [] },
    me = new Float64Array(4),
    it = new Float64Array(4),
    next = new Float64Array(4);
  for (let t = 0; t < 8; t++) {
    const a = player(d);
    if (t) think(g, 0, me[0], me[1], it, next);
    else open(g, 0, next);
    it.set(next);
    me[0] = Math.cos(a);
    me[1] = Math.sin(a);
    d.you.push(a);
    d.it.push(Math.atan2(it[1], it[0]));
  }
  return d;
}

/** Part de paris justes sur des duels que le double n'a jamais vus. */
function accuracy(make: (r: () => number) => Player, duels = READY / 8) {
  let hits = 0,
    n = 0;
  for (let s = 0; s < 30; s++) {
    const r = makeRng(100 + s),
      player = make(r),
      g = learn(Array.from({ length: duels }, () => play(player, r)));
    for (let k = 0; k < 4; k++) {
      const d = play(player, r);
      for (let t = 0; t < 8; t++, n++)
        if (
          right(
            expect(g, { you: d.you.slice(0, t), it: d.it.slice(0, t) }),
            d.you[t],
          )
        )
          hits++;
    }
  }
  return hits / n;
}

test("après deux duels, le double prévoit un joueur régulier", () => {
  const fixed = accuracy((r) => {
    const a = r() * TURN;
    return () => a + gauss(r) * 0.35;
  });
  const turning = accuracy((r) => {
    const a = r() * TURN;
    return (d) => (d.you.length ? d.you.at(-1)! + 1 : a) + gauss(r) * 0.3;
  });
  const counter = accuracy((r) => {
    const a = r() * TURN;
    return (d) => (d.it.length ? d.it.at(-1)! - TURN / 4 : a) + gauss(r) * 0.35;
  });
  assert.ok(fixed > 0.9, `direction fixe : ${fixed}`);
  assert.ok(turning > 0.9, `tourne : ${turning}`);
  assert.ok(counter > 0.85, `contre l'autre : ${counter}`);
});

test("un joueur au hasard n'est pas prévisible", () => {
  const v = accuracy((r) => () => r() * TURN, 6);
  assert.ok(Math.abs(v - 0.25) < 0.05, String(v));
});

test("le double retient un coup vieux de deux manches", () => {
  // Il rejoue ce que l'autre a fait deux manches plus tôt : impossible sans mémoire.
  const v = accuracy(() => (d) => (d.it.length > 1 ? d.it.at(-2)! : 0), 4);
  assert.ok(v > 0.8, String(v));
});

test("un seul coup, ou aucun, ne casse rien", () => {
  for (const duels of [[], [{ you: [], it: [] }], [{ you: [2], it: [1] }]]) {
    const g = learn(duels);
    assert.ok(g.every(Number.isFinite));
    assert.ok(Number.isFinite(expect(g, { you: [2], it: [1] })));
  }
  assert.ok(
    gap(expect(learn([{ you: [2], it: [1] }]), { you: [], it: [] }), 2) < 1e-3,
  );
});

test("un lien garde le jeu du double, et son nom", () => {
  const r = makeRng(3),
    make: Player = (d) => (d.it.length ? d.it.at(-1)! - 1 : 2),
    g = learn([play(make, r), play(make, r)]),
    code = encode(g, "Zoé d’Arc"),
    back = decode("#" + code)!;
  assert.ok(encode(g).length === 79);
  assert.equal(back.name, "Zoé d’Arc");
  for (let k = 0; k < WEIGHTS; k++)
    assert.ok(Math.abs(back.genome[k] - g[k]) <= LIMIT / 254 + 1e-6);
  const d = play(make, r);
  for (let t = 0; t < 8; t++) {
    const now = { you: d.you.slice(0, t), it: d.it.slice(0, t) };
    assert.ok(gap(expect(g, now), expect(back.genome, now)) < 0.12);
  }
  // Un réseau quelconque revient lui aussi dans les bornes.
  const wild = network(r).map((v) => v * 9);
  assert.ok(decode(encode(wild))!.genome.every((v) => Math.abs(v) <= LIMIT));
});

test("un lien abîmé ou hostile est ignoré", () => {
  const good = encode(network(makeRng(4)));
  for (const bad of [
    "",
    "#",
    "#double",
    "#double=",
    "#double=1.",
    "#" + good.slice(0, -1),
    "#" + good + "A",
    "#" + good.replace("=1.", "=2."),
    "#" + good.slice(0, 20) + "%" + good.slice(21),
    "#" + good.slice(0, 20) + "é" + good.slice(21),
    "#" + good + "&nom=" + "a".repeat(5000),
    "#double=1." + "<img src=x>".repeat(7).slice(0, 70),
    // Tous les poids à zéro : un réseau qui ne joue nulle part.
    "#" + encode(new Float32Array(STRIDE)),
  ])
    assert.equal(decode(bad), null, bad.slice(0, 40));
  assert.equal(
    decode(
      `#${good}&nom=${encodeURIComponent("<b onclick=x>Léa</b> http://a.b/c")}`,
    )!.name,
    "b onclickxLéab httpa",
  );
  assert.equal(cleanName("  \u202e<>\u0000 "), "");
  assert.equal(cleanName("हिन्दी"), "हिन्दी");
  assert.equal(cleanName("𠮷".repeat(30)), "𠮷".repeat(20));
  assert.equal(
    decode("#" + encode(network(makeRng(4)), "𠮷".repeat(30)))!.name,
    "𠮷".repeat(20),
  );
  assert.equal(decode("#" + good + "&nom=%E0%A4%A")!.name, "A");
});

test("le bilan compte les paris et ne s'emballe pas sur le hasard", () => {
  const game = (hits: number, n: number): Game => ({
    you: Array(n).fill(0),
    it: Array(n).fill(0),
    bet: Array.from({ length: n }, (_, i) => (i < hits ? 0.1 : Math.PI)),
  });
  assert.deepEqual(tally([]), {
    bets: 0,
    hits: 0,
    simple: 0,
    verdict: "unsure",
  });
  assert.equal(tally([game(3, 12)]).verdict, "unsure");
  assert.equal(tally([game(5, 12)]).verdict, "unsure");
  assert.equal(tally([game(7, 12)]).verdict, "reads");
  assert.equal(tally([game(0, 12)]).verdict, "escapes");
  const t = tally([{ you: [1, 1, 1], it: [0, 0, 0], bet: [null, 1, 3] }]);
  assert.deepEqual([t.bets, t.hits, t.simple], [2, 1, 2]);
});

test("la mémoire du navigateur se relit, et se vide si elle est abîmée", () => {
  const games: Game[] = [{ you: [1, 2], it: [0.5, -3], bet: [null, 1.25] }];
  assert.deepEqual(unpack(pack(games)), games);
  for (const bad of [
    null,
    "",
    "{",
    "null",
    "[]",
    '{"v":2,"games":[]}',
    '{"v":1,"games":[[[1],[1,2],[1]]]}',
    '{"v":1,"games":[[["1"],[1],[1]]]}',
    '{"v":1,"games":[null]}',
    '{"v":1,"games":[["a","b","c"]]}',
    '{"v":1,"games":[[[1],[1e999],[null]]]}',
  ])
    assert.deepEqual(unpack(bad), [], String(bad));
});

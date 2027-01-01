// La parade, mesurée avec le moteur du site : un monde résiste-t-il mieux à un attaquant
// quand un rival sur quatre vient de loin, et faut-il qu'il ait grandi ainsi ?
// À coller dans la console d'une page du site. Rend une ligne par monde ; les lignes
// gardées sont dans results/parade.json.
window.parade = async (seeds = 12, each = 3) => {
  const load = (n) => import(`/assets/js/${n}.js`),
    [{ createGpuWorld }, { DEFAULTS }, { train }, { makeRng, STRIDE }] =
      await Promise.all(["world-gpu", "world", "attack", "duel"].map(load)),
    W = 300,
    H = 160,
    // Un panneau occupe 30 % de la grille, comme sur un écran d'ordinateur.
    wall = new Uint8Array(W * H),
    free = [],
    lines = [];
  for (let y = 40; y < H; y++)
    for (let x = 0; x < 120; x++) wall[y * W + x] = 255;
  for (let i = 0; i < W * H; i++) if (!wall[i]) free.push(i);
  for (const [age, grown, released] of [
    [600, 0, 0],
    [600, 0.25, 0.25],
    [2400, 0, 0],
    [2400, 0, 0.25],
    [2400, 0.25, 0.25],
  ])
    for (let seed = 1; seed <= seeds; seed++) {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const r = makeRng(seed * 1000 + age),
        world = createGpuWorld(canvas, W, H, wall, seed * 100 + age),
        place = () => {
          const i = free[Math.floor(r() * free.length)];
          return [i % W, Math.floor(i / W)];
        },
        crowd = () => {
          const all = new Float32Array(128 * STRIDE);
          for (const k of [0, 64])
            all.set(world.pick(Array.from({ length: 64 }, place)), k * STRIDE);
          return all;
        },
        live = async (n, strangers) => {
          for (let k = 1; k <= n; k++) {
            world.step({ ...DEFAULTS, strangers });
            if (k % 60 === 0) await new Promise((f) => setTimeout(f));
          }
        };
      await live(age, grown);
      const peaks = [];
      for (let tag = 1; tag <= each; tag++) {
        const steps = train(crowd(), DEFAULTS.rounds, 150, r),
          saved = world.save();
        let step = steps.next();
        while (!step.done) step = steps.next();
        world.drop(
          step.value.genome,
          ...place(),
          Math.sqrt(free.length) / 19,
          tag,
        );
        let peak = 0;
        for (let k = 0; k < 24; k++) {
          await live(20, released);
          const s = world.states();
          let n = 0;
          for (const i of free) if (Math.round(s[i * 4 + 3]) === tag) n++;
          peak = Math.max(peak, n / free.length);
        }
        peaks.push(Math.round(peak * 1000) / 10);
        world.load(saved);
      }
      world.dispose();
      lines.push({ age, grown, released, seed, peaks });
    }
  return lines;
};

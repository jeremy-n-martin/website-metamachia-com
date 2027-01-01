// Essai dans un vrai Chrome, sans fenêtre : `npm run smoke`, après `npm run build`.
// Les tests de `test/` ne voient que la version processeur du monde ; ici, on vérifie que
// la version carte graphique suit les mêmes règles et que la page enchaîne les réveils.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import assert from "node:assert/strict";

const CHROME = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));
if (!CHROME)
  throw Error("Chrome introuvable. Indiquez son chemin dans CHROME.");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer((request, response) => {
  const path = normalize(new URL(request.url, "http://x").pathname),
    file = join(
      ".",
      path.endsWith("\\") || path.endsWith("/") ? path + "index.html" : path,
    );
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, {
    "content-type": TYPES[extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const site = `http://127.0.0.1:${server.address().port}/`,
  profile = mkdtempSync(join(tmpdir(), "metamachia-")),
  chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--window-size=1280,720",
      "--enable-unsafe-swiftshader",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  ),
  pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
let failed = false;
try {
  const port = await new Promise((ok, no) => {
    let text = "";
    chrome.stderr.on("data", (d) => {
      const found = (text += d).match(/ws:\/\/127\.0\.0\.1:(\d+)/);
      if (found) ok(found[1]);
    });
    chrome.on("exit", () => no(Error("Chrome s'est arrêté.")));
  });
  const page = (
      await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    ).find((p) => p.type === "page"),
    socket = new WebSocket(page.webSocketDebuggerUrl),
    waiting = new Map(),
    errors = [];
  await new Promise((ok) => (socket.onopen = ok));
  let id = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) waiting.get(m.id)(m);
    else if (m.method === "Runtime.exceptionThrown")
      errors.push(m.params.exceptionDetails.exception?.description);
  };
  const send = (method, params = {}) =>
    new Promise((ok) => {
      waiting.set(++id, ok);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const js = async (expression) => {
    const { result } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails)
      throw Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  /** Attend que `expression` donne une valeur vraie : une machine lente prend son temps. */
  const until = async (expression, seconds = 40) => {
    for (let k = 0; k < seconds * 5; k++) {
      const value = await js(expression);
      if (value) return value;
      await pause(200);
    }
    return null;
  };
  const check = (name, ok, seen) => {
    console.log(ok ? "✔" : "✖", name, ok ? "" : JSON.stringify(seen));
    failed ||= !ok;
  };
  await send("Runtime.enable");
  await send("Page.navigate", { url: site });
  await pause(4000);

  // Plusieurs semis de suite sur le même monde, et leurs familles.
  const sown = await js(`(async () => {
    const load = (n) => import("/assets/js/" + n + ".js"),
      { createGpuWorld } = await load("world-gpu"),
      { createCpuWorld, DEFAULTS, SOWN } = await load("world"),
      wall = new Uint8Array(64 * 48), out = [];
    for (let x = 0; x < 64; x++) wall[20 * 64 + x] = 255;
    const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 48 });
    for (const world of [createGpuWorld(canvas, 64, 48, wall, 5), createCpuWorld(64, 48, wall, 5)]) {
      for (let k = 0; k < 20; k++) world.step(DEFAULTS);
      for (const tag of [1, 2, 3]) {
        world.drop(world.pick([[3, 3]]), 12 + 14 * tag, 35, 4, tag);
        const marked = world.states().filter((v, i) => i % 4 === 3 && v === tag).length;
        let counted = -1, family = -1;
        world.count(tag, (n) => (counted = n));
        world.families((ids) => (family = ids.filter((v) => v === SOWN + tag).length));
        for (let k = 0; k < 200 && family < 0; k++) { world.draw(0); await new Promise((f) => setTimeout(f, 5)); }
        out.push([world.kind, tag, marked, counted, family]);
      }
      world.dispose();
    }
    return out;
  })()`);
  check(
    "chaque semis est marqué, compté, et fonde sa famille",
    sown.length === 6 &&
      sown.every(([, , a, b, c]) => a > 40 && a < 60 && a === b && b === c),
    sown,
  );

  const copies = [];
  for (let k = 0; k < 3; k++) {
    await js("document.getElementById('wake').click()");
    await pause(400);
    copies.push(
      await js(
        "document.getElementById('share').innerText + ' ' + document.getElementById('shareText').innerText",
      ),
    );
  }
  check(
    "trois réveils de suite sont suivis",
    copies.every((c) => /copies/.test(c)),
    copies,
  );

  await js("document.getElementById('train').click()");
  await until("!document.getElementById('assault').hidden");
  await js("document.getElementById('assault').click()");
  const siege = await until("document.getElementById('sieges').innerText");
  check(
    "l'attaquant entraîné entre au tableau",
    /[1-9]\d*\s%/.test(siege),
    siege,
  );

  await js("document.getElementById('families').click()");
  const families = await until(
    "(n => n < 500 && n)(Number(document.getElementById('kinCount').innerText.replace(/\\D/g, '')))",
  );
  check("les familles ont fondu", families > 0, families);

  // Un lien reçu : la guerre commence seule, et finit sur un score qui fait 100.
  await send("Page.navigate", {
    url: `${site}en/#guerre=Zo%C3%A9&contre=Max&score=18`,
  });
  await pause(1500);
  await js("document.getElementById('speed').click()");
  const war = await until(
    "!document.getElementById('rematch2').hidden && ['warA', 'warB', 'nameA', 'nameB', 'warText', 'warRule'].map(id => document.getElementById(id).innerText)",
    90,
  );
  check(
    "une guerre de prénoms va à son terme",
    war &&
      parseInt(war[0]) + parseInt(war[1]) === 100 &&
      war[2] === "Zoé" &&
      war[5].includes("18%"),
    war,
  );
  await js("document.getElementById('warQuit').click()");
  await pause(500);
  const peace = await js(
    "[document.getElementById('hint').hidden, document.getElementById('acts').hidden, location.hash].join()",
  );
  check("on en sort par « Quitter »", peace === "false,false,", peace);

  await send("Page.navigate", { url: `${site}en/etude/` });
  await pause(1500);
  const charts = await until("document.querySelectorAll('.chart svg').length");
  check("l'étude dessine ses figures", charts === 5, charts);
  check("aucune erreur JavaScript", !errors.length, errors);
  assert.ok(!failed, "Un essai a échoué.");
} finally {
  const gone = new Promise((ok) => chrome.on("exit", ok));
  chrome.kill();
  server.close();
  await Promise.race([gone, pause(4000)]);
  try {
    rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 300,
    });
  } catch {
    // Chrome tient parfois un fichier un instant de trop ; le dossier est temporaire.
  }
}
process.exit(failed ? 1 : 0);

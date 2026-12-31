// L'image montrée quand on partage un lien : un vrai monde, arrêté en pleine guerre.
// node scripts/share-image.mjs [graine] [générations]   (Chrome requis, dev lancé)
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const seed = Number(process.argv[2] ?? 13),
  steps = Number(process.argv[3] ?? 900),
  out = process.argv[4] ?? "assets/partage.png",
  site = process.env.SITE ?? "http://127.0.0.1:8787",
  chrome =
    process.env.CHROME ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  profile = await mkdtemp(join(tmpdir(), "partage-"));
const browser = spawn(chrome, [
  "--headless=new",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "about:blank",
]);
try {
  let page;
  for (let k = 0; k < 150 && !page; k++) {
    await new Promise((r) => setTimeout(r, 200));
    page = await readFile(join(profile, "DevToolsActivePort"), "utf8")
      .then((t) => fetch(`http://127.0.0.1:${t.split("\n")[0]}/json/list`))
      .then((r) => r.json())
      .then((l) => l.find((t) => t.type === "page"))
      .catch(() => null);
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const send = (method, params) =>
    new Promise((done, fail) => {
      const mine = ++id;
      ws.addEventListener("message", (e) => {
        const m = JSON.parse(e.data);
        if (m.id === mine)
          m.error ? fail(Error(m.error.message)) : done(m.result);
      });
      ws.send(JSON.stringify({ id: mine, method, params }));
    });
  await send("Page.navigate", { url: `${site}/vide` });
  await new Promise((r) => setTimeout(r, 500));
  const { result, exceptionDetails } = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const [{ carve }, { createGpuWorld }, { DEFAULTS }] = await Promise.all(
        ["lettering", "world-gpu", "world"].map((n) => import("/assets/js/" + n + ".js")));
      const w = 300, h = 158, wall = new Uint8Array(w * h);
      carve(wall, w, h, ["METAMACHIA"], 15, 60, w - 30);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const world = createGpuWorld(c, w, h, wall, ${seed});
      for (let k = 0; k < ${steps}; k++) {
        world.step(DEFAULTS);
        if (k % 30 === 0) await new Promise((r) => setTimeout(r));
      }
      world.draw(0);
      const big = document.createElement("canvas");
      big.width = 1200; big.height = 630;
      const x = big.getContext("2d");
      x.imageSmoothingEnabled = false;
      x.drawImage(c, 0, 0, 1200, 632);
      return big.toDataURL("image/png");
    })()`,
  });
  if (exceptionDetails) throw Error(JSON.stringify(exceptionDetails));
  await writeFile(out, Buffer.from(result.value.split(",")[1], "base64"));
  ws.close();
} finally {
  browser.kill();
}

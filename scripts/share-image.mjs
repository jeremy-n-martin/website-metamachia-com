// Les images montrées quand on partage un lien, et l'icône : une vraie population.
// node scripts/share-image.mjs [graine] [générations]   (Chrome requis, dev lancé)
import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const seed = Number(process.argv[2] ?? 13),
  steps = Number(process.argv[3] ?? 2400),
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
  const js = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression,
    });
    if (exceptionDetails) throw Error(JSON.stringify(exceptionDetails));
    return result.value;
  };
  const shoot = async (width, height, body, file) => {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await js(`(async () => {
      document.head.innerHTML = '<link rel="stylesheet" href="/assets/site.css">';
      document.body.innerHTML = ${JSON.stringify(body)};
      await new Promise((ok) => (document.querySelector("link").onload = ok));
      await document.fonts.load("700 40px Archivo");
      document.querySelector("#field")?.replaceWith(window.field);
      await new Promise((ok) => setTimeout(ok, 200));
    })()`);
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(file, Buffer.from(data, "base64"));
  };
  await send("Page.navigate", { url: `${site}/vide` });
  await new Promise((r) => setTimeout(r, 500));
  await js(`(async () => {
    const [{ createGpuWorld }, { DEFAULTS }] = await Promise.all(
      ["world-gpu", "world"].map((n) => import("/assets/js/" + n + ".js")));
    const n = 210, c = document.createElement("canvas");
    c.width = c.height = n;
    const world = createGpuWorld(c, n, n, new Uint8Array(n * n), ${seed});
    for (let k = 0; k < ${steps}; k++) {
      world.step(DEFAULTS);
      if (k % 30 === 0) await new Promise((r) => setTimeout(r));
    }
    world.draw();
    window.field = Object.assign(new Image(), { src: c.toDataURL() });
    window.field.style.cssText = "width:630px;height:630px;image-rendering:pixelated";
  })()`);
  for (const [file, title, text] of [
    [
      "assets/partage.png",
      "Faut-il s’entraîner contre ses ancêtres\u00a0?",
      "Oubli et cycles dans des populations de réseaux de neurones en compétition",
    ],
    [
      "assets/partage-en.png",
      "Should you train against your ancestors?",
      "Forgetting and cycles in competing populations of neural networks",
    ],
  ])
    await shoot(
      1200,
      630,
      `<div style="display:flex;height:630px;overflow:hidden"><div style="width:570px;padding:52px 44px 48px 52px;display:flex;flex-direction:column"><p style="font:700 26px Archivo">Metamachia</p><h1 style="font-size:56px;line-height:1.08;margin-top:auto">${title}</h1><p style="font-size:26px;line-height:1.35;color:#59616c;margin-top:22px">${text}</p></div><i id="field"></i></div>`,
      file,
    );
  await shoot(
    180,
    180,
    (await readFile("favicon.svg", "utf8"))
      .replace("<svg ", '<svg width="180" height="180" ')
      .replace('rx="4" ', ""),
    "assets/icone.png",
  );
  ws.close();
} finally {
  browser.kill();
}

import { createHash } from "node:crypto";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

// A shared content fingerprint prevents mixed versions of the browser's modules.
const root = "assets/js";
// Un module supprimé de src/ ne laisse pas sa version compilée derrière lui.
const sources = await readdir("src", { recursive: true });
for (const n of await readdir(root, { recursive: true }))
  if (n.endsWith(".js") && !sources.includes(n.replace(/\.js$/, ".ts")))
    await rm(join(root, n));
const names = (await readdir(root, { recursive: true }))
  .filter((n) => n.endsWith(".js"))
  .map((n) => n.replaceAll("\\", "/"))
  .sort();
const files = await Promise.all(
  names.map(async (name) => ({
    name,
    text: (await readFile(join(root, name), "utf8"))
      .replace(/\r\n/g, "\n")
      .replace(/\.js\?v=[a-f0-9]+/g, ".js"),
  })),
);
const hash = createHash("sha256")
  .update(files.map((f) => f.name + "\n" + f.text).join("\n"))
  .digest("hex")
  .slice(0, 12);
for (const file of files) {
  const stamped = file.text.replace(
    /(from\s+["']\.[^"']+\.js)(["'])/g,
    `$1?v=${hash}$2`,
  );
  await writeFile(join(root, file.name), stamped);
}
const cssHash = createHash("sha256")
  .update((await readFile("assets/site.css", "utf8")).replace(/\r\n/g, "\n"))
  .digest("hex")
  .slice(0, 12);
for (const page of ["index.html", "etude/index.html"]) {
  const html = (await readFile(page, "utf8"))
    .replace(/\r\n/g, "\n")
    .replace(
      /assets\/js\/([\w-]+)\.js(?:\?v=[^"']+)?/g,
      `assets/js/$1.js?v=${hash}`,
    )
    .replace(
      /assets\/site\.css(?:\?v=[^"']+)?/g,
      `assets/site.css?v=${cssHash}`,
    );
  await writeFile(page, html);
}

import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const html = await readFile("index.html", "utf8");

test("GitHub Pages garde son domaine et trouve tous les fichiers", async () => {
  assert.equal((await readFile("CNAME", "utf8")).trim(), "metamachia.com");
  await access(".nojekyll");
  for (const [, path] of html.matchAll(
    /(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g,
  ))
    if (!path.startsWith("http")) await access(path);
});

test("tous les modules portent la même empreinte que la page", async () => {
  const stamp = html.match(/main\.js\?v=([a-f0-9]{12})"/)?.[1];
  assert.ok(stamp);
  for (const name of await readdir("assets/js")) {
    const file = join("assets/js", name),
      source = await readFile(file, "utf8");
    for (const [, path, v] of source.matchAll(
      /from\s+["'](\.[^"'?]+)(?:\?v=([^"']+))?["']/g,
    )) {
      await access(resolve(dirname(file), path));
      assert.equal(v, stamp);
    }
  }
});

test("chaque élément demandé par le code existe dans la page", async () => {
  for (const name of ["main.ts", "play.ts", "doubles.ts"]) {
    const source = await readFile(join("src", name), "utf8");
    for (const [, id] of source.matchAll(/\$(?:<\w+>)?\("(\w+)"\)/g))
      assert.ok(html.includes(`id="${id}"`), `${name} : #${id}`);
  }
});

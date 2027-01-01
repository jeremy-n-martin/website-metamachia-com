import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const html = await readFile("index.html", "utf8");
const pages = [
  "index.html",
  "en/index.html",
  "etude/index.html",
  "en/etude/index.html",
];

test("GitHub Pages garde son domaine et trouve tous les fichiers", async () => {
  assert.equal((await readFile("CNAME", "utf8")).trim(), "metamachia.com");
  await access(".nojekyll");
  for (const page of pages)
    for (const [, path] of (await readFile(page, "utf8")).matchAll(
      /(?:src|href)="([^"?#]+)(?:[?#][^"]*)?"/g,
    ))
      if (!path.startsWith("http")) await access(join(dirname(page), path));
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
  for (const name of ["main.ts", "figures.ts"]) {
    const source = await readFile(join("src", name), "utf8");
    for (const [, id] of source.matchAll(/\$(?:<\w+>)?\("(\w+)"\)/g))
      assert.ok(html.includes(`id="${id}"`), `${name} : #${id}`);
  }
});

test("l'ancienne adresse de l'étude renvoie à la page d'accueil", async () => {
  for (const page of ["etude/index.html", "en/etude/index.html"])
    assert.match(
      await readFile(page, "utf8"),
      /refresh" content="0; url=\.\.\/"/,
    );
});

test("la page anglaise est complète et renvoie à la française", async () => {
  const en = await readFile("en/index.html", "utf8"),
    ids = (s: string) => [...s.matchAll(/ id="(\w+)"/g)].map((m) => m[1]);
  assert.match(en, /<html lang="en">/);
  assert.match(en, /id="lang" href="\.\.\/" hreflang="fr" lang="fr">Français/);
  assert.match(en, /rel="canonical" href="https:\/\/metamachia\.com\/en\/"/);
  assert.deepEqual(ids(en), ids(html));
  assert.doesNotMatch(en.replace(/lang="fr"|Français/g, ""), /[àéèêùç]/);
});

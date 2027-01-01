// Fabrique les pages anglaises à partir des françaises. Le texte est repris morceau
// par morceau : une phrase sans traduction arrête la construction, et les deux
// langues ne peuvent pas diverger.
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { EN, SAME } from "./english-text.mjs";

const PAGES = ["index.html"];
// `&#8288;` empêche Safari de couper une ligne après un trait d'union.
const flat = (s) =>
  s
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/&#8288;/g, "")
    .replace(/[ \n\r\t]+/g, " ");
const missing = [],
  used = new Set();

function translate(raw) {
  const text = flat(raw),
    key = text.trim();
  // Un nombre seul : virgule et espace avant « % » à la française.
  if (!/\p{L}/u.test(key))
    return raw.replace(/(\d),(\d)/g, "$1.$2").replace(/(\d)&nbsp;%/g, "$1%");
  if (SAME.includes(key)) return raw;
  if (!(key in EN)) {
    missing.push(key);
    return raw;
  }
  used.add(key);
  const [, before, after] = raw.match(
    /^((?:\s|&nbsp;)*)[\s\S]*?((?:\s|&nbsp;)*)$/,
  );
  return before + EN[key].replace(/\u00a0/g, "&nbsp;") + after;
}

for (const page of PAGES) {
  if (
    !(await access(page).then(
      () => true,
      () => false,
    ))
  )
    continue;
  const html = (await readFile(page, "utf8")).replace(/\r\n/g, "\n");
  let code = false;
  const out = html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (!part.startsWith("<")) return code ? part : translate(part);
      if (/^<\/?(script|style|math)\b/.test(part))
        code = !part.startsWith("</");
      return (
        part
          .replace(
            /((?:aria-label|content)=")([^"]*)"/g,
            (whole, start, value) =>
              /^(https?:|width=|#|\d|website|summary_)/.test(value)
                ? whole
                : `${start}${translate(value)}"`,
          )
          // Un dossier de plus à remonter, sauf d'une page à l'autre dans la même langue.
          .replace(
            /((?:href|src)=")(?=(?:\.\.\/)*(?:assets|en|favicon))/g,
            "$1../",
          )
          // Le lien de langue ramène à la page française.
          .replace(/(href="(?:\.\.\/)+)en\//, "$1")
          .replace(/hreflang="en" lang="en"/, `hreflang="fr" lang="fr"`)
      );
    })
    .join("")
    .replace("partage.png", "partage-en.png")
    .replace('<html lang="fr">', '<html lang="en">')
    .replace(
      /(rel="canonical" href|property="og:url" content)="https:\/\/metamachia\.com\//g,
      '$1="https://metamachia.com/en/',
    );
  const to = join("en", page);
  await mkdir(dirname(to), { recursive: true });
  await writeFile(to, out);
}
if (missing.length) {
  console.error(
    "Sans traduction anglaise :\n" + missing.map((m) => "- " + m).join("\n"),
  );
  process.exit(1);
}
const idle = Object.keys(EN).filter((k) => !used.has(k));
if (idle.length)
  console.warn(
    "Traductions qui ne servent plus :\n" +
      idle.map((m) => "- " + m).join("\n"),
  );

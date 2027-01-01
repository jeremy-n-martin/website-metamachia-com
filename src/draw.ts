// De quoi dessiner une figure en SVG, à la taille réelle de l'écran.
export const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

export const INK = "#15181d",
  SOFT = "#59616c",
  LINE = "#dfe2e7",
  PAST = "#1f4e9e",
  FAR = "#b35c00";

type Attributes = Record<string, string | number>;
export function draw(
  into: Element,
  tag: string,
  attributes: Attributes,
  text?: string,
) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v));
  if (text) e.textContent = text;
  into.append(e);
  return e;
}

/** Une figure neuve à la largeur de sa boîte : le texte garde sa taille. */
export function sheet(box: HTMLElement, height: number, label: string) {
  box.querySelector("svg")?.remove();
  const width = box.clientWidth,
    svg = draw(box, "svg", {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": label,
    }) as SVGSVGElement;
  box.prepend(svg);
  return { svg, width };
}

/** La bulle d'une figure, avec un titre et des lignes. */
export function tip(box: HTMLElement) {
  let p = box.querySelector<HTMLElement>(".tip")!;
  if (!p) {
    p = document.createElement("p");
    p.className = "tip";
    p.hidden = true;
    box.append(p);
  }
  return {
    hide: () => (p.hidden = true),
    show(x: number, y: number, title: string, lines: string[] = []) {
      const b = document.createElement("strong");
      b.textContent = title;
      p.replaceChildren(
        b,
        ...lines.flatMap((l) => [document.createElement("br"), l]),
      );
      p.hidden = false;
      p.style.left = `${Math.max(0, Math.min(box.clientWidth - p.offsetWidth, x + 14))}px`;
      p.style.top = `${y + 14}px`;
    },
  };
}

type Mix = [number, number, number];
const LOSE: Mix = [33, 84, 166],
  EVEN: Mix = [240, 241, 243],
  WIN: Mix = [178, 58, 36];
/** Bleu sous l'égalité, rouge au-dessus ; `v` de −1 à 1, pleine couleur à `full`. */
export function balance(v: number, full: number) {
  const k = Math.min(1, Math.abs(v) / full),
    to = v < 0 ? LOSE : WIN;
  return `rgb(${EVEN.map((c, i) => Math.round(c + (to[i] - c) * k)).join(" ")})`;
}

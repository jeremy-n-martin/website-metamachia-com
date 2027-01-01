// La roue des couleurs : la couleur d'une cellule est la direction de ses coups.
// Douze teintes de clarté et de saturation voisines (OKLCH) : aucune direction ne paraît
// plus importante qu'une autre. La même roue sert dans le shader et dans la légende.
export type Rgb = [number, number, number];

const TAU = 2 * Math.PI;

/** OKLCH vers sRGB. */
function oklch(l: number, c: number, hue: number): Rgb {
  const a = c * Math.cos(hue),
    b = c * Math.sin(hue),
    [x, y, z] = [
      l + 0.3963377774 * a + 0.2158037573 * b,
      l - 0.1055613458 * a - 0.0638541728 * b,
      l - 0.0894841775 * a - 1.291485548 * b,
    ].map((v) => v ** 3);
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((v) => {
    const u = Math.min(1, Math.max(0, v));
    return u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055;
  }) as Rgb;
}

const STOPS = 12;
/** La clarté varie doucement : les directions opposées restent distinctes sans la teinte. */
export const WHEEL: Rgb[] = Array.from({ length: STOPS }, (_, i) => {
  const h = (i / STOPS) * TAU;
  return oklch(0.68 + 0.13 * Math.cos(h - 1.75), 0.125, h + 0.45);
});

export function wheel(angle: number): Rgb {
  const u = ((((angle / TAU) % 1) + 1) % 1) * STOPS,
    i = Math.floor(u) % STOPS,
    a = WHEEL[i],
    b = WHEEL[(i + 1) % STOPS];
  return [0, 1, 2].map(
    (k) => a[k] + (b[k] - a[k]) * (u - Math.floor(u)),
  ) as Rgb;
}

export const css = (c: Rgb, alpha = 1) =>
  `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${alpha})`;

/** Couleur d'une lignée. Des numéros proches donnent des couleurs éloignées. */
const lineage = (id: number): Rgb => {
  const part = (k: number) => (id * k) % 1,
    c = wheel(part(0.61803) * TAU),
    k = 0.62 + 0.38 * part(0.75488);
  return c.map((v) => v * k) as Rgb;
};
export const cellColor = (x: number, y: number): Rgb => wheel(Math.atan2(y, x));
export const familyColor = lineage;

const vec = (c: Rgb) => `vec3(${c.map((v) => v.toFixed(4)).join(",")})`;
/** Les mêmes calculs, pour la carte graphique. */
export const PALETTE_GLSL = `
const vec3 C[${STOPS}] = vec3[${STOPS}](${WHEEL.map(vec).join(",")});
vec3 wheel(float a){ float t = fract(a/6.2831853)*${STOPS}.; int i = int(t)%${STOPS}; return mix(C[i], C[(i+1)%${STOPS}], fract(t)); }
vec3 cellColor(vec4 s){ return wheel(atan(s.y, s.x)); }
vec3 familyColor(float id){ return wheel(fract(id*.61803)*6.2831853)*(.62+.38*fract(id*.75488)); }`;

// La roue des couleurs : la couleur d'une case est la direction de ses coups.
// La même roue sert dans le shader, la légende et le duel jouable.
export type Rgb = [number, number, number];

export const INK: Rgb = [0.082, 0.059, 0.122];
export const WHEEL: Rgb[] = [
  [1, 0.27, 0.13],
  [1, 0.72, 0],
  [0.62, 0.87, 0.16],
  [0, 0.7, 0.6],
  [0.22, 0.25, 1],
  [0.95, 0.18, 0.62],
];

export function wheel(angle: number): Rgb {
  const n = WHEEL.length,
    t = ((((angle / (2 * Math.PI)) % 1) + 1) % 1) * n,
    i = Math.floor(t) % n,
    x = Math.min(1, Math.max(0, (t - Math.floor(t) - 0.2) / 0.6)),
    s = x * x * (3 - 2 * x),
    a = WHEEL[i],
    b = WHEEL[(i + 1) % n];
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * s) as Rgb;
}

export const css = (c: Rgb, alpha = 1) =>
  `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${alpha})`;

/** Couleur d'une case, à partir de son état. Même calcul que le shader d'affichage. */
export function cellColor(
  x: number,
  y: number,
  heat: number,
  focus: number,
): Rgb {
  const c = wheel(Math.atan2(y, x)),
    m = Math.min(1, Math.hypot(x, y) / 0.75),
    k = 0.6 + 0.4 * m * m * (3 - 2 * m);
  return c.map((v, i) => {
    let o = INK[i] + (v - INK[i]) * k;
    if (focus < 0) o = o + (INK[i] - o) * 0.3;
    if (focus > 0) o = o + (1 - o) * 0.25;
    return Math.min(1, o + 0.2 * heat * heat);
  }) as Rgb;
}

/** Couleur d'une famille. Des numéros proches donnent des couleurs éloignées. */
export function familyColor(id: number, heat = 0): Rgb {
  const part = (k: number) => (id * k) % 1,
    hue = part(0.61803) * 6,
    pale = part(0.32471) < 0.3 ? 0.5 : 0.08,
    dark = part(0.75488) < 0.35 ? 0.66 : 1;
  return [0, 4, 2].map((shift) => {
    const v = Math.min(1, Math.max(0, Math.abs(((hue + shift) % 6) - 3) - 1));
    return Math.min(1, (pale + (1 - pale) * v) * dark + 0.2 * heat * heat);
  }) as Rgb;
}

/**
 * Les deux camps d'une guerre de prénoms : des couleurs chaudes contre des froides. Pour
 * chacun, les deux bouts de son dégradé, puis le fond sur lequel son prénom s'écrit.
 */
export const CAMP: [Rgb, Rgb, Rgb][] = [
  [
    [1, 0.1, 0.36],
    [1, 0.76, 0],
    [0.62, 0, 0.24],
  ],
  [
    [0.24, 0.16, 1],
    [0, 0.88, 0.8],
    [0.1, 0.05, 0.62],
  ],
];

/**
 * Couleur d'une case dans une guerre de prénoms. `kind` : 0 et 1 pour le premier camp, 2 et
 * 3 pour le second ; les impairs descendent d'une lettre. `contrast` fond les autres dans leur camp.
 */
export function campColor(
  x: number,
  y: number,
  heat: number,
  kind: number,
  contrast: number,
): Rgb {
  const [a, b, deep] = CAMP[kind >> 1],
    m = 0.5 + 0.5 * Math.cos(Math.atan2(y, x) - 0.9);
  return a.map((v, i) => {
    const o = v + (b[i] - v) * m,
      base = kind & 1 ? 1 : deep[i],
      near = (kind & 1 ? 0.25 : 0.85) * contrast;
    return Math.min(1, o + (base - o) * near + 0.16 * heat * heat);
  }) as Rgb;
}

const vec = (c: Rgb) => `vec3(${c.map((v) => v.toFixed(3)).join(",")})`;
export const PALETTE_GLSL = `
const vec3 INK = ${vec(INK)};
const vec3 C[6] = vec3[6](${WHEEL.map(vec).join(",")});
vec3 wheel(float a){ float t = fract(a/6.2831853)*6.; int i = int(t)%6; return mix(C[i], C[(i+1)%6], smoothstep(.2,.8,fract(t))); }
vec3 cellColor(vec4 s, float focus){
  vec3 o = mix(INK, wheel(atan(s.y, s.x)), .6+.4*smoothstep(0.,.75,length(s.xy)));
  if(focus < 0.) o = mix(o, INK, .3);
  if(focus > 0.) o = mix(o, vec3(1.), .25);
  return min(o + .2*s.z*s.z, 1.); }
vec3 campColor(vec4 s, float kind, float contrast){
  float m = .5+.5*cos(atan(s.y, s.x)-.9);
  vec3 o = kind < 1.5 ? mix(${vec(CAMP[0][0])}, ${vec(CAMP[0][1])}, m) : mix(${vec(CAMP[1][0])}, ${vec(CAMP[1][1])}, m);
  o = mod(kind, 2.) > .5 ? mix(o, vec3(1.), .25*contrast) : mix(o, kind < 1.5 ? ${vec(CAMP[0][2])} : ${vec(CAMP[1][2])}, .85*contrast);
  return min(o + .16*s.z*s.z, 1.); }
vec3 familyColor(float id, float heat){
  float hue = fract(id*.61803)*6., pale = fract(id*.32471) < .3 ? .5 : .08, dark = fract(id*.75488) < .35 ? .66 : 1.;
  vec3 v = clamp(abs(mod(hue+vec3(0.,4.,2.), 6.)-3.)-1., 0., 1.);
  return min((pale+(1.-pale)*v)*dark + .2*heat*heat, 1.); }`;

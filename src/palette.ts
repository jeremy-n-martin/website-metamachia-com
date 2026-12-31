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
    if (focus < 0) o = o + (INK[i] - o) * 0.72;
    if (focus > 0) o = o + (1 - o) * 0.25;
    return Math.min(1, o + 0.2 * heat * heat);
  }) as Rgb;
}

const vec = (c: Rgb) => `vec3(${c.map((v) => v.toFixed(3)).join(",")})`;
export const PALETTE_GLSL = `
const vec3 INK = ${vec(INK)};
const vec3 C[6] = vec3[6](${WHEEL.map(vec).join(",")});
vec3 wheel(float a){ float t = fract(a/6.2831853)*6.; int i = int(t)%6; return mix(C[i], C[(i+1)%6], smoothstep(.2,.8,fract(t))); }
vec3 cellColor(vec4 s, float focus){
  vec3 o = mix(INK, wheel(atan(s.y, s.x)), .6+.4*smoothstep(0.,.75,length(s.xy)));
  if(focus < 0.) o = mix(o, INK, .72);
  if(focus > 0.) o = mix(o, vec3(1.), .25);
  return min(o + .2*s.z*s.z, 1.); }`;

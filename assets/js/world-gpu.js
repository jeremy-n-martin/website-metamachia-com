// Le monde sur carte graphique : une grille où chaque case est un réseau de
// neurones. À chaque pas, chaque case est défiée par une autre et peut être conquise.
import { SIDE, STRIDE, TEXELS, LIMIT, RIVALS, SPREAD } from "./duel.js?v=6d8f7c0de9d6";
import { PALETTE_GLSL } from "./palette.js?v=6d8f7c0de9d6";
import { CAMPS, SOWN } from "./world.js?v=6d8f7c0de9d6";
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;`;
const QUAD = `${HEAD}
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0.,1.); }`;
const RAND = `
uvec4 pcg(uvec4 v){ v = v*1664525u+1013904223u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z;
  v ^= v>>16u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; return v; }
vec4 rnd(uvec4 v){ return vec4(pcg(v)>>8u)/16777216.; }`;
const FIGHT = `${HEAD}
uniform sampler2D uGenome, uState, uWall; uniform ivec2 uSize; uniform uvec2 uSeed;
uniform float uReach, uMargin, uStrangers; uniform int uRounds;
layout(location=0) out vec4 oSource; layout(location=1) out vec4 oState;
${RAND}
vec4 A[${TEXELS}]; vec4 B[${TEXELS}];
vec4 unit(vec4 v){ return vec4(v.xy/(length(v.xy)+1e-6), v.zw/(length(v.zw)+1e-6)); }
vec4 thinkA(vec2 o, vec4 s){ vec4 h = tanh(A[0]*o.x+A[1]*o.y+A[2]*s.x+A[3]*s.y+A[4]*s.z+A[5]*s.w+A[6]);
  return unit(A[7]*h.x+A[8]*h.y+A[9]*h.z+A[10]*h.w+A[11]); }
vec4 thinkB(vec2 o, vec4 s){ vec4 h = tanh(B[0]*o.x+B[1]*o.y+B[2]*s.x+B[3]*s.y+B[4]*s.z+B[5]*s.w+B[6]);
  return unit(B[7]*h.x+B[8]*h.y+B[9]*h.z+B[10]*h.w+B[11]); }
void main(){
  ivec2 me = ivec2(gl_FragCoord.xy);
  vec4 old = texelFetch(uState, me, 0);
  oSource = vec4(me, 0., 0.); oState = old;
  if(texelFetch(uWall, me, 0).r > .5) return;
  for(int k=0;k<${TEXELS};k++) B[k] = texelFetch(uGenome, me*${SIDE}+ivec2(k%${SIDE}, k/${SIDE}), 0);
  vec4 open = unit(B[12]); vec2 mine = vec2(0.); float best = 0., push = 0.; vec4 src = oSource, next = old;
  for(int c=0;c<${RIVALS};c++){
    vec4 r = rnd(uvec4(uvec2(me), uSeed.x+uint(c)*2654435761u, uSeed.y));
    int d = c > 3 ? c+1 : c; float far = 1. + floor(r.x*uReach);
    ivec2 it = ((me + ivec2(d%3-1, d/3-1)*int(far)) % uSize + uSize) % uSize;
    // Une étrangère pèse dans la chute de la case, mais ne peut pas s'y copier.
    bool stranger = r.y < uStrangers;
    if(stranger){ it = ivec2(r.zw*vec2(uSize));
      // Un tirage tombé dans un mur est refait : sinon, il y en aurait trop peu.
      for(int k=1;k<10 && texelFetch(uWall, it, 0).r > .5;k++)
        it = ivec2(rnd(uvec4(uvec2(me)+uint(k)*7919u, uSeed.x+uint(c)*2654435761u, uSeed.y)).zw*vec2(uSize)); }
    if(texelFetch(uWall, it, 0).r > .5) continue;
    for(int k=0;k<${TEXELS};k++) A[k] = texelFetch(uGenome, it*${SIDE}+ivec2(k%${SIDE}, k/${SIDE}), 0);
    vec4 a = unit(A[12]), b = open;
    float s = a.x*b.y-a.y*b.x; vec2 ma = a.xy, mb = b.xy;
    for(int k=1;k<uRounds;k++){ vec4 na = thinkA(b.xy,a), nb = thinkB(a.xy,b); a = na; b = nb;
      s += a.x*b.y-a.y*b.x; ma += a.xy; mb += b.xy; }
    s /= float(uRounds);
    push += s; mine += mb/float(uRounds*${RIVALS});
    if(!stranger && s > best){ best = s; src = vec4(it, 1., s); next = vec4(ma/float(uRounds), 1., texelFetch(uState, it, 0).w); }
  }
  if(best > 0. && push > uMargin*float(${RIVALS})){ oSource = src; oState = next; }
  else oState = vec4(mix(old.xy, mine, .2), old.z*.93, old.w);
}`;
const COPY = `${HEAD}
uniform sampler2D uGenome, uSource; uniform uvec2 uSeed; uniform float uRate, uStrength;
layout(location=0) out vec4 o;
${RAND}
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), me = p/${SIDE}, q = p%${SIDE};
  vec4 src = texelFetch(uSource, me, 0);
  o = texelFetch(uGenome, ivec2(src.xy)*${SIDE}+q, 0);
  if(src.z > .5){
    vec4 hit = rnd(uvec4(uvec2(p), uSeed)), u = rnd(uvec4(uvec2(p)+7919u, uSeed)), v = rnd(uvec4(uvec2(p)+104729u, uSeed));
    vec4 n = sqrt(-2.*log(1.-u))*cos(6.2831853*v);
    o = clamp(o + n*uStrength*vec4(lessThan(hit, vec4(uRate))), -${LIMIT}., ${LIMIT}.);
  }
}`;
/** Au premier jour, chaque case fonde sa famille ; ensuite, on hérite de celle du vainqueur. */
const FOUND = `${HEAD}
uniform ivec2 uSize; layout(location=0) out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); o = vec4(float(p.y*uSize.x+p.x+1)); }`;
const INHERIT = `${HEAD}
uniform sampler2D uFamily, uSource; layout(location=0) out vec4 o;
void main(){ o = texelFetch(uFamily, ivec2(texelFetch(uSource, ivec2(gl_FragCoord.xy), 0).xy), 0); }`;
const SEED = `${HEAD}
uniform uvec2 uSeed; uniform float uInit; layout(location=0) out vec4 o;
${RAND}
void main(){ uvec2 p = uvec2(gl_FragCoord.xy);
  vec4 u = rnd(uvec4(p, uSeed)), v = rnd(uvec4(p+7919u, uSeed));
  o = sqrt(-2.*log(1.-u))*cos(6.2831853*v)*uInit; }`;
const PICK = `${HEAD}
uniform sampler2D uGenome; uniform ivec2 uCells[64]; layout(location=0) out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); o = texelFetch(uGenome, uCells[p.y]*${SIDE}+ivec2(p.x%${SIDE}, p.x/${SIDE}), 0); }`;
const DROP = `${HEAD}
uniform sampler2D uSeeds; uniform ivec2 uSize; uniform vec2 uAt; uniform float uRadius, uTag; uniform int uScale, uCount; uniform bool uFounder;
uniform uvec2 uSeed; layout(location=0) out vec4 o;
${RAND}
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), me = p/uScale, q = p%uScale;
  vec2 d = abs(vec2(me)+.5-uAt); d = min(d, vec2(uSize)-d);
  if(length(d) > uRadius) discard;
  if(uScale == 1){ o = uFounder ? vec4(${SOWN}.+uTag) : vec4(0.,0.,1.,uTag); return; }
  int k = int(rnd(uvec4(uvec2(me), uSeed)).x*float(uCount));
  o = texelFetch(uSeeds, ivec2(q.y*${SIDE}+q.x, k), 0); }`;
const SHOW = `${HEAD}
uniform sampler2D uState, uWall, uFamily; uniform ivec2 uSize; uniform vec2 uView; uniform float uTag, uCamps; uniform bool uFamilies;
layout(location=0) out vec4 o;
${PALETTE_GLSL}
void main(){
  ivec2 c = ivec2(vec2(gl_FragCoord.x, uView.y-gl_FragCoord.y)/uView*vec2(uSize));
  c = min(c, uSize-1);
  if(texelFetch(uWall, c, 0).r > .5){ o = vec4(INK,1.); return; }
  vec4 s = texelFetch(uState, c, 0);
  if(uFamilies){ o = vec4(familyColor(texelFetch(uFamily, c, 0).x, s.z), 1.); return; }
  if(uCamps > 0. && s.w > ${CAMPS}.-.5){ o = vec4(campColor(s, s.w-${CAMPS}., uCamps), 1.); return; }
  bool kin = uTag > 0. && abs(s.w-uTag) < .5;
  o = vec4(cellColor(s, uTag > 0. ? (kin ? 1. : -1.) : 0.), 1.);
  // Le bord d'une lignée est blanc : on la suit sans éteindre le reste du monde.
  if(kin) for(int k=0;k<4;k++){ ivec2 n = (c+ivec2(k%2*(k-2), (1-k%2)*(k-1))+uSize)%uSize;
    if(texelFetch(uWall, n, 0).r < .5 && abs(texelFetch(uState, n, 0).w-uTag) > .5) o = vec4(1.); }
}`;
/** Côté de l'image où l'on compte une lignée : chaque pixel compte un morceau du monde. */
const TALLY = 16;
const COUNT = `${HEAD}
uniform sampler2D uState, uWall; uniform ivec2 uSize; uniform float uTag, uUpTo; layout(location=0) out vec4 o;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), a = p*uSize/${TALLY}, b = (p+1)*uSize/${TALLY}; float n = 0.;
  for(int y=a.y;y<b.y;y++) for(int x=a.x;x<b.x;x++)
    if(texelFetch(uWall, ivec2(x,y), 0).r < .5){ float t = texelFetch(uState, ivec2(x,y), 0).w; if(t > uTag-.5 && t < uUpTo+.5) n++; }
  o = vec4(n); }`;
/** Le premier nombre de chaque pixel. Une boucle : `filter` est vingt fois plus lent. */
function firsts(pixels) {
    const out = new Float32Array(pixels.length / 4);
    for (let i = 0; i < out.length; i++)
        out[i] = pixels[i * 4];
    return out;
}
export function createGpuWorld(canvas, w, h, wall, seed) {
    const context = canvas.getContext("webgl2", {
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
    });
    if (!context || !context.getExtension("EXT_color_buffer_float"))
        return null;
    const gl = context;
    const shader = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
            throw Error(gl.getShaderInfoLog(s) ?? "shader");
        return s;
    };
    const vertex = shader(gl.VERTEX_SHADER, QUAD);
    const program = (src) => {
        const p = gl.createProgram();
        gl.attachShader(p, vertex);
        gl.attachShader(p, shader(gl.FRAGMENT_SHADER, src));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
            throw Error(gl.getProgramInfoLog(p) ?? "program");
        const at = new Map();
        const types = new Map();
        const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) {
            const u = gl.getActiveUniform(p, i);
            const name = u.name.replace("[0]", "");
            at.set(name, gl.getUniformLocation(p, u.name));
            types.set(name, u.type);
        }
        return { p, at, types };
    };
    const texture = (tw, th, format = gl.RGBA16F, data = null) => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (format === gl.R8)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, tw, th, 0, gl.RED, gl.UNSIGNED_BYTE, data);
        else
            gl.texImage2D(gl.TEXTURE_2D, 0, format, tw, th, 0, gl.RGBA, gl.FLOAT, data);
        for (const [k, v] of [
            [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
            [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
    };
    const target = (...textures) => {
        const f = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
        gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
            throw Error("framebuffer");
        return f;
    };
    const run = (pr, f, vw, vh, values) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.viewport(0, 0, vw, vh);
        gl.useProgram(pr.p);
        let unit = 0;
        for (const [name, v] of Object.entries(values)) {
            const loc = pr.at.get(name);
            if (!loc)
                continue;
            const type = pr.types.get(name);
            if (type === gl.SAMPLER_2D) {
                gl.activeTexture(gl.TEXTURE0 + unit);
                gl.bindTexture(gl.TEXTURE_2D, v);
                gl.uniform1i(loc, unit++);
            }
            else if (type === gl.FLOAT)
                gl.uniform1f(loc, v);
            else if (type === gl.INT || type === gl.BOOL)
                gl.uniform1i(loc, v);
            else if (type === gl.FLOAT_VEC2)
                gl.uniform2fv(loc, v);
            else if (type === gl.FLOAT_VEC3)
                gl.uniform3fv(loc, v);
            else if (type === gl.INT_VEC2)
                gl.uniform2iv(loc, v);
            else if (type === gl.UNSIGNED_INT_VEC2)
                gl.uniform2uiv(loc, v);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const pFight = program(FIGHT), pCopy = program(COPY), pSeed = program(SEED), pPick = program(PICK), pDrop = program(DROP), pShow = program(SHOW), pFound = program(FOUND), pInherit = program(INHERIT), pCount = program(COUNT);
    const gw = w * SIDE, gh = h * SIDE, size = [w, h];
    const genome = [texture(gw, gh), texture(gw, gh)];
    const state = [texture(w, h), texture(w, h)];
    const family = [0, 1].map(() => texture(w, h, gl.RGBA32F));
    const source = texture(w, h);
    const wallT = texture(w, h, gl.R8, wall);
    const fGenome = genome.map((t) => target(t));
    const fFamily = family.map((t) => target(t));
    const fState = state.map((t) => target(t));
    const fFight = state.map((t) => target(source, t));
    const pickT = texture(TEXELS, 64, gl.RGBA32F);
    const fPick = target(pickT);
    const fCount = target(texture(TALLY, TALLY, gl.RGBA32F));
    /** Lectures demandées, que la carte graphique n'a pas encore rendues. */
    let asked = [];
    /** Lit une image sans attendre : `done` reçoit le premier nombre de chaque pixel. */
    const ask = (from, rw, rh, done) => {
        const buffer = gl.createBuffer(), length = rw * rh * 4;
        gl.bindFramebuffer(gl.FRAMEBUFFER, from);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
        gl.bufferData(gl.PIXEL_PACK_BUFFER, length * 4, gl.STREAM_READ);
        gl.readPixels(0, 0, rw, rh, gl.RGBA, gl.FLOAT, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        asked.push({ buffer, fence, length, done });
    };
    const answer = () => {
        while (asked.length) {
            const { buffer, fence, length, done } = asked[0];
            if (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED)
                return;
            asked.shift();
            const out = new Float32Array(length);
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer);
            gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out);
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
            gl.deleteBuffer(buffer);
            gl.deleteSync(fence);
            done(firsts(out));
        }
    };
    let now = 0, time = 0, salt = seed >>> 0;
    const seeds = () => [salt, (time * 4 + 1) >>> 0];
    const init = (s, spread = SPREAD) => {
        salt = s >>> 0;
        time = 0;
        run(pSeed, fGenome[now], gw, gh, { uSeed: [salt, 12345], uInit: spread });
        gl.bindFramebuffer(gl.FRAMEBUFFER, fState[now]);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        run(pFound, fFamily[now], w, h, { uSize: size });
    };
    init(seed, SPREAD);
    /** Entre l'atlas, rangé en carrés de 4 × 4, et une liste de réseaux. */
    const shuffle = (atlas, list, back) => {
        for (let i = 0; i < w * h; i++)
            for (let k = 0; k < SIDE * SIDE; k++) {
                const x = (i % w) * SIDE + (k % SIDE), y = Math.floor(i / w) * SIDE + Math.floor(k / SIDE), at = (y * gw + x) * 4, to = i * STRIDE + k * 4;
                if (back)
                    atlas.set(list.subarray(to, to + 4), at);
                else
                    list.set(atlas.subarray(at, at + 4), to);
            }
    };
    return {
        kind: "gpu",
        w,
        h,
        get time() {
            return time;
        },
        reset: init,
        rewall(next) {
            gl.bindTexture(gl.TEXTURE_2D, wallT);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RED, gl.UNSIGNED_BYTE, next);
        },
        step(p) {
            const next = 1 - now;
            run(pFight, fFight[next], w, h, {
                uGenome: genome[now],
                uState: state[now],
                uWall: wallT,
                uSize: size,
                uSeed: seeds(),
                uReach: p.reach,
                uMargin: p.margin,
                uStrangers: p.strangers,
                uRounds: p.rounds,
            });
            run(pCopy, fGenome[next], gw, gh, {
                uGenome: genome[now],
                uSource: source,
                uSeed: [salt ^ 0x9e3779b9, (time * 4 + 3) >>> 0],
                uRate: p.rate,
                uStrength: p.strength,
            });
            run(pInherit, fFamily[next], w, h, {
                uFamily: family[now],
                uSource: source,
            });
            now = next;
            time++;
        },
        save() {
            const atlas = new Float32Array(gw * gh * 4), genomes = new Float32Array(w * h * STRIDE);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fGenome[now]);
            gl.readPixels(0, 0, gw, gh, gl.RGBA, gl.FLOAT, atlas);
            shuffle(atlas, genomes, false);
            const raw = new Float32Array(w * h * 4);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fFamily[now]);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, raw);
            const families = firsts(raw);
            return { w, h, time, genomes, states: this.states(), families };
        },
        load(saved) {
            const atlas = new Float32Array(gw * gh * 4);
            shuffle(atlas, saved.genomes, true);
            time = saved.time;
            const fill = (t, tw, th, d) => {
                gl.bindTexture(gl.TEXTURE_2D, t);
                gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, tw, th, gl.RGBA, gl.FLOAT, d);
            };
            fill(genome[now], gw, gh, atlas);
            fill(state[now], w, h, saved.states);
            const ids = new Float32Array(w * h * 4);
            saved.families.forEach((id, i) => (ids[i * 4] = id));
            fill(family[now], w, h, ids);
        },
        pick(cells) {
            const n = Math.min(64, cells.length);
            const flat = new Int32Array(128);
            cells.slice(0, n).forEach(([x, y], i) => flat.set([x, y], i * 2));
            run(pPick, fPick, TEXELS, 64, { uGenome: genome[now], uCells: flat });
            const raw = new Float32Array(TEXELS * n * 4);
            gl.readPixels(0, 0, TEXELS, n, gl.RGBA, gl.FLOAT, raw);
            const out = new Float32Array(n * STRIDE);
            for (let i = 0; i < n; i++)
                out.set(raw.subarray(i * TEXELS * 4, (i + 1) * TEXELS * 4), i * STRIDE);
            return out;
        },
        drop(genomes, x, y, radius, tag) {
            const count = genomes.length / STRIDE;
            const t = texture(SIDE * SIDE, count, gl.RGBA32F, genomes);
            const u = {
                uSeeds: t,
                uSize: size,
                uAt: [x, y],
                uRadius: radius,
                uTag: tag,
                uCount: count,
                uSeed: seeds(),
            };
            run(pDrop, fGenome[now], gw, gh, { ...u, uScale: SIDE });
            run(pDrop, fState[now], w, h, { ...u, uScale: 1, uFounder: 0 });
            run(pDrop, fFamily[now], w, h, { ...u, uScale: 1, uFounder: 1 });
            gl.deleteTexture(t);
        },
        states() {
            const out = new Float32Array(w * h * 4);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fState[now]);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, out);
            return out;
        },
        count(tag, done, upTo = tag) {
            run(pCount, fCount, TALLY, TALLY, {
                uState: state[now],
                uWall: wallT,
                uSize: size,
                uTag: tag,
                uUpTo: upTo,
            });
            ask(fCount, TALLY, TALLY, (out) => done(out.reduce((a, v) => a + v, 0)));
        },
        families: (done) => ask(fFamily[now], w, h, done),
        draw(tag, families = false, camps = 0) {
            answer();
            run(pShow, null, canvas.width, canvas.height, {
                uState: state[now],
                uWall: wallT,
                uSize: size,
                uView: [canvas.width, canvas.height],
                uTag: tag,
                uFamily: family[now],
                uFamilies: families ? 1 : 0,
                uCamps: camps,
            });
        },
        dispose() {
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        },
    };
}

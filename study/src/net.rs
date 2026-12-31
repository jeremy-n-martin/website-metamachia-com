//! Le réseau et le duel. `duel_ref` recopie src/duel.ts en double précision ;
//! `duel8` joue huit duels à la fois en simple précision (AVX2 + FMA).
use std::arch::x86_64::*;

pub const WEIGHTS: usize = 52;
pub const LIMIT: f64 = 4.0;
pub const SPREAD: f64 = 0.8;
pub const RIVALS: usize = 8;

/// 52 poids, complétés à 56 pour se transposer par blocs de huit.
#[repr(C, align(32))]
#[derive(Clone, Copy)]
pub struct Net(pub [f32; 56]);

impl Net {
    pub const ZERO: Net = Net([0.0; 56]);
    pub fn random(r: &mut Rng, spread: f64) -> Net {
        let mut n = Net::ZERO;
        for k in 0..WEIGHTS {
            n.0[k] = (r.gauss() * spread) as f32;
        }
        n
    }
}

// ------------------------------------------------------------------ Hasard

/// xoshiro256++, pour les mondes rapides.
#[derive(Clone)]
pub struct Rng([u64; 4]);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        let mut s = seed;
        let mut next = || {
            s = s.wrapping_add(0x9E37_79B9_7F4A_7C15);
            let mut z = s;
            z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
            z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
            z ^ (z >> 31)
        };
        Rng([next(), next(), next(), next()])
    }
    #[inline(always)]
    pub fn u64(&mut self) -> u64 {
        let s = &mut self.0;
        let out = s[0].wrapping_add(s[3]).rotate_left(23).wrapping_add(s[0]);
        let t = s[1] << 17;
        s[2] ^= s[0];
        s[3] ^= s[1];
        s[1] ^= s[2];
        s[0] ^= s[3];
        s[2] ^= t;
        s[3] = s[3].rotate_left(45);
        out
    }
    #[inline(always)]
    pub fn f64(&mut self) -> f64 {
        (self.u64() >> 11) as f64 * (1.0 / (1u64 << 53) as f64)
    }
    /// Entier uniforme dans 0..n.
    #[inline(always)]
    pub fn below(&mut self, n: usize) -> usize {
        ((self.u64() as u128 * n as u128) >> 64) as usize
    }
    pub fn gauss(&mut self) -> f64 {
        (-2.0 * (1.0 - self.f64()).ln()).sqrt() * (2.0 * std::f64::consts::PI * self.f64()).cos()
    }
}

/// Le générateur de src/duel.ts, à l'identique.
pub struct Mulberry(pub u32);
impl Mulberry {
    pub fn next(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6d2b_79f5);
        let mut t = self.0;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        (t ^ (t >> 14)) as f64 / 4294967296.0
    }
    pub fn gauss(&mut self) -> f64 {
        let a = (-2.0 * (1.0 - self.next()).ln()).sqrt();
        a * (2.0 * std::f64::consts::PI * self.next()).cos()
    }
}

// ------------------------------------------------------------ Duel de référence

fn unit(v: &mut [f64; 4]) {
    let n = v[0].hypot(v[1]) + 1e-6;
    v[0] /= n;
    v[1] /= n;
    let n = v[2].hypot(v[3]) + 1e-6;
    v[2] /= n;
    v[3] /= n;
}

fn think(g: &[f32], ox: f64, oy: f64, s: &[f64; 4]) -> [f64; 4] {
    let w = |i: usize| g[i] as f64;
    let mut h = [0.0; 4];
    for k in 0..4 {
        h[k] = (w(k) * ox
            + w(4 + k) * oy
            + w(8 + k) * s[0]
            + w(12 + k) * s[1]
            + w(16 + k) * s[2]
            + w(20 + k) * s[3]
            + w(24 + k))
        .tanh();
    }
    let mut out = [0.0; 4];
    for k in 0..4 {
        out[k] = w(28 + k) * h[0]
            + w(32 + k) * h[1]
            + w(36 + k) * h[2]
            + w(40 + k) * h[3]
            + w(44 + k);
    }
    unit(&mut out);
    out
}

pub fn duel_ref(a: &[f32], b: &[f32], rounds: usize) -> f64 {
    let open = |g: &[f32]| {
        let mut v = [g[48] as f64, g[49] as f64, g[50] as f64, g[51] as f64];
        unit(&mut v);
        v
    };
    let (mut x, mut y) = (open(a), open(b));
    let points = |a: &[f64; 4], b: &[f64; 4]| a[0] * b[1] - a[1] * b[0];
    let mut s = points(&x, &y);
    for _ in 1..rounds {
        let nx = think(a, y[0], y[1], &x);
        let ny = think(b, x[0], x[1], &y);
        x = nx;
        y = ny;
        s += points(&x, &y);
    }
    s / rounds as f64
}

// ------------------------------------------------------------------ Duel rapide

type V = __m256;

/// Huit réseaux rangés poids par poids.
#[repr(C, align(32))]
pub struct Pack(pub [V; 56]);

#[inline(always)]
unsafe fn transpose(r: [V; 8]) -> [V; 8] {
    let t0 = _mm256_unpacklo_ps(r[0], r[1]);
    let t1 = _mm256_unpackhi_ps(r[0], r[1]);
    let t2 = _mm256_unpacklo_ps(r[2], r[3]);
    let t3 = _mm256_unpackhi_ps(r[2], r[3]);
    let t4 = _mm256_unpacklo_ps(r[4], r[5]);
    let t5 = _mm256_unpackhi_ps(r[4], r[5]);
    let t6 = _mm256_unpacklo_ps(r[6], r[7]);
    let t7 = _mm256_unpackhi_ps(r[6], r[7]);
    let u0 = _mm256_shuffle_ps(t0, t2, 0x44);
    let u1 = _mm256_shuffle_ps(t0, t2, 0xEE);
    let u2 = _mm256_shuffle_ps(t1, t3, 0x44);
    let u3 = _mm256_shuffle_ps(t1, t3, 0xEE);
    let u4 = _mm256_shuffle_ps(t4, t6, 0x44);
    let u5 = _mm256_shuffle_ps(t4, t6, 0xEE);
    let u6 = _mm256_shuffle_ps(t5, t7, 0x44);
    let u7 = _mm256_shuffle_ps(t5, t7, 0xEE);
    [
        _mm256_permute2f128_ps(u0, u4, 0x20),
        _mm256_permute2f128_ps(u1, u5, 0x20),
        _mm256_permute2f128_ps(u2, u6, 0x20),
        _mm256_permute2f128_ps(u3, u7, 0x20),
        _mm256_permute2f128_ps(u0, u4, 0x31),
        _mm256_permute2f128_ps(u1, u5, 0x31),
        _mm256_permute2f128_ps(u2, u6, 0x31),
        _mm256_permute2f128_ps(u3, u7, 0x31),
    ]
}

impl Pack {
    #[inline(always)]
    pub fn new(n: [&Net; 8]) -> Pack {
        unsafe {
            let mut p = Pack([_mm256_setzero_ps(); 56]);
            for b in 0..7 {
                let mut r = [_mm256_setzero_ps(); 8];
                for k in 0..8 {
                    r[k] = _mm256_load_ps(n[k].0.as_ptr().add(b * 8));
                }
                p.0[b * 8..b * 8 + 8].copy_from_slice(&transpose(r));
            }
            p
        }
    }
    /// Huit fois le même réseau.
    pub fn splat(n: &Net) -> Pack {
        unsafe {
            let mut p = Pack([_mm256_setzero_ps(); 56]);
            for k in 0..WEIGHTS {
                p.0[k] = _mm256_set1_ps(n.0[k]);
            }
            p
        }
    }
}

/// tanh par fraction rationnelle (coefficients d'Eigen), juste à quelques 1e-7 près.
#[inline(always)]
pub unsafe fn tanh8(x: V) -> V {
    let c = |v: f32| _mm256_set1_ps(v);
    let x = _mm256_max_ps(_mm256_min_ps(x, c(7.905_311_6)), c(-7.905_311_6));
    let x2 = _mm256_mul_ps(x, x);
    let mut p = c(-2.760_768_47e-16);
    for k in [
        2.000_187_90e-13f32,
        -8.604_671_52e-11,
        5.122_297_09e-8,
        1.485_722_36e-5,
        6.372_619_28e-4,
        4.893_524_56e-3,
    ] {
        p = _mm256_fmadd_ps(p, x2, c(k));
    }
    let mut q = c(1.198_258_39e-6);
    for k in [1.185_347_06e-4f32, 2.268_434_63e-3, 4.893_525_18e-3] {
        q = _mm256_fmadd_ps(q, x2, c(k));
    }
    _mm256_div_ps(_mm256_mul_ps(p, x), q)
}

#[inline(always)]
unsafe fn unit2(x: V, y: V) -> (V, V) {
    let n = _mm256_add_ps(
        _mm256_sqrt_ps(_mm256_fmadd_ps(x, x, _mm256_mul_ps(y, y))),
        _mm256_set1_ps(1e-6),
    );
    let i = _mm256_div_ps(_mm256_set1_ps(1.0), n);
    (_mm256_mul_ps(x, i), _mm256_mul_ps(y, i))
}

#[inline(always)]
unsafe fn think8(g: &[V; 56], ox: V, oy: V, s: &[V; 4]) -> [V; 4] {
    let mut h = [_mm256_setzero_ps(); 4];
    for k in 0..4 {
        let mut t = _mm256_fmadd_ps(g[k], ox, g[24 + k]);
        t = _mm256_fmadd_ps(g[4 + k], oy, t);
        t = _mm256_fmadd_ps(g[8 + k], s[0], t);
        t = _mm256_fmadd_ps(g[12 + k], s[1], t);
        t = _mm256_fmadd_ps(g[16 + k], s[2], t);
        t = _mm256_fmadd_ps(g[20 + k], s[3], t);
        h[k] = tanh8(t);
    }
    let mut o = [_mm256_setzero_ps(); 4];
    for k in 0..4 {
        let mut t = _mm256_fmadd_ps(g[28 + k], h[0], g[44 + k]);
        t = _mm256_fmadd_ps(g[32 + k], h[1], t);
        t = _mm256_fmadd_ps(g[36 + k], h[2], t);
        o[k] = _mm256_fmadd_ps(g[40 + k], h[3], t);
    }
    let (a, b) = unit2(o[0], o[1]);
    let (c, d) = unit2(o[2], o[3]);
    [a, b, c, d]
}

/// Score moyen de A contre B dans huit duels.
#[inline]
pub fn duel8(a: &Pack, b: &Pack, rounds: usize) -> [f32; 8] {
    unsafe {
        let open = |g: &[V; 56]| {
            let (x, y) = unit2(g[48], g[49]);
            let (z, w) = unit2(g[50], g[51]);
            [x, y, z, w]
        };
        let points = |a: &[V; 4], b: &[V; 4]| {
            _mm256_sub_ps(_mm256_mul_ps(a[0], b[1]), _mm256_mul_ps(a[1], b[0]))
        };
        let (mut x, mut y) = (open(&a.0), open(&b.0));
        let mut s = points(&x, &y);
        for _ in 1..rounds {
            let nx = think8(&a.0, y[0], y[1], &x);
            let ny = think8(&b.0, x[0], x[1], &y);
            x = nx;
            y = ny;
            s = _mm256_add_ps(s, points(&x, &y));
        }
        s = _mm256_mul_ps(s, _mm256_set1_ps(1.0 / rounds as f32));
        let mut out = [0f32; 8];
        _mm256_storeu_ps(out.as_mut_ptr(), s);
        out
    }
}

/// Joue une liste de duels (paires d'indices dans `nets`).
pub fn duels(nets: &[Net], pairs: &[(u32, u32)], out: &mut Vec<f32>) {
    out.clear();
    for ch in pairs.chunks(8) {
        let at = |k: usize| ch[k.min(ch.len() - 1)];
        let a = Pack::new(std::array::from_fn(|k| &nets[at(k).0 as usize]));
        let b = Pack::new(std::array::from_fn(|k| &nets[at(k).1 as usize]));
        out.extend_from_slice(&duel8(&a, &b, 8)[..ch.len()]);
    }
}

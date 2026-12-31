//! Tournois, partage en trois parts, attaquante optimisée.
use crate::net::*;

/// (score moyen, bilan des signes) de A contre B, toutes paires jouées.
pub fn versus(a: &[Net], b: &[Net]) -> (f64, f64) {
    let packs: Vec<(Pack, usize)> = b
        .chunks(8)
        .map(|c| (Pack::new(std::array::from_fn(|k| &c[k.min(c.len() - 1)])), c.len()))
        .collect();
    let (mut s, mut g) = (0f64, 0f64);
    for x in a {
        let px = Pack::splat(x);
        for (pb, m) in &packs {
            for &v in &duel8(&px, pb, 8)[..*m] {
                s += v as f64;
                g += if v > 0.0 { 1.0 } else if v < 0.0 { -1.0 } else { 0.0 };
            }
        }
    }
    let n = (a.len() * b.len()) as f64;
    (s / n, g / n)
}

pub type Mat = Vec<Vec<f64>>;

/// Tableau antisymétrique entre époques : bilan des signes, comme sur le site.
pub fn tournament(teams: &[&[Net]]) -> Mat {
    let n = teams.len();
    let mut m = vec![vec![0.0; n]; n];
    for i in 0..n {
        for j in 0..i {
            m[i][j] = versus(teams[i], teams[j]).1;
            m[j][i] = -m[i][j];
        }
    }
    m
}

struct Split {
    slope: f64,
    trend: Mat,
    moods: Mat,
    cycles: Mat,
}
fn split(m: &Mat) -> Split {
    let n = m.len();
    let level: Vec<f64> = m.iter().map(|r| r.iter().sum::<f64>() / n as f64).collect();
    let mid = (n - 1) as f64 / 2.0;
    let sp: f64 = (0..n).map(|i| (i as f64 - mid).powi(2)).sum();
    let slope = (0..n).map(|i| level[i] * (i as f64 - mid)).sum::<f64>() / sp;
    let rest: Vec<f64> = (0..n).map(|i| level[i] - slope * (i as f64 - mid)).collect();
    let make = |f: &dyn Fn(usize, usize) -> f64| -> Mat {
        (0..n).map(|i| (0..n).map(|j| f(i, j)).collect()).collect()
    };
    Split {
        slope,
        trend: make(&|i, j| slope * (i as f64 - j as f64)),
        moods: make(&|i, j| rest[i] - rest[j]),
        cycles: make(&|i, j| m[i][j] - level[i] + level[j]),
    }
}
fn dot(a: &Mat, b: &Mat) -> f64 {
    a.iter().zip(b).map(|(x, y)| x.iter().zip(y).map(|(p, q)| p * q).sum::<f64>()).sum()
}

/// Énergies croisées entre deux tournois, en moyenne par case du tableau :
/// tendance, hauts et bas, cycles ; puis la pente moyenne, dont le signe compte.
pub fn energies(one: &Mat, two: &Mat) -> [f64; 4] {
    let (a, b) = (split(one), split(two));
    let n = (one.len() * one.len()) as f64;
    [
        dot(&a.trend, &b.trend) / n,
        dot(&a.moods, &b.moods) / n,
        dot(&a.cycles, &b.cycles) / n,
        (a.slope + b.slope) / 2.0,
    ]
}

/// Les trois parts affichées par le site : même calcul que `explain`.
pub fn shares(e: [f64; 4]) -> Option<[f64; 3]> {
    let (mut p, mut m, c) = (e[0].max(0.0), e[1].max(0.0), e[2].max(0.0));
    if e[3] < 0.0 {
        m += p;
        p = 0.0;
    }
    let all = p + m + c;
    (all > 1e-12).then(|| [p / all, m / all, c / all])
}

/// Attaquante : un réseau du même format, optimisé contre `target` par MA-ES
/// (Beyer et Sendhoff 2017). Objectif : score moyen. Rend le meilleur centre.
pub fn attack(target: &[Net], r: &mut Rng, gens: usize, start: Option<&Net>) -> (Net, f64) {
    const N: usize = WEIGHTS;
    let lambda = 24;
    let mu = lambda / 2;
    let raw: Vec<f64> = (0..mu).map(|i| (mu as f64 + 0.5).ln() - ((i + 1) as f64).ln()).collect();
    let sum: f64 = raw.iter().sum();
    let wts: Vec<f64> = raw.iter().map(|x| x / sum).collect();
    let mueff = 1.0 / wts.iter().map(|x| x * x).sum::<f64>();
    let n = N as f64;
    let cs = (mueff + 2.0) / (n + mueff + 5.0);
    let c1 = 2.0 / ((n + 1.3).powi(2) + mueff);
    let cw = (1.0 - c1).min(2.0 * (mueff + 1.0 / mueff - 2.0) / ((n + 2.0).powi(2) + mueff));
    let ds = 1.0 + cs + 2.0 * (((mueff - 1.0) / (n + 1.0)).sqrt() - 1.0).max(0.0);
    let chi = n.sqrt() * (1.0 - 1.0 / (4.0 * n) + 1.0 / (21.0 * n * n));
    let init = start.copied().unwrap_or_else(|| Net::random(r, SPREAD));
    let mut y: Vec<f64> = init.0[..N].iter().map(|&v| v as f64).collect();
    let mut m = vec![0f64; N * N];
    for i in 0..N {
        m[i * N + i] = 1.0;
    }
    let mut ps = vec![0f64; N];
    let mut sigma = 0.3;
    let to_net = |v: &[f64]| {
        let mut o = Net::ZERO;
        for k in 0..N {
            o.0[k] = v[k].clamp(-LIMIT, LIMIT) as f32;
        }
        o
    };
    let score = |x: &Net| versus(std::slice::from_ref(x), target).0;
    let mut best = (init, score(&init));
    for _ in 0..gens {
        let mut pop: Vec<(f64, Vec<f64>, Vec<f64>)> = (0..lambda)
            .map(|_| {
                let z: Vec<f64> = (0..N).map(|_| r.gauss()).collect();
                let d: Vec<f64> =
                    (0..N).map(|i| (0..N).map(|j| m[i * N + j] * z[j]).sum()).collect();
                let x: Vec<f64> = (0..N).map(|k| y[k] + sigma * d[k]).collect();
                let net = to_net(&x);
                let f = score(&net);
                if f > best.1 {
                    best = (net, f);
                }
                (f, z, d)
            })
            .collect();
        pop.sort_by(|a, b| b.0.total_cmp(&a.0));
        let mut zw = vec![0f64; N];
        for (i, w) in wts.iter().enumerate() {
            for k in 0..N {
                y[k] += sigma * w * pop[i].2[k];
                zw[k] += w * pop[i].1[k];
            }
        }
        for v in y.iter_mut() {
            *v = v.clamp(-LIMIT, LIMIT);
        }
        let k = (mueff * cs * (2.0 - cs)).sqrt();
        for i in 0..N {
            ps[i] = (1.0 - cs) * ps[i] + k * zw[i];
        }
        // M ← M (I + c1/2 (ps psᵀ − I) + cw/2 (Σ w z zᵀ − I))
        let mps: Vec<f64> = (0..N).map(|i| (0..N).map(|j| m[i * N + j] * ps[j]).sum()).collect();
        for i in 0..N {
            for j in 0..N {
                let mut v = m[i * N + j] * (1.0 - c1 / 2.0 - cw / 2.0) + c1 / 2.0 * mps[i] * ps[j];
                for (t, w) in wts.iter().enumerate() {
                    v += cw / 2.0 * w * pop[t].2[i] * pop[t].1[j];
                }
                m[i * N + j] = v;
            }
        }
        let norm = ps.iter().map(|x| x * x).sum::<f64>().sqrt();
        sigma = (sigma * ((cs / ds) * (norm / chi - 1.0)).exp()).clamp(1e-4, 2.0);
    }
    best
}

/// Effectif efficace (inverse de Simpson) et plus grosse part.
pub fn diversity(labels: impl Iterator<Item = u32>) -> (f64, f64, usize) {
    let mut c = std::collections::HashMap::new();
    let mut n = 0f64;
    for l in labels {
        *c.entry(l).or_insert(0u32) += 1;
        n += 1.0;
    }
    let s2: f64 = c.values().map(|&v| (v as f64 / n).powi(2)).sum();
    (1.0 / s2, *c.values().max().unwrap() as f64 / n, c.len())
}

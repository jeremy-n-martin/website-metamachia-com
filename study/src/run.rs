//! Fait vivre un monde, garde ses époques, joue son tournoi, écrit un fichier.
use crate::measure::*;
use crate::net::*;
use crate::world::*;
use std::fmt::Write as _;

/// Combattants par époque pour la mesure (jamais les mêmes que ceux de la ligue).
pub const MEASURED: usize = 256;
/// Combattants par époque pour la ligue : ceux que garde le site.
pub const KEPT: usize = 64;
/// Échantillon de la population finale.
pub const FINAL: usize = 1024;

#[derive(Clone, Debug)]
pub struct Job {
    pub name: String,
    pub side: usize,
    pub seed: u64,
    pub guest: Guest,
    pub p: Params,
    pub eras: usize,
    pub span: usize,
    /// Monde dont les époques servent de jeu fixe.
    pub foreign: Option<String>,
}

pub struct Saved {
    pub eras: Vec<Vec<Net>>,
    pub last: Vec<Net>,
}

pub fn write_nets(path: &str, groups: &[&[Net]]) {
    let mut out = Vec::new();
    for g in groups {
        for n in *g {
            for v in &n.0[..WEIGHTS] {
                out.extend_from_slice(&v.to_le_bytes());
            }
        }
    }
    let tmp = format!("{path}.tmp");
    std::fs::write(&tmp, out).unwrap();
    std::fs::rename(&tmp, path).unwrap();
}

pub fn load(path: &str) -> Saved {
    let raw = std::fs::read(path).unwrap_or_else(|e| panic!("{path}: {e}"));
    let mut nets: Vec<Net> = raw
        .chunks_exact(WEIGHTS * 4)
        .map(|c| {
            let mut n = Net::ZERO;
            for (k, b) in c.chunks_exact(4).enumerate() {
                n.0[k] = f32::from_le_bytes(b.try_into().unwrap());
            }
            n
        })
        .collect();
    let last = nets.split_off(nets.len() - FINAL);
    Saved { eras: nets.chunks(MEASURED).map(|c| c.to_vec()).collect(), last }
}

fn list(v: &[f64]) -> String {
    let mut s = String::from("[");
    for (i, x) in v.iter().enumerate() {
        let _ = write!(s, "{}{:.5}", if i > 0 { "," } else { "" }, x);
    }
    s + "]"
}

pub fn run(job: &Job, dir: &str) {
    let base = format!("{dir}/{}-{}", job.name, job.seed);
    if std::path::Path::new(&format!("{base}.json")).exists() {
        return;
    }
    let mut w = World::new(job.side, job.side, job.seed, job.guest);
    // Tirages de mesure séparés : regarder un monde ne change pas son histoire.
    let mut eye = Rng::new(job.seed ^ 0x5EED_CAFE);
    if job.guest == Guest::Fixed {
        let sets: Vec<Vec<Net>> = match &job.foreign {
            Some(f) => load(f).eras.iter().map(|e| e[..KEPT].to_vec()).collect(),
            None => (0..job.eras)
                .map(|_| (0..KEPT).map(|_| Net::random(&mut eye, SPREAD)).collect())
                .collect(),
        };
        for s in sets {
            for n in &s {
                let id = w.pool.add(*n, u32::MAX - 1);
                w.archive.push(id);
            }
        }
    }
    let mut eras: Vec<Vec<Net>> = vec![];
    let (mut conq, mut founders, mut top, mut genomes) = (vec![], vec![], vec![], vec![]);
    let mut last_c = 0;
    for e in 0..job.eras {
        if e > 0 {
            for _ in 0..job.span {
                w.step(&job.p);
            }
        }
        let pick = |w: &World, eye: &mut Rng, k: usize| -> Vec<u32> {
            (0..k).map(|_| w.cells[eye.below(w.cells.len())]).collect()
        };
        let seen = pick(&w, &mut eye, MEASURED);
        eras.push(w.nets(&seen));
        if job.guest == Guest::Past {
            let kept = pick(&w, &mut eye, KEPT);
            w.archive.extend(kept);
        }
        w.open = ((e + 1) * KEPT).min(w.archive.len());
        conq.push((w.conquests - last_c) as f64 / (job.span * w.cells.len()) as f64);
        last_c = w.conquests;
        let (n, t, _) = diversity(w.cells.iter().map(|&c| w.pool.founder[c as usize]));
        founders.push(n);
        top.push(t);
        genomes.push(diversity(w.cells.iter().copied()).0);
    }
    let last_ids: Vec<u32> = (0..FINAL).map(|_| w.cells[eye.below(w.cells.len())]).collect();
    let last = w.nets(&last_ids);

    let half = MEASURED / 2;
    let one: Vec<&[Net]> = eras.iter().map(|e| &e[..half]).collect();
    let two: Vec<&[Net]> = eras.iter().map(|e| &e[half..]).collect();
    let (a, b) = (tournament(&one), tournament(&two));
    let e = energies(&a, &b);
    let s = shares(e).unwrap_or([f64::NAN; 3]);
    // Le même calcul avec les 64 combattants du site.
    let one: Vec<&[Net]> = eras.iter().map(|e| &e[..32]).collect();
    let two: Vec<&[Net]> = eras.iter().map(|e| &e[half..half + 32]).collect();
    let site = shares(energies(&tournament(&one), &tournament(&two))).unwrap_or([f64::NAN; 3]);
    // Part des rencontres presque nulles entre habitants : mesure l'uniformité.
    let same: Vec<f64> = eras
        .iter()
        .map(|e| {
            let pairs: Vec<(u32, u32)> =
                (0..half as u32).flat_map(|i| (0..half as u32).map(move |j| (i, j + half as u32))).collect();
            let mut out = vec![];
            duels(e, &pairs, &mut out);
            out.iter().filter(|v| v.abs() < 0.02).count() as f64 / out.len() as f64
        })
        .collect();
    write_nets(&format!("{base}.bin"), &eras.iter().map(|e| &e[..]).chain([&last[..]]).collect::<Vec<_>>());
    let lower = |m: &Mat| {
        list(&(0..m.len()).flat_map(|i| (0..i).map(move |j| (i, j))).map(|(i, j)| m[i][j]).collect::<Vec<_>>())
    };
    let text = format!(
        "{{\"cond\":\"{}\",\"seed\":{},\"side\":{},\"guest\":\"{:?}\",\"q\":{},\"reach\":{},\"margin\":{},\"rate\":{:e},\"strength\":{},\"eras\":{},\"span\":{},\"energies\":[{:.6e},{:.6e},{:.6e},{:.6e}],\"shares\":{},\"shares_site\":{},\"conquests\":{},\"founders\":{},\"top\":{},\"genomes\":{},\"same\":{},\"m1\":{},\"m2\":{}}}\n",
        job.name, job.seed, job.side, job.guest, job.p.q, job.p.reach, job.p.margin, job.p.rate,
        job.p.strength, job.eras, job.span, e[0], e[1], e[2], e[3], list(&s), list(&site), list(&conq), list(&founders),
        list(&top), list(&genomes), list(&same), lower(&a), lower(&b)
    )
    .replace("NaN", "null");
    std::fs::write(format!("{base}.tmp"), text).unwrap();
    std::fs::rename(format!("{base}.tmp"), format!("{base}.json")).unwrap();
}

/// Le réveil d'un ancêtre, comme sur le site : le meilleur de 64 fossiles contre 64
/// vivantes est semé dans un disque, puis suivi pendant 480 générations. Avec `parasites`,
/// ce sont autant d'attaquantes, optimisées contre 128 vivantes, qui sont semées à la place.
pub fn wake(job: &Job, dir: &str, parasites: usize) {
    let base = format!("{dir}/{}-{}.{}", job.name, job.seed, if parasites > 0 { "parasite" } else { "reveil" });
    if std::path::Path::new(&base).exists() {
        return;
    }
    let mut w = World::new(job.side, job.side, job.seed, job.guest);
    let mut eye = Rng::new(job.seed ^ 0x3E3E_1111);
    let mut eras: Vec<Vec<Net>> = vec![];
    for e in 0..job.eras {
        if e > 0 {
            for _ in 0..job.span {
                w.step(&job.p);
            }
        }
        let ids: Vec<u32> = (0..KEPT).map(|_| w.cells[eye.below(w.cells.len())]).collect();
        eras.push(w.nets(&ids));
        if job.guest == Guest::Past {
            w.archive.extend(ids);
        }
        w.open = ((e + 1) * KEPT).min(w.archive.len());
    }
    let mut rows = vec![];
    // Chaque époque, puis en témoin un habitant du présent tiré au hasard.
    let rounds = if parasites > 0 { parasites } else { job.eras + 1 };
    for e in 0..rounds {
        let mut w2 = w.clone();
        w2.r = Rng::new(job.seed.wrapping_mul(1000) + e as u64);
        let ids: Vec<u32> = (0..64).map(|_| w.cells[eye.below(w.cells.len())]).collect();
        let present = w.nets(&ids);
        let made;
        let pool: &[Net] = if parasites > 0 {
            let ids: Vec<u32> = (0..128).map(|_| w.cells[eye.below(w.cells.len())]).collect();
            made = [attack(&w.nets(&ids), &mut eye, 200, None).0];
            &made
        } else if e < job.eras { &eras[e] } else { &present[..1] };
        let mut best = (0, f64::MIN, 0.0);
        for (k, n) in pool.iter().enumerate() {
            let v = versus(std::slice::from_ref(n), &present);
            if v.0 > best.1 {
                best = (k, v.0, v.1);
            }
        }
        let (x, y) = (eye.f64() * job.side as f64, eye.f64() * job.side as f64);
        w2.drop(&pool[best.0], x, y, job.side as f64 / 19.0, u32::MAX);
        let start = w2.share(u32::MAX);
        let (mut peak, mut share, mut age) = (start, start, 480);
        for t in 1..=480 {
            w2.step(&job.p);
            if t % 8 == 0 {
                share = w2.share(u32::MAX);
                peak = share.max(peak);
                if share == 0.0 {
                    age = t;
                    break;
                }
            }
        }
        rows.push(format!("[{e},{:.4},{:.4},{start:.5},{peak:.5},{share:.5},{age}]", best.1, (best.2 + 1.0) / 2.0));
    }
    let text = format!("{{\"cond\":\"{}\",\"seed\":{},\"eras\":{},\"span\":{},\"reveils\":[{}]}}\n", job.name, job.seed, job.eras, job.span, rows.join(","));
    std::fs::write(base, text).unwrap();
}

/// Répartit des tâches sur `threads` fils.
pub fn parallel(n: usize, threads: usize, f: impl Fn(usize) + Sync) {
    let next = std::sync::atomic::AtomicUsize::new(0);
    std::thread::scope(|s| {
        for _ in 0..threads.min(n.max(1)) {
            s.spawn(|| loop {
                let i = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                if i >= n {
                    break;
                }
                f(i);
            });
        }
    });
}

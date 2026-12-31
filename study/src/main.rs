mod measure;
mod net;
mod run;
mod world;
use measure::*;
use net::*;
use run::*;
use world::*;

fn read_f32(path: &str) -> Vec<f32> {
    std::fs::read(path).unwrap().chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect()
}

/// Compare Rust au code TypeScript du site, puis la version rapide à la référence.
fn check(dir: &str) {
    let g = read_f32(&format!("{dir}/duels-genomes.f32"));
    let ts: Vec<f64> = std::fs::read(format!("{dir}/duels-scores.f64"))
        .unwrap()
        .chunks_exact(8)
        .map(|b| f64::from_le_bytes(b.try_into().unwrap()))
        .collect();
    let (mut worst_ref, mut worst_fast, mut flips, mut sq) = (0f64, 0f64, 0, 0f64);
    let nets: Vec<Net> = g
        .chunks_exact(64)
        .map(|c| {
            let mut n = Net::ZERO;
            n.0[..52].copy_from_slice(&c[..52]);
            n
        })
        .collect();
    let pairs: Vec<(u32, u32)> = (0..ts.len() as u32).map(|i| (2 * i, 2 * i + 1)).collect();
    let mut fast = vec![];
    duels(&nets, &pairs, &mut fast);
    let mut errs = vec![];
    for i in 0..ts.len() {
        let r = duel_ref(&nets[2 * i].0, &nets[2 * i + 1].0, 8);
        worst_ref = worst_ref.max((r - ts[i]).abs());
        let e = (fast[i] as f64 - ts[i]).abs();
        errs.push(e);
        worst_fast = worst_fast.max(e);
        sq += e * e;
        flips += ((fast[i] as f64) * ts[i] < 0.0) as usize;
    }
    errs.sort_by(f64::total_cmp);
    let n = ts.len();
    println!("{{\"duels\":{n},\"rust_reference_ecart_max\":{worst_ref:.3e},\"rapide_ecart_median\":{:.3e},\"rapide_ecart_p999\":{:.3e},\"rapide_ecart_max\":{worst_fast:.3e},\"rapide_ecart_quadratique\":{:.3e},\"signes_inverses\":{flips},\"mondes\":[", errs[n / 2], errs[n * 999 / 1000], (sq / n as f64).sqrt());
    let list = std::fs::read_to_string(format!("{dir}/mondes.txt")).unwrap();
    let lines: Vec<&str> = list.lines().collect();
    for (li, l) in lines.iter().enumerate() {
        let f: Vec<&str> = l.split(' ').collect();
        let num = |i: usize| f[i].parse::<f64>().unwrap();
        let (w, h) = (num(1) as usize, num(2) as usize);
        let p = Params { reach: num(5) as usize, margin: num(6), rate: num(7), strength: num(8), q: num(9) };
        let wall = (0..w * h).map(|i| i / w == 7).collect();
        let mut world = RefWorld::new(w, h, wall, num(3) as u32);
        world.past = g[..128 * 64].to_vec();
        let first = world.g.clone();
        for _ in 0..num(4) as usize {
            world.step(&p);
        }
        let ts = read_f32(&format!("{dir}/monde-{}.f32", f[0]));
        let same = (0..w * h).filter(|&i| world.g[i * 64..i * 64 + 52] == ts[i * 64..i * 64 + 52]).count();
        let moved = (0..w * h).filter(|&i| world.g[i * 64..i * 64 + 52] != first[i * 64..i * 64 + 52]).count();
        println!("{{\"cases\":{},\"pas\":{},\"portee\":{},\"mutation\":{},\"ligue\":{},\"cases_changees\":{moved},\"cases_identiques_au_site\":{same}}}{}", w * h, f[4], p.reach, p.rate, p.q, if li + 1 < lines.len() { "," } else { "" });
    }
    println!("]}}");
}

/// Temps processeur consommé, en secondes : la machine peut être très occupée.
fn cpu() -> f64 {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetProcessTimes(h: isize, a: *mut u64, b: *mut u64, k: *mut u64, u: *mut u64) -> i32;
    }
    let (mut a, mut b, mut k, mut u) = (0, 0, 0, 0);
    unsafe { GetProcessTimes(GetCurrentProcess(), &mut a, &mut b, &mut k, &mut u) };
    (k + u) as f64 * 1e-7
}

fn bench() {
    let mut r = Rng::new(1);
    let a: Vec<Net> = (0..512).map(|_| Net::random(&mut r, SPREAD)).collect();
    let t = cpu();
    let mut v = (0.0, 0.0);
    for _ in 0..40 {
        v = versus(&a, &a);
    }
    println!("versus : {:.1} ns par duel ({:?})", (cpu() - t) * 1e9 / (40.0 * 512.0 * 512.0), v);
    for (guest, q, reach, k) in
        [(Guest::None, 0.0, 3, 1.0), (Guest::Past, 0.25, 3, 1.0), (Guest::Alive, 0.25, 3, 1.0), (Guest::None, 0.0, 3, 8.0), (Guest::None, 0.0, 12, 1.0)]
    {
        let mut w = World::new(256, 256, 1, guest);
        let p = Params { q, reach, rate: DEFAULTS.rate * k, ..DEFAULTS };
        let mut line = format!("{guest:?} q={q} portée {reach} mutation x{k} :");
        for _ in 0..4 {
            let ids: Vec<u32> = (0..KEPT).map(|_| w.cells[w.r.below(65536)]).collect();
            w.archive.extend(ids);
            let (t, a, j) = (cpu(), w.asked, w.played);
            for _ in 0..240 {
                w.step(&p);
            }
            line += &format!(" {:.2} ms/pas ({:.1} % joués)", (cpu() - t) * 1000.0 / 240.0, (w.played - j) as f64 * 100.0 / (w.asked - a) as f64);
        }
        println!("{line}");
    }
}

const THREADS: usize = 10;

#[link(name = "kernel32")]
extern "system" {
    fn GetCurrentProcess() -> isize;
    fn SetPriorityClass(h: isize, class: u32) -> i32;
}

/// Une ligne `dossier=… [cle=valeur…]` décrit des mondes ; invitee, q, portee, mutation
/// acceptent des listes « a,b,c » : toutes les combinaisons sont faites.
fn jobs_of(args: &[String]) -> Vec<(Job, String, Option<usize>)> {
    let get = |k: &str, d: &str| -> String {
        args.iter().find_map(|a| a.strip_prefix(&format!("{k}=")).map(String::from)).unwrap_or(d.into())
    };
    let nums = |k: &str, d: &str| -> Vec<f64> { get(k, d).split(',').map(|v| v.parse().unwrap()).collect() };
    let dir = get("dossier", "");
    std::fs::create_dir_all(&dir).unwrap();
    let (first, count) = (nums("graine", "1")[0] as u64, nums("mondes", "8")[0] as u64);
    let mut jobs = vec![];
    // Graine en boucle externe : une interruption laisse des conditions équilibrées.
    for seed in first..first + count {
        for guest in get("invitee", "aucune").split(',') {
            for &q in &nums("q", "0") {
                for &reach in &nums("portee", "3") {
                    for &k in &nums("mutation", "1") {
                        let foreign = get("etranger", "");
                        let g = match guest {
                            "aucune" => Guest::None,
                            "passe" => Guest::Past,
                            "vivante" => Guest::Alive,
                            "vide" => Guest::Empty,
                            "hasard" | "etrangere" => Guest::Fixed,
                            _ => panic!("invitee"),
                        };
                        if (g == Guest::None) != (q == 0.0) {
                            continue;
                        }
                        let mut name = format!("{guest}-q{q}-p{reach}-m{k}");
                        let tag = get("nom", "");
                        if !tag.is_empty() {
                            name = format!("{tag}-{name}");
                        }
                        jobs.push(Job {
                            name,
                            side: nums("cote", "256")[0] as usize,
                            seed,
                            guest: g,
                            p: Params { reach: reach as usize, rate: DEFAULTS.rate * k, q, margin: nums("seuil", "0.07")[0], ..DEFAULTS },
                            eras: nums("epoques", "24")[0] as usize,
                            span: nums("duree", "240")[0] as usize,
                            foreign: (guest == "etrangere").then(|| foreign.replace("{}", &(seed + 5000).to_string())),
                        });
                    }
                }
            }
        }
    }
    let wake = match get("mode", "monde").as_str() {
        "reveil" => Some(0),
        "parasite" => Some(6),
        _ => None,
    };
    jobs.into_iter().map(|j| (j, dir.clone(), wake)).collect()
}

/// `study run dossier=…` pour une ligne ; `study lot <fichier>` pour une ligne par lot. Tout passe
/// dans une seule file, pour qu'aucun fil n'attende la fin d'un lot.
fn run_all(jobs: Vec<(Job, String, Option<usize>)>) {
    let t = std::time::Instant::now();
    let done = std::sync::atomic::AtomicUsize::new(0);
    parallel(jobs.len(), THREADS, |i| {
        let (job, dir, wakes) = &jobs[i];
        match wakes { Some(n) => wake(job, dir, *n), None => run(job, dir) }
        let d = done.fetch_add(1, std::sync::atomic::Ordering::Relaxed) + 1;
        if d % 10 == 0 || d == jobs.len() {
            println!("{dir} {d}/{} en {:.0} s, {:.0} s de processeur", jobs.len(), t.elapsed().as_secs_f64(), cpu());
        }
    });
}

/// `study fidele <mondes> [première graine] [réglage]` : mêmes lois, deux programmes et deux hasards différents.
/// Le monde de référence (double précision, tanh exacte) contre le monde rapide.
fn faithful(count: usize, first: usize, only: &str) {
    let (side, steps) = (48usize, 480usize);
    let configs = [
        ("defaut", 3usize, 1.0, 0.0),
        ("portee 8, mutation x16", 8, 16.0, 0.0),
        ("ligue q=0,25", 3, 1.0, 0.25),
    ];
    let mut r = Rng::new(99);
    let random: Vec<Net> = (0..512).map(|_| Net::random(&mut r, SPREAD)).collect();
    let stats = |cells: &[Net], conquests: u64| -> [f64; 4] {
        let key = |n: &Net| n.0[..WEIGHTS].iter().fold(7u64, |h, v| (h ^ v.to_bits() as u64).wrapping_mul(0x100000001b3)) as u32;
        let some: Vec<Net> = cells.iter().step_by(cells.len() / 128).copied().collect();
        let pairs: Vec<(u32, u32)> = (0..some.len() as u32).flat_map(|i| (0..i).map(move |j| (i, j))).collect();
        let mut out = vec![];
        duels(&some, &pairs, &mut out);
        [
            conquests as f64 / (cells.len() * steps) as f64,
            diversity(cells.iter().map(key)).0,
            out.iter().map(|v| v.abs() as f64).sum::<f64>() / out.len() as f64,
            versus(&some, &random).0,
        ]
    };
    for (name, reach, k, q) in configs.into_iter().filter(|c| c.0.starts_with(only)) {
        let p = Params { reach, rate: DEFAULTS.rate * k, q, ..DEFAULTS };
        let got: Vec<std::sync::Mutex<[[f64; 4]; 2]>> = (0..count).map(|_| Default::default()).collect();
        parallel(count, THREADS, |i| {
            let mut a = RefWorld::new(side, side, vec![false; side * side], (first + i) as u32);
            let mut b = World::new(side, side, (first + i) as u64, if q > 0.0 { Guest::Past } else { Guest::None });
            for t in 0..steps {
                if q > 0.0 && t % 60 == 0 {
                    for _ in 0..64 {
                        let c = (a.r.next() * (side * side) as f64) as usize * 64;
                        let g = a.g[c..c + 64].to_vec();
                        a.past.extend(g);
                    }
                    let ids = (0..64).map(|_| b.cells[b.r.below(side * side)]).collect();
                    b.archive.extend::<Vec<u32>>(ids);
                }
                a.step(&p);
                b.step(&p);
            }
            let na: Vec<Net> = a.g.chunks_exact(64).map(|c| { let mut n = Net::ZERO; n.0[..52].copy_from_slice(&c[..52]); n }).collect();
            let nb = b.nets(&b.cells);
            *got[i].lock().unwrap() = [stats(&na, a.conquests), stats(&nb, b.conquests)];
        });
        let v: Vec<[[f64; 4]; 2]> = got.into_iter().map(|m| m.into_inner().unwrap()).collect();
        for (m, label) in ["conquetes_par_case", "genomes_efficaces", "score_absolu_moyen", "score_contre_hasard"].iter().enumerate() {
            let ms = |w: usize| {
                let mean = v.iter().map(|x| x[w][m]).sum::<f64>() / count as f64;
                let var = v.iter().map(|x| (x[w][m] - mean).powi(2)).sum::<f64>() / (count - 1) as f64;
                (mean, (var / count as f64).sqrt())
            };
            let (a, b) = (ms(0), ms(1));
            println!("{{\"reglage\":\"{name}\",\"mesure\":\"{label}\",\"mondes\":{count},\"reference\":[{:.5},{:.5}],\"rapide\":[{:.5},{:.5}],\"z\":{:.2}}}", a.0, a.1, b.0, b.1, (b.0 - a.0) / (a.1 * a.1 + b.1 * b.1).sqrt());
        }
    }
}

/// `study pas` : un pas du monde rapide contre le même pas écrit naïvement, depuis le même état
/// et avec les mêmes tirages, duels en double précision. Chaque case doit faire le même choix.
fn step_check() {
    for (guest, q) in [(Guest::None, 0.0), (Guest::Past, 0.25), (Guest::Past, 0.5), (Guest::Alive, 0.25), (Guest::Empty, 0.25)] {
        let (w, h) = (64usize, 48usize);
        let p = Params { q, rate: DEFAULTS.rate * 8.0, ..DEFAULTS };
        let still = Params { rate: 0.0, ..p };
        let mut a = World::new(w, h, 77, guest);
        let (mut seen, mut wrong, mut taken, mut guests) = (0, 0, 0, 0);
        for t in 0..600 {
            if t % 60 == 0 {
                let ids: Vec<u32> = (0..KEPT).map(|_| a.cells[a.r.below(w * h)]).collect();
                a.archive.extend(ids);
                a.open = a.archive.len();
            }
            if t % 5 == 0 {
                let mut fast = a.clone();
                fast.step(&still);
                let mut r = a.r.clone();
                for i in 0..w * h {
                    let me = &a.pool.nets[a.cells[i] as usize].0;
                    let far = [r.u64(), r.u64()];
                    let luck = if q > 0.0 { [r.u64(), r.u64()] } else { [u64::MAX; 2] };
                    let (mut push, mut best, mut from) = (0.0, 0.0, a.cells[i]);
                    for c in 0..8 {
                        let bits = |v: [u64; 2]| ((v[c / 4] >> (16 * (c % 4))) & 0xffff) as f64 / 65536.0;
                        if bits(luck) < q {
                            guests += 1;
                            let id = match guest {
                                Guest::Alive => a.cells[r.below(w * h)],
                                Guest::Empty => continue,
                                _ => a.archive[r.below(a.archive.len())],
                            };
                            push += duel_ref(&a.pool.nets[id as usize].0, me, 8);
                            continue;
                        }
                        let f = 1 + (bits(far) * p.reach as f64) as i32;
                        let x = ((i % w) as i32 + AROUND[c].0 * f).rem_euclid(w as i32) as usize;
                        let y = ((i / w) as i32 + AROUND[c].1 * f).rem_euclid(h as i32) as usize;
                        let id = a.cells[y * w + x];
                        let v = duel_ref(&a.pool.nets[id as usize].0, me, 8);
                        push += v;
                        if v > best {
                            best = v;
                            from = id;
                        }
                    }
                    let next = if push > p.margin * 8.0 { from } else { a.cells[i] };
                    seen += 1;
                    taken += (next != a.cells[i]) as usize;
                    wrong += (fast.pool.nets[fast.cells[i] as usize].0 != a.pool.nets[next as usize].0) as usize;
                }
            }
            a.step(&p);
        }
        println!("{{\"invitee\":\"{guest:?}\",\"q\":{q},\"cases\":{seen},\"conquises\":{taken},\"invitees_par_defi\":{:.4},\"choix_differents\":{wrong}}}", guests as f64 / (seen * 8) as f64);
    }
}

/// Tous les mondes finis d'un dossier, par nom.
fn worlds(dir: &str) -> Vec<String> {
    let mut v: Vec<String> = std::fs::read_dir(dir)
        .unwrap()
        .filter_map(|e| e.unwrap().file_name().into_string().unwrap().strip_suffix(".bin").map(String::from))
        .filter(|b| std::path::Path::new(&format!("{dir}/{b}.json")).exists())
        .collect();
    v.sort();
    v
}

/// `study attaque <dossier> [générations] [essais]` : une attaquante est optimisée contre la
/// moitié de la population finale, puis jugée contre l'autre moitié.
fn attack_cmd(dir: &str, gens: usize, tries: usize) {
    let list = worlds(dir);
    parallel(list.len(), THREADS, |i| {
        let out = format!("{dir}/{}.attaque", list[i]);
        if std::path::Path::new(&out).exists() {
            return;
        }
        let last = load(&format!("{dir}/{}.bin", list[i])).last;
        let (train, test) = last.split_at(FINAL / 2);
        let mut r = Rng::new(0xA77AC ^ list[i].bytes().fold(7u64, |h, b| h.wrapping_mul(131).wrapping_add(b as u64)));
        let mut best: Option<(Net, f64)> = None;
        let mut each = vec![];
        for _ in 0..tries {
            let b = attack(train, &mut r, gens, None);
            each.push(b.1);
            if best.as_ref().map_or(true, |x| b.1 > x.1) {
                best = Some(b);
            }
        }
        let (net, fit) = best.unwrap();
        let (s, g) = versus(&[net], test);
        // Repère : le meilleur habitant de la population contre elle-même.
        let mut own = (0usize, f64::MIN);
        for (k, n) in train.iter().enumerate() {
            let v = versus(std::slice::from_ref(n), train).0;
            if v > own.1 {
                own = (k, v);
            }
        }
        let o = versus(&train[own.0..own.0 + 1], test);
        let text = format!(
            "{{\"monde\":\"{}\",\"score\":{s:.5},\"bilan\":{g:.5},\"entrainement\":{fit:.5},\"essais\":{each:.4?},\"habitant_score\":{:.5},\"habitant_bilan\":{:.5},\"poids\":{:?}}}\n",
            list[i], o.0, o.1, &net.0[..WEIGHTS]
        );
        std::fs::write(out, text).unwrap();
    });
}

fn hazard(seed: u64, n: usize) -> Vec<Net> {
    let mut r = Rng::new(seed);
    (0..n).map(|_| Net::random(&mut r, SPREAD)).collect()
}

/// Relit les poids d'une attaquante dans son fichier.
fn attacker(path: &str) -> Net {
    let t = std::fs::read_to_string(path).unwrap_or_else(|e| panic!("{path}: {e}"));
    let w = t.split("\"poids\":[").nth(1).unwrap().split(']').next().unwrap();
    let mut n = Net::ZERO;
    for (k, v) in w.split(',').enumerate() {
        n.0[k] = v.trim().parse().unwrap();
    }
    n
}

/// `study jury <dossier> <jury> <sortie>` : chaque population finale contre des inconnues.
/// Le jury : les populations finales de mondes à part, leurs attaquantes, et 4096 réseaux au hasard.
fn jury_cmd(dir: &str, jury: &str, out: &str) {
    let (list, judges) = (worlds(dir), worlds(jury));
    let finals: Vec<Vec<Net>> =
        judges.iter().map(|b| load(&format!("{jury}/{b}.bin")).last[..256].to_vec()).collect();
    let attackers: Vec<Net> = judges.iter().map(|b| attacker(&format!("{jury}/{b}.attaque"))).collect();
    let random = hazard(424242, 4096);
    let rows: Vec<std::sync::Mutex<String>> = (0..list.len()).map(|_| Default::default()).collect();
    parallel(list.len(), THREADS, |i| {
        let me = load(&format!("{dir}/{}.bin", list[i]));
        let me = &me.last[..512];
        let pair = |v: (f64, f64)| format!("[{:.5},{:.5}]", v.0, v.1);
        let all = |it: Vec<String>| it.join(",");
        *rows[i].lock().unwrap() = format!(
            "{{\"monde\":\"{}\",\"hasard\":{},\"finales\":[{}],\"attaquantes\":[{}]}}\n",
            list[i],
            pair(versus(me, &random)),
            all(finals.iter().map(|f| pair(versus(me, f))).collect()),
            all(attackers.iter().map(|a| pair(versus(me, std::slice::from_ref(a)))).collect()),
        );
    });
    let names = judges.iter().map(|j| format!("\"{j}\"")).collect::<Vec<_>>().join(",");
    let mut text = format!("{{\"jury\":[{names}]}}\n");
    rows.into_iter().for_each(|m| text += &m.into_inner().unwrap());
    std::fs::write(out, text).unwrap();
}

/// `study bruit <dossier> <sortie>` : le site ne garde que 64 combattants par époque et rend un
/// premier verdict à la dixième. On rejoue son calcul à 10 et à 24 époques, quatre fois par
/// monde avec quatre jeux disjoints de 64, puis une fois avec les 256 réunis.
fn noise_cmd(dir: &str, out: &str) {
    let list = worlds(dir);
    let rows: Vec<std::sync::Mutex<String>> = (0..list.len()).map(|_| Default::default()).collect();
    parallel(list.len(), THREADS, |i| {
        let eras = load(&format!("{dir}/{}.bin", list[i])).eras;
        // Des équipes : deux tranches [début, taille) de l'échantillon de chaque époque.
        let teams = |k: usize| if k < 4 { ([k * 64, k * 64 + 32], 32) } else { ([0, 128], 128) };
        let cut = |m: &Mat, n: usize| -> Mat { m[..n].iter().map(|r| r[..n].to_vec()).collect() };
        let mut all = [vec![], vec![]];
        for k in 0..5 {
            let (at, size) = teams(k);
            let team = |h: usize| -> Vec<&[Net]> { eras.iter().map(|e| &e[at[h]..][..size]).collect() };
            let (a, b) = (tournament(&team(0)), tournament(&team(1)));
            for (t, n) in [10, eras.len()].into_iter().enumerate() {
                let s = shares(energies(&cut(&a, n), &cut(&b, n))).unwrap_or([0.0; 3]);
                all[t].push(format!("[{:.4},{:.4},{:.4},{:.4}]", s[0], s[1], s[2], (a[n - 1][0] + b[n - 1][0]) / 2.0));
            }
        }
        *rows[i].lock().unwrap() =
            format!("{{\"monde\":\"{}\",\"dix\":[{}],\"toutes\":[{}]}}\n", list[i], all[0].join(","), all[1].join(","));
    });
    std::fs::write(out, rows.into_iter().map(|m| m.into_inner().unwrap()).collect::<String>()).unwrap();
}

/// `study repere` : jusqu'où peut monter un réseau de 52 poids contre des inconnus tirés au hasard ?
fn landmark(gens: usize) {
    let (train, test) = (hazard(5150, 1024), hazard(424242, 4096));
    parallel(8, 8, |i| {
        let (n, fit) = attack(&train, &mut Rng::new(900 + i as u64), gens, None);
        let v = versus(&[n], &test);
        println!("{{\"essai\":{i},\"entrainement\":{fit:.4},\"score\":{:.4},\"bilan\":{:.4}}}", v.0, v.1);
    });
}

fn main() {
    // Priorité basse : l'ordinateur sert à autre chose pendant l'étude.
    unsafe { SetPriorityClass(GetCurrentProcess(), 0x4000) };
    let a: Vec<String> = std::env::args().collect();
    let int = |i: usize, d: usize| a.get(i).map_or(d, |v| v.parse().unwrap());
    match a.get(1).map(|s| s.as_str()) {
        Some("check") => check(&a[2]),
        Some("bench") => bench(),
        Some("pas") => step_check(),
        Some("fidele") => faithful(int(2, 24), int(3, 1000), &std::env::args().nth(4).unwrap_or_default()),
        Some("run") => run_all(jobs_of(&a[2..])),
        Some("lot") => run_all(
            std::fs::read_to_string(&a[2])
                .unwrap()
                .lines()
                .filter(|l| !l.trim().is_empty() && !l.starts_with('#'))
                .flat_map(|l| jobs_of(&l.split_whitespace().map(String::from).collect::<Vec<_>>()))
                .collect(),
        ),
        Some("attaque") => attack_cmd(&a[2], int(3, 400), int(4, 3)),
        Some("jury") => jury_cmd(&a[2], &a[3], &a[4]),
        Some("bruit") => noise_cmd(&a[2], &a[3]),
        Some("repere") => landmark(int(2, 400)),
        _ => eprintln!("commandes : check, bench, pas, fidele, run, lot, attaque, jury, bruit, repere"),
    }
}

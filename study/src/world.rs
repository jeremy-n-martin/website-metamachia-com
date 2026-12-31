//! Le monde. `RefWorld` refait src/world.ts tirage par tirage ; `World` suit les
//! mêmes règles, plus vite : chaque génome n'est stocké qu'une fois, un duel déjà
//! joué est relu dans un cache, et les autres se jouent par huit.
use crate::net::*;

#[derive(Clone, Copy, Debug)]
pub struct Params {
    pub reach: usize,
    pub margin: f64,
    pub rate: f64,
    pub strength: f64,
    /// Probabilité qu'une des huit rivales soit remplacée par une invitée.
    pub q: f64,
}
pub const DEFAULTS: Params = Params { reach: 3, margin: 0.07, rate: 0.00007, strength: 0.6, q: 0.0 };

pub const AROUND: [(i32, i32); 8] =
    [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)];

// ------------------------------------------------------------------- Référence

pub struct RefWorld {
    pub w: usize,
    pub h: usize,
    pub wall: Vec<bool>,
    pub g: Vec<f32>,
    pub r: Mulberry,
    /// Archives (ligue) : génomes à 64 nombres, comme dans src/world.ts.
    pub past: Vec<f32>,
    pub conquests: u64,
}
const STRIDE: usize = 64;

impl RefWorld {
    pub fn new(w: usize, h: usize, wall: Vec<bool>, seed: u32) -> RefWorld {
        let mut r = Mulberry(seed);
        let mut g = vec![0f32; w * h * STRIDE];
        for i in 0..w * h {
            for k in 0..WEIGHTS {
                g[i * STRIDE + k] = (r.gauss() * SPREAD) as f32;
            }
        }
        RefWorld { w, h, wall, g, r, past: vec![], conquests: 0 }
    }
    pub fn step(&mut self, p: &Params) {
        let (w, h) = (self.w, self.h);
        let mut g2 = self.g.clone();
        for i in 0..w * h {
            if self.wall[i] {
                continue;
            }
            let (mut from, mut best, mut push) = (i, 0.0, 0.0);
            for c in 0..RIVALS {
                let far = 1 + (self.r.next() * p.reach as f64).floor() as i32;
                if p.q > 0.0 && self.r.next() < p.q && !self.past.is_empty() {
                    let k = (self.r.next() * (self.past.len() / STRIDE) as f64) as usize * STRIDE;
                    push += duel_ref(&self.past[k..k + WEIGHTS], &self.g[i * STRIDE..], 8);
                    continue;
                }
                let x = ((i % w) as i32 + AROUND[c].0 * far).rem_euclid(w as i32) as usize;
                let y = ((i / w) as i32 + AROUND[c].1 * far).rem_euclid(h as i32) as usize;
                let j = y * w + x;
                if self.wall[j] {
                    continue;
                }
                // Deux réseaux identiques font exactement 0 : inutile de jouer.
                let (a, b) = (&self.g[j * STRIDE..][..WEIGHTS], &self.g[i * STRIDE..][..WEIGHTS]);
                let s = if a == b { 0.0 } else { duel_ref(a, b, 8) };
                push += s;
                if s > best {
                    best = s;
                    from = j;
                }
            }
            if push <= p.margin * RIVALS as f64 {
                from = i;
            }
            if from != i {
                self.conquests += 1;
                for k in 0..WEIGHTS {
                    let mut v = self.g[from * STRIDE + k] as f64;
                    if self.r.next() < p.rate {
                        v = (v + self.r.gauss() * p.strength).clamp(-LIMIT, LIMIT);
                    }
                    g2[i * STRIDE + k] = v as f32;
                }
            }
        }
        self.g = g2;
    }
}

// --------------------------------------------------------------------- Rapide

/// Qui remplace une rivale vivante, avec la probabilité q.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Guest {
    /// Personne : le monde du site.
    None,
    /// Un fossile de ce monde, d'une époque passée tirée au sort.
    Past,
    /// Une case vivante tirée au sort n'importe où dans ce monde.
    Alive,
    /// Personne : la place reste vide et ne rapporte rien.
    Empty,
    /// Un réseau d'un jeu fixe donné d'avance (tirés au hasard, ou d'un autre monde).
    Fixed,
}

#[derive(Clone)]
pub struct Pool {
    pub nets: Vec<Net>,
    pub founder: Vec<u32>,
    free: Vec<u32>,
}
impl Pool {
    pub fn add(&mut self, n: Net, founder: u32) -> u32 {
        if let Some(i) = self.free.pop() {
            self.nets[i as usize] = n;
            self.founder[i as usize] = founder;
            i
        } else {
            self.nets.push(n);
            self.founder.push(founder);
            self.nets.len() as u32 - 1
        }
    }
}

const CACHE_BITS: u32 = 15;
const NO_JOB: u32 = u32::MAX;

/// Un duel déjà joué ; `job` désigne un duel en attente dans le bloc courant.
#[derive(Clone, Copy)]
struct Entry {
    key: u64,
    val: f32,
    job: u32,
}
impl Entry {
    const EMPTY: Entry = Entry { key: 0, val: 0.0, job: NO_JOB };
}

#[derive(Clone)]
pub struct World {
    pub w: usize,
    pub h: usize,
    pub cells: Vec<u32>,
    next: Vec<u32>,
    pub pool: Pool,
    pub guest: Guest,
    /// Fossiles de la ligue, époque après époque, ou jeu fixe.
    pub archive: Vec<u32>,
    /// Jeu fixe : seuls les `open` premiers réseaux sont ouverts.
    pub open: usize,
    pub r: Rng,
    pub time: usize,
    pub conquests: u64,
    pub played: u64,
    pub asked: u64,
    gap: u64,
    rate: f64,
    cache: Vec<Entry>,
    limit: usize,
}

impl World {
    pub fn new(w: usize, h: usize, seed: u64, guest: Guest) -> World {
        let mut r = Rng::new(seed);
        let n = w * h;
        let mut pool = Pool { nets: Vec::new(), founder: Vec::new(), free: Vec::new() };
        let cells: Vec<u32> =
            (0..n).map(|i| pool.add(Net::random(&mut r, SPREAD), i as u32)).collect();
        World {
            w,
            h,
            next: cells.clone(),
            cells,
            pool,
            guest,
            archive: vec![],
            open: 0,
            r,
            time: 0,
            conquests: 0,
            played: 0,
            asked: 0,
            gap: 0,
            rate: -1.0,
            cache: vec![Entry::EMPTY; 1 << CACHE_BITS],
            limit: n + n / 2,
        }
    }

    /// Nombre de poids copiés sans erreur avant la prochaine mutation.
    fn draw_gap(&mut self) -> u64 {
        if self.rate <= 0.0 {
            return u64::MAX;
        }
        ((1.0 - self.r.f64()).ln() / (1.0 - self.rate).ln()) as u64
    }

    fn sweep(&mut self) {
        let mut live = vec![false; self.pool.nets.len()];
        for &c in self.cells.iter().chain(&self.archive) {
            live[c as usize] = true;
        }
        self.pool.free = (0..live.len() as u32).rev().filter(|&i| !live[i as usize]).collect();
        self.cache.fill(Entry::EMPTY);
        self.limit = (live.len() - self.pool.free.len()) + self.cells.len() / 2;
    }

    pub fn step(&mut self, p: &Params) {
        let (w, h, n) = (self.w, self.h, self.w * self.h);
        if self.rate != p.rate {
            self.rate = p.rate;
            self.gap = self.draw_gap();
        }
        if self.pool.nets.len() - self.pool.free.len() > self.limit {
            self.sweep();
        }
        const BLOCK: usize = 256;
        let threshold = (p.margin * RIVALS as f64) as f32;
        let mut score = [[0f32; 8]; BLOCK];
        let mut who = [[0u32; 8]; BLOCK]; // u32::MAX : invitée, ne peut pas se copier
        let mut jobs: Vec<(u32, u32)> = Vec::with_capacity(BLOCK * 8);
        let mut slots: Vec<u32> = Vec::with_capacity(BLOCK * 8);
        let mut wait: Vec<(u32, u32, f32)> = Vec::with_capacity(BLOCK * 8);
        let mut res: Vec<f32> = Vec::with_capacity(BLOCK * 8 + 8);
        let (wi, hi_) = (w as i32, h as i32);
        let reach = p.reach as u32;
        for start in (0..n).step_by(BLOCK) {
            let end = (start + BLOCK).min(n);
            // Toutes les époques gardées ont le même effectif : un seul tirage suffit.
            let guests = match self.guest {
                Guest::None => &[][..],
                Guest::Past => &self.archive[..],
                Guest::Fixed => &self.archive[..self.open],
                Guest::Alive | Guest::Empty => &self.cells[..],
            };
            let q32 = if guests.is_empty() { 0 } else { (p.q * 65536.0) as u32 };
            jobs.clear();
            slots.clear();
            wait.clear();
            for i in start..end {
                let b = i - start;
                let me = self.cells[i];
                let (x, y) = ((i % w) as i32, (i / w) as i32);
                let far = [self.r.u64(), self.r.u64()];
                let luck = if q32 > 0 { [self.r.u64(), self.r.u64()] } else { [u64::MAX; 2] };
                for c in 0..8 {
                    let sh = (c & 3) * 16;
                    let f = 1 + ((((far[c >> 2] >> sh) as u32 & 0xffff) * reach) >> 16) as i32;
                    let (mut xx, mut yy) = (x + AROUND[c].0 * f, y + AROUND[c].1 * f);
                    if xx < 0 || xx >= wi || yy < 0 || yy >= hi_ {
                        xx = xx.rem_euclid(wi);
                        yy = yy.rem_euclid(hi_);
                    }
                    let mut other = self.cells[(yy * wi + xx) as usize];
                    let mut parent = other;
                    if q32 > 0 && ((luck[c >> 2] >> sh) as u32 & 0xffff) < q32 {
                        other = if self.guest == Guest::Empty { me } else { guests[self.r.below(guests.len())] };
                        parent = u32::MAX;
                    }
                    who[b][c] = parent;
                    // Le duel de B contre A vaut l'opposé de celui de A contre B.
                    let (lo, hi) = (me.min(other), me.max(other));
                    let flip = ((other > me) as u32) << 31;
                    let key = ((lo as u64) << 32 | hi as u64) + 1;
                    let slot = (key.wrapping_mul(0x9E37_79B9_7F4A_7C15) >> (64 - CACHE_BITS)) as usize;
                    let e = &mut self.cache[slot];
                    let same = other == me;
                    // Sans branche imprévisible : le cas courant est une réponse déjà connue.
                    score[b][c] = f32::from_bits((e.val.to_bits() ^ flip) & (same as u32).wrapping_sub(1));
                    if !(same | ((e.key == key) & (e.job == NO_JOB))) {
                        let sign = if flip == 0 { 1.0 } else { -1.0 };
                        if e.key != key {
                            *e = Entry { key, val: 0.0, job: jobs.len() as u32 };
                            jobs.push((lo, hi));
                            slots.push(slot as u32);
                        }
                        wait.push(((b * 8 + c) as u32, e.job, sign));
                    }
                }
            }
            duels(&self.pool.nets, &jobs, &mut res);
            self.asked += ((end - start) * 8) as u64;
            self.played += jobs.len() as u64;
            for (j, &slot) in slots.iter().enumerate() {
                let e = &mut self.cache[slot as usize];
                if e.job == j as u32 {
                    e.val = res[j];
                    e.job = NO_JOB;
                }
            }
            for &(at, j, sign) in &wait {
                score[at as usize / 8][at as usize % 8] = sign * res[j as usize];
            }
            for i in start..end {
                let b = i - start;
                let (mut best, mut push, mut from) = (0f32, 0f32, u32::MAX);
                for c in 0..8 {
                    let s = score[b][c];
                    push += s;
                    let better = (s > best) & (who[b][c] != u32::MAX);
                    best = if better { s } else { best };
                    from = if better { who[b][c] } else { from };
                }
                self.next[i] = if (push > threshold) & (from != u32::MAX) {
                    self.conquests += 1;
                    if self.gap >= WEIGHTS as u64 {
                        self.gap -= WEIGHTS as u64;
                        from
                    } else {
                        self.mutate(from, p.strength)
                    }
                } else {
                    self.cells[i]
                };
            }
        }
        std::mem::swap(&mut self.cells, &mut self.next);
        self.time += 1;
    }

    /// Copie fautive. Chaque poids copié a la probabilité `rate` de changer : plutôt que
    /// de tirer 52 fois, `gap` compte les poids recopiés sans erreur d'ici la prochaine.
    fn mutate(&mut self, from: u32, strength: f64) -> u32 {
        let mut net = self.pool.nets[from as usize];
        let mut at = self.gap;
        while at < WEIGHTS as u64 {
            let v = net.0[at as usize] as f64 + self.r.gauss() * strength;
            net.0[at as usize] = v.clamp(-LIMIT, LIMIT) as f32;
            at = at.saturating_add(1).saturating_add(self.draw_gap());
        }
        self.gap = at - WEIGHTS as u64;
        let f = self.pool.founder[from as usize];
        self.pool.add(net, f)
    }

    pub fn nets(&self, ids: &[u32]) -> Vec<Net> {
        ids.iter().map(|&i| self.pool.nets[i as usize]).collect()
    }
    /// Sème un disque d'un réseau marqué d'une lignée, comme `drop` de world.ts.
    pub fn drop(&mut self, net: &Net, x: f64, y: f64, radius: f64, tag: u32) {
        let id = self.pool.add(*net, tag);
        for i in 0..self.cells.len() {
            let mut dx = ((i % self.w) as f64 + 0.5 - x).abs();
            let mut dy = ((i / self.w) as f64 + 0.5 - y).abs();
            dx = dx.min(self.w as f64 - dx);
            dy = dy.min(self.h as f64 - dy);
            if dx.hypot(dy) <= radius {
                self.cells[i] = id;
            }
        }
    }
    pub fn share(&self, tag: u32) -> f64 {
        self.cells.iter().filter(|&&c| self.pool.founder[c as usize] == tag).count() as f64
            / self.cells.len() as f64
    }
}

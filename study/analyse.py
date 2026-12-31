"""Des mondes simulés aux chiffres du rapport.

Usage : python study/analyse.py <dossier des données>
Écrit study/results/*.json. L'unité de répétition est toujours le monde : on
rééchantillonne des graines, jamais des duels.
"""
import collections, glob, json, os, sys
import numpy as np

DATA = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "results")
rng = np.random.default_rng(20261231)
BOOT = 10000


def worlds(folder):
    """{condition: {graine: monde}}"""
    d = collections.defaultdict(dict)
    for f in sorted(glob.glob(f"{DATA}/{folder}/*.json")):
        r = json.load(open(f))
        d[r["cond"]][r["seed"]] = r
        a = f[:-5] + ".attaque"
        if os.path.exists(a):
            r["attaque"] = json.load(open(a))
    return d


def tri(v, n):
    m = np.zeros((n, n))
    m[np.tril_indices(n, -1)] = v
    return m - m.T


win = lambda bilan: (np.asarray(bilan) + 1) * 50  # bilan (victoires - défaites) → % de victoires


def past(r):
    """La population finale contre son propre passé, en % de victoires."""
    n = r["eras"]
    a, b = tri(r["m1"], n)[-1, :-1], tri(r["m2"], n)[-1, :-1]
    m = (a + b) / 2
    # La pire époque est choisie sur un tournoi et mesurée sur l'autre : sinon le
    # hasard du tirage fabrique une pire époque dans tous les mondes.
    worst = (b[np.argmin(a)] + a[np.argmin(b)]) / 2
    return dict(premier_jour=win(m[0]), passe_moyen=win(m.mean()), pire_epoque=win(worst))


def jury(folder, name="jury.jsonl"):
    """Résultat de chaque monde contre le jury, à poids égal entre conditions du jury."""
    path = f"{DATA}/{folder}-{name}"
    if not os.path.exists(path):
        return {}
    lines = [json.loads(l) for l in open(path)]
    who = [j.rsplit("-", 1)[0] for j in lines[0]["jury"]]
    kinds = sorted(set(who))
    out = {}
    for r in lines[1:]:
        cond, seed = r["monde"].rsplit("-", 1)
        f, a = np.array(r["finales"]), np.array(r["attaquantes"])
        by = lambda m, col: {k: float(np.mean([m[i, col] for i in range(len(who)) if who[i] == k])) for k in kinds}
        fin, att = by(f, 1), by(a, 0)
        out[cond, int(seed)] = dict(
            inconnues=win(np.mean(list(fin.values()))),
            attaquantes_etrangeres=float(np.mean(list(att.values()))),
            hasard=win(r["hasard"][1]),
            **{"contre " + k: win(v) for k, v in fin.items()},
        )
    return out


def measures(folder):
    d, j = worlds(folder), jury(folder)
    table = collections.defaultdict(dict)
    for c, seeds in d.items():
        for s, r in seeds.items():
            e = r["energies"]
            late = lambda k: float(np.mean(r[k][-6:]))
            row = past(r)
            row.update(
                e_progres=e[0] * np.sign(e[3]), e_hauts_bas=e[1], e_manege=e[2],
                pente=e[3] * (r["eras"] - 1) * 50,  # points de % gagnés de la première à la dernière époque
                fondateurs=late("founders"), plus_grand=late("top") * 100,
                conquetes=late("conquests") * 100, semblables=late("same") * 100,
            )
            for k, v in zip(("progres", "hauts_bas", "manege"), r["shares"]):
                row["part_" + k] = np.nan if v is None else v * 100
            for k, v in zip(("progres", "hauts_bas", "manege"), r["shares_site"]):
                row["site_" + k] = np.nan if v is None else v * 100
            if "attaque" in r:
                row["exploitabilite"] = r["attaque"]["score"]
                row["exploit_victoires"] = win(r["attaque"]["bilan"])
            row.update(j.get((c, s), {}))
            table[c][s] = {k: float(v) for k, v in row.items()}
    return table


def interval(v, level=95):
    """Moyenne et intervalle par rééchantillonnage des mondes."""
    v = np.asarray([x for x in v if np.isfinite(x)], float)
    m = v[rng.integers(0, len(v), (BOOT, len(v)))].mean(1)
    a = (100 - level) / 2
    return [round(float(x), 4) for x in (v.mean(), *np.percentile(m, [a, 100 - a]))]


def compare(table, a, b, key, level=99):
    """Écart a - b, apparié par graine (même premier jour)."""
    seeds = sorted(set(table[a]) & set(table[b]))
    return interval([table[a][s][key] - table[b][s][key] for s in seeds], level) + [len(seeds)]


def pooled_shares(rows):
    """Parts calculées sur les énergies moyennes : la moyenne de rapports bruités est biaisée."""
    e = np.array([[r["e_progres"], r["e_hauts_bas"], r["e_manege"]] for r in rows])
    def f(x):
        p, m, c = x.mean(0)
        if p < 0:
            p, m = 0, m - p
        p, m, c = max(p, 0), max(m, 0), max(c, 0)
        t = p + m + c
        return np.array([p, m, c]) / t * 100, np.sqrt(t) * 50
    full, amp = f(e)
    bs = [f(e[rng.integers(0, len(e), len(e))]) for _ in range(2000)]
    ci = np.percentile([b[0] for b in bs], [2.5, 97.5], axis=0)
    ca = np.percentile([b[1] for b in bs], [2.5, 97.5])
    names = ("progres", "hauts_bas", "manege")
    out = {n: [round(float(full[i]), 1), round(float(ci[0][i]), 1), round(float(ci[1][i]), 1)] for i, n in enumerate(names)}
    out["amplitude_points"] = [round(float(amp), 2), round(float(ca[0]), 2), round(float(ca[1]), 2)]
    return out


def save(name, data):
    os.makedirs(OUT, exist_ok=True)
    path = f"{OUT}/{name}.json"
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    open(path, "w", encoding="utf8", newline="\n").write(text + "\n")
    print(f"{name}.json : {len(text) / 1024:.1f} Ko")


def show(table, keys):
    for c in sorted(table):
        rows = list(table[c].values())
        print(f"{c:26s} {len(rows):3d}", " ".join(f"{k}={np.nanmean([r.get(k, np.nan) for r in rows]):.3g}±{np.nanstd([r.get(k, np.nan) for r in rows]) / max(1, len(rows)) ** .5:.2g}" for k in keys))


SEUIL = dict(pire_epoque=2, inconnues=2, exploitabilite=0.05)
BON = dict(pire_epoque=1, inconnues=1, exploitabilite=-1)  # sens favorable


def verdict(key, mean, lo, hi):
    """La règle du plan, mot pour mot."""
    g, t = BON[key], SEUIL[key]
    mean, lo, hi = (mean, lo, hi) if g > 0 else (-mean, -hi, -lo)
    if lo > 0:
        return "oui" if mean > t else "réel mais petit"
    if lo <= 0 <= hi and hi < t:
        return "non"
    if hi < 0:
        return "contraire"
    return "indécis"


KEYS = ["pire_epoque", "inconnues", "exploitabilite", "exploit_victoires", "passe_moyen", "premier_jour", "hasard",
        "attaquantes_etrangeres", "pente", "fondateurs", "plus_grand", "semblables", "conquetes"]


def describe(table, order=None):
    out = []
    for c in order or sorted(table):
        rows = [table[c][s] for s in sorted(table[c])]
        extra = sorted(k for k in rows[0] if k.startswith("contre "))
        out.append(dict(
            condition=c, mondes=len(rows),
            mesures={k: interval([r[k] for r in rows]) for k in KEYS + extra if k in rows[0]},
            parts=pooled_shares(rows),
            valeurs={k: [round(r[k], 3) for r in rows] for k in SEUIL if k in rows[0]},
        ))
    return out


def comparisons(table, pairs, keys, level):
    out = []
    for a, b in pairs:
        for k in keys:
            m, lo, hi, n = compare(table, a, b, k, level)
            row = dict(a=a, b=b, mesure=k, ecart=m, bas=lo, haut=hi, niveau=level, mondes=n)
            if k in SEUIL:
                row["verdict"] = verdict(k, m, lo, hi)
            out.append(row)
    return out


def matrices(folder, conds):
    """Tableau moyen entre époques, en % de victoires, triangle du bas ligne par ligne."""
    d = worlds(folder)
    out = {}
    for c in conds:
        rs = list(d[c].values())
        m = np.mean([(np.array(r["m1"]) + r["m2"]) / 2 for r in rs], 0)
        first = d[c][min(d[c])]
        out[c] = dict(moyenne=[round(float(v), 1) for v in win(m)],
                      exemple=[round(float(v), 1) for v in win((np.array(first["m1"]) + first["m2"]) / 2)],
                      graine_exemple=min(d[c]))
    r = rs[0]
    return dict(generations=[i * r["span"] for i in range(r["eras"])], tableaux=out)


def split(m):
    """Les trois tableaux orthogonaux de `split` dans src/fossils.ts."""
    n = len(m)
    level, t = m.mean(1), np.arange(n) - (n - 1) / 2
    slope = (level * t).sum() / (t * t).sum()
    rest = level - slope * t
    return slope, slope * (t[:, None] - t), rest[:, None] - rest, m - level[:, None] + level


def energies(a, b):
    a, b = split(a), split(b)
    return dict(e_progres=float((a[1] * b[1]).mean() * np.sign(a[0] + b[0])), e_hauts_bas=float((a[2] * b[2]).mean()), e_manege=float((a[3] * b[3]).mean()))


def courbes(folder="A"):
    """Exploré après le plan : où est le progrès, et contre qui ?"""
    out = {}
    for c, seeds in worlds(folder).items():
        ms = [((tri(r["m1"], r["eras"]), tri(r["m2"], r["eras"]))) for r in seeds.values()]
        w = np.array([win((a + b) / 2) for a, b in ms])
        n = w.shape[1]
        curve = lambda f: [[round(x, 2) for x in interval(f(k))] for k in range(1, n)]
        out[c] = dict(
            contre_premier_jour=curve(lambda k: w[:, k, 0]),
            # Avance sur l'époque d'il y a k époques, sans compter le premier jour.
            selon_anciennete=[[round(x, 2) for x in interval(np.mean([w[:, i, i - k] for i in range(k + 1, n)], 0))] for k in range(1, n - 1)],
            parts_sans_premier_jour=pooled_shares([energies(a[1:, 1:], b[1:, 1:]) for a, b in ms]),
            parts_dix_epoques=pooled_shares([energies(a[:10, :10], b[:10, :10]) for a, b in ms]),
            parts_dix_epoques_sans_premier_jour=pooled_shares([energies(a[1:11, 1:11], b[1:11, 1:11]) for a, b in ms]),
        )
    return out


def repliques():
    """L'avance sur le passé, par ancienneté en générations : série A, jury, mondes longs."""
    def lead(folder, cond, lags):
        out = {}
        for s, r in worlds(folder)[cond].items():
            w = win((tri(r["m1"], r["eras"]) + tri(r["m2"], r["eras"])) / 2)
            out[s] = np.mean([np.mean([w[i, i - k] for i in range(k + 1, len(w))]) for k in lags])
        return out
    names = dict(site="aucune-q0-p3-m1", ligue="passe-q0.25-p3-m1", lointaines="vivante-q0.25-p3-m1")
    short = [(1, 2, 3), (11, 12, 13), (17, 18, 19, 20, 21)]
    rows = []
    # Dans C, une époque dure 960 générations au lieu de 240.
    for folder, span, bands in (("A", 240, short), ("jury", 240, short), ("C", 960, [(1,), (3,), (4, 5), tuple(range(10, 15)), tuple(range(17, 22))])):
        for lags in bands:
            v = {k: lead(folder, c, lags) for k, c in names.items()}
            gap = lambda a, b: [round(x, 2) for x in interval([v[a][s] - v[b][s] for s in sorted(v[a])])]
            rows.append(dict(serie=folder, mondes=len(v["site"]), generations=[lags[0] * span, lags[-1] * span],
                             **{k: [round(z, 2) for z in interval(list(x.values()))] for k, x in v.items()},
                             ligue_moins_site=gap("ligue", "site"), ligue_moins_lointaines=gap("ligue", "lointaines")))
    return rows


def ligue():
    t = measures("A")
    q = lambda n: f"passe-q{n}-p3-m1"
    v = lambda n: f"vivante-q{n}-p3-m1"
    base, order = "aucune-q0-p3-m1", None
    order = [base, q(0.25), v(0.25), "vide-q0.25-p3-m1", "hasard-q0.25-p3-m1", q(0.5), v(0.5)]
    main = list(SEUIL)
    save("ligue", dict(
        conditions=describe(t, order),
        principales=comparisons(t, [(q(0.25), base), (q(0.25), v(0.25))], main, 99),
        secondaires=comparisons(t, [(v(0.25), base), ("vide-q0.25-p3-m1", base), ("hasard-q0.25-p3-m1", base), (q(0.25), "vide-q0.25-p3-m1"),
                                    (q(0.5), base), (q(0.5), v(0.5)), (v(0.5), base)], main + ["hasard", "passe_moyen", "premier_jour", "attaquantes_etrangeres"], 95),
        repere=[json.loads(l) for l in open(f"{DATA}/repere.jsonl")],
    ))
    save("epoques", matrices("A", order[:3]))
    save("courbes", dict(generations_par_epoque=240, conditions=courbes(),
         # Les mêmes écarts dans des mondes qui n'ont pas servi à les remarquer.
         repliques=repliques()))


def lois():
    t = measures("B")
    cells, reach, rate = [], [1, 2, 3, 4, 6, 8, 12], ["0.125", "1", "8", "32"]
    keys = ["plus_grand", "fondateurs", "conquetes", "semblables", "exploitabilite", "inconnues", "hasard", "passe_moyen", "pire_epoque", "pente"]
    for p in reach:
        for k in rate:
            rows = list(t[f"aucune-q0-p{p}-m{k}"].values())
            cells.append(dict(portee=p, mutation=float(k), mondes=len(rows), **{x: round(float(np.mean([r[x] for r in rows])), 3) for x in keys}, parts=pooled_shares(rows)))
    # Analyse de variance à deux facteurs : qui décide, de la portée ou des mutations ?
    var = {}
    for x in keys + ["log_amplitude"]:
        get = lambda r: 0.5 * np.log(max(1e-9, abs(r["e_progres"]) + max(r["e_hauts_bas"], 0) + max(r["e_manege"], 0))) if x == "log_amplitude" else np.log(r[x]) if x == "fondateurs" else r[x]
        y = np.array([[[get(r) for r in t[f"aucune-q0-p{p}-m{k}"].values()] for k in rate] for p in reach])
        g, n = y.mean(), y.shape[2]
        tot = ((y - g) ** 2).sum()
        a = len(rate) * n * ((y.mean((1, 2)) - g) ** 2).sum()
        b = len(reach) * n * ((y.mean((0, 2)) - g) ** 2).sum()
        ab = n * ((y.mean(2) - g) ** 2).sum() - a - b
        var[x] = dict(zip(("portee", "mutation", "ensemble", "hasard"), [round(float(v / tot * 100), 1) for v in (a, b, ab, tot - a - b - ab)]))
    save("lois", dict(cases=cells, variance=var))


def long():
    t = measures("C")
    b, q, v = "aucune-q0-p3-m1", "passe-q0.25-p3-m1", "vivante-q0.25-p3-m1"
    save("temps-long", dict(conditions=describe(t, [b, q, v]), comparaisons=comparisons(t, [(q, b), (q, v), (v, b)], list(SEUIL) + ["hasard", "passe_moyen"], 95), **matrices("C", [b, q, v])))


def reveil():
    d = collections.defaultdict(list)
    for f in sorted(glob.glob(f"{DATA}/D/*.reveil")):
        r = json.load(open(f))
        d[r["cond"]].append(np.array(r["reveils"]))
    out = {}
    for c, ws in d.items():
        w = np.array(ws)  # monde × réveil × (époque, score, victoires, départ, pic, fin, âge)
        anc, nat = w[:, :-1], w[:, -1]
        corr = [np.corrcoef(x[:, 2], x[:, 5])[0, 1] for x in anc if x[:, 5].std() > 0]
        rank = lambda v: np.argsort(np.argsort(v))
        spear = [np.corrcoef(rank(x[:, 2]), rank(x[:, 5]))[0, 1] for x in anc if x[:, 5].std() > 0]
        out[c] = dict(
            mondes=len(ws),
            victoires=interval((anc[:, :, 2] * 100).mean(1)),
            part_finale=interval((anc[:, :, 5] * 100).mean(1)),
            pic=interval((anc[:, :, 4] * 100).mean(1)),
            eteints=interval((anc[:, :, 5] == 0).mean(1) * 100),
            au_moins_10=interval((anc[:, :, 5] >= 0.1).mean(1) * 100),
            tiers=interval((anc[:, :, 4] >= 1 / 3).mean(1) * 100),
            temoin_part_finale=interval(nat[:, 5] * 100),
            correlation=interval(corr), correlation_rangs=interval(spear),
            points=[[int(e), round(v * 100, 1), round(p * 100, 2), round(f * 100, 2)] for x in anc for e, _, v, _, p, f, _ in x],
        )
    # Exploré après le plan : une attaquante optimisée sur place, semée de la même façon.
    p = collections.defaultdict(list)
    for f in sorted(glob.glob(f"{DATA}/F/*.parasite")):
        r = json.load(open(f))
        p[r["cond"]].append(np.array(r["reveils"]))
    save("reveil", dict(ancetres=out, attaquantes={c: dict(
        mondes=len(ws),
        victoires=interval([x[:, 2].mean() * 100 for x in ws]),
        part_finale=interval([x[:, 5].mean() * 100 for x in ws]),
        pic=interval([x[:, 4].mean() * 100 for x in ws]),
        eteints=interval([(x[:, 5] == 0).mean() * 100 for x in ws]),
        points=[[round(float(v), 1) for v in (y[2] * 100, y[4] * 100, y[5] * 100, y[6])] for x in ws for y in x],
    ) for c, ws in p.items()}))


def verification():
    v = json.load(open(f"{DATA}/verif2.json"))
    v["mondes_rapides"] = [json.loads(l) for f in ("fidele-200", "fidele-ligue-800") for l in open(f"{DATA}/{f}.jsonl")]
    v["pas_a_pas"] = [json.loads(l) for l in open(f"{DATA}/pas.jsonl")]
    conv = {}
    for c in ("aucune", "passe", "vivante"):
        pair = [[json.load(open(f))["score"], json.load(open(f.replace("Aconv", "A")))["score"]] for f in sorted(glob.glob(f"{DATA}/Aconv/{c}*.attaque"))]
        conv[c] = dict(mondes=len(pair), generations_400=round(float(np.mean([p[1] for p in pair])), 3), generations_1600=round(float(np.mean([p[0] for p in pair])), 3))
    v["attaquante_quatre_fois_plus_longue"] = conv
    save("verification", v)


def taille():
    """Exploré après le plan : que devient la carte quand le monde rapetisse ?"""
    out = []
    for c, seeds in {**worlds("E"), **{"c256-" + c: s for c, s in worlds("B").items() if c.endswith("-m1")}}.items():
        rows = list(seeds.values())
        size, _, _, p, _ = c.split("-")
        pick = lambda k, e: [r[k][e] * 100 for r in rows]
        out.append(dict(
            cote=int(size[1:]), portee=int(p[1:]), mondes=len(rows),
            # Part de la plus grande lignée, et des duels presque nuls, à trois moments.
            plus_grande={str(g): interval(pick("top", g // 240)) for g in (480, 1920, 5520)},
            semblables={str(g): interval(pick("same", g // 240)) for g in (480, 1920, 5520)},
            un_seul_empire={str(g): round(float(np.mean([r["same"][g // 240] > 0.9 for r in rows])) * 100) for g in (480, 1920, 5520)},
        ))
    save("taille", sorted(out, key=lambda r: (r["cote"], r["portee"])))


def called(parts):
    """Le verdict du site : la plus grande part, si elle dépasse la suivante de 10 points."""
    o = np.argsort(parts)[::-1]
    return ("progres", "hauts_bas", "manege")[o[0]] if parts[o[0]] - parts[o[1]] > 10 else "aucun"


def site():
    """Ce que valent les verdicts affichés, avec 64 combattants par époque."""
    d = collections.defaultdict(list)
    for l in open(f"{DATA}/A-bruit.jsonl"):
        r = json.loads(l)
        d[r["monde"].rsplit("-", 1)[0]].append([np.array(r[k]) * [100, 100, 100, 50] + [0, 0, 0, 50] for k in ("dix", "toutes")])
    out = {}
    for c, ws in d.items():
        w = np.array(ws)  # monde × (10, 24 époques) × (4 tirages de 64, puis les 256) × (parts, premier jour)
        names = ["progres", "hauts_bas", "manege", "aucun"]
        v = np.array([[[called(x[:3]) for x in n] for n in m] for m in w])
        res = {}
        for t, when in enumerate(("dix_epoques", "vingt_quatre_epoques")):
            small, big = v[:, t, :4], v[:, t, 4]
            pairs = [(m[i], m[j]) for m in small for i in range(4) for j in range(i)]
            res[when] = dict(
                verdicts={n: round(float((small == n).mean() * 100), 1) for n in names},
                verdicts_256={n: round(float((big == n).mean() * 100), 1) for n in names},
                # Même monde, mêmes époques, 64 autres habitants : le site dit-il la même chose ?
                accord_entre_tirages=interval([np.mean([m[i] == m[j] for i in range(4) for j in range(i)]) * 100 for m in small]),
                contredit=interval([np.mean([m[i] != m[j] and "aucun" not in (m[i], m[j]) for i in range(4) for j in range(i)]) * 100 for m in small]),
                accord_avec_256=interval([(m == b).mean() * 100 for m, b in zip(small, big)]),
                accord_avec_la_fin=interval([(m == b).mean() * 100 for m, b in zip(small, v[:, 1, 4])]),
                accord_par_chance=round(float(sum((small == n).mean() ** 2 for n in names) * 100), 1),
                parts_moyennes=[round(float(x), 1) for x in w[:, t, :4].mean((0, 1))[:3]],
                ecart_type_du_tirage=[round(float(x), 1) for x in np.sqrt(w[:, t, :4].var(1, ddof=1).mean(0))],
                quantiles_10_90=[[round(float(x), 1) for x in np.percentile(w[:, t, :4, k], [10, 90])] for k in range(4)],
            )
        out[c] = dict(mondes=len(ws), **res)
    save("site", out)


if __name__ == "__main__" and len(sys.argv) == 2:
    for f in (ligue, lois, long, reveil, site, taille, verification):
        try:
            f()
        except (FileNotFoundError, KeyError, IndexError, ValueError) as e:
            print(f"{f.__name__} : pas encore ({type(e).__name__} {e})")
elif __name__ == "__main__":
    for folder in sys.argv[2:]:
        t = measures(folder)
        show(t, ["premier_jour", "passe_moyen", "pire_epoque", "pente", "inconnues", "hasard", "attaquantes_etrangeres", "exploitabilite", "exploit_victoires", "fondateurs", "semblables"])
        for c in t:
            print(c, pooled_shares(list(t[c].values())))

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


if __name__ == "__main__":
    for folder in sys.argv[2:]:
        t = measures(folder)
        show(t, ["premier_jour", "passe_moyen", "pire_epoque", "pente", "inconnues", "hasard", "attaquantes_etrangeres", "exploitabilite", "exploit_victoires", "fondateurs", "semblables"])
        for c in t:
            print(c, pooled_shares(list(t[c].values())))

import json,glob,sys,collections,numpy as np
d=collections.defaultdict(list)
for f in glob.glob(sys.argv[1]+'/*.json'):
    r=json.load(open(f)); d[r['cond']].append(r)
def tri(v,n):
    m=np.zeros((n,n)); k=np.tril_indices(n,-1); m[k]=v; return m-m.T
print(f"{'cond':28s} n prog moods cyc | e_prog e_mood e_cyc(1e-3) pente | conq found top same | vs j1 moy pire(croisé)")
for c in sorted(d):
    R=d[c]; a=lambda k:np.mean([r[k] for r in R],0)
    out=[]
    for r in R:
        n=r['eras']; m1,m2=tri(r['m1'],n)[-1],tri(r['m2'],n)[-1]; m=(m1+m2)/2
        w=(m2[np.argmin(m1[:-1])]+m1[np.argmin(m2[:-1])])/2
        out.append([m[0],m[:-1].mean(),w])
    o=np.mean(out,0); e=a('energies')*1e3
    sh=np.nanmean([[x if x is not None else np.nan for x in r['shares']] for r in R],0)
    late=lambda k:np.mean([np.mean(r[k][-6:]) for r in R])
    print(f"{c:28s} {len(R)} {sh[0]:.2f} {sh[1]:.2f} {sh[2]:.2f} | {e[0]:6.1f} {e[1]:6.1f} {e[2]:6.1f} {e[3]:6.2f} | {late('conquests'):.3f} {late('founders'):6.1f} {late('top'):.2f} {late('same'):.2f} | {o[0]:.2f} {o[1]:.2f} {o[2]:.2f}")

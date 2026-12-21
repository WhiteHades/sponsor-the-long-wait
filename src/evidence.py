"""Product-level evidence for the writeup, on held-out rescuers (5-fold GroupKFold by RescuerID):
1. where sponsor money goes under different orderings of the wall;
2. how well predicted care days match actual days for a whole rescuer (is the goal priced right?);
3. whether the listing tips hold within one rescuer's animals (rescuer fixed effects).

    python src/evidence.py        -> reports/evidence.json

The app and writeup quote the Kaggle notebook's run (library versions move the model row by about 1 point): copy its
evidence.json and app_evidence.json over reports/evidence.json and app/evidence.json after a rerun.
"""
import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import GroupKFold

from model import DAYS, HERE, Logit, dense_features, expected_days

DATA = os.environ.get("PF_DATA", HERE / "data/petfinder-adoption-prediction/train/train.csv")
OUT = Path(os.environ.get("PF_OUT", HERE / "reports"))
df = pd.read_csv(DATA)
y = df.AdoptionSpeed.values
D, names = dense_features(df)
g = df.RescuerID.values
E = np.zeros((len(df), 0))
P = np.zeros((len(df), 5))
for f, v in GroupKFold(5).split(D, y, g):
    P[v] = Logit().fit(D[f], E[f], y[f]).predict(D[v], E[v])
pred, act, long_ = expected_days(P), DAYS[y], y == 4
rng = np.random.default_rng(0)
codes, uniq = pd.factorize(g)
members = [np.flatnonzero(codes == k) for k in range(len(uniq))]
boots = [np.concatenate([members[k] for k in rng.integers(0, len(uniq), len(uniq))]) for _ in range(300)]


def ci(fn):
    b = [fn(i) for i in boots]
    return [round(float(fn(np.arange(len(df)))), 3), *np.round(np.percentile(b, [2.5, 97.5]), 3).tolist()]


# 1. Fund the first 10% of the wall: share of those animals that really waited 100+ days.
rnd = rng.random(len(df))
orders = {"model": P[:, 4], "random": rnd, "oldest_animal_first": df.Age.values + rnd / 10,
          "fewest_photos_first": -df.PhotoAmt.values + rnd / 10, "health_problem_first": df.Health.where(df.Health < 4, 0).values + rnd / 10}
top = lambda s: lambda i: long_[i][np.argsort(-s[i])[: len(i) // 10]].mean()
out = {"top10pct_share_waited_100plus": {k: ci(top(s)) for k, s in orders.items()}}

# 2. Goal pricing: total predicted vs actual days, by rescuer size.
r = pd.DataFrame({"g": codes, "p": pred, "a": act}).groupby("g").agg(n=("p", "size"), p=("p", "sum"), a=("a", "sum"))
r["err"] = (r.p - r.a).abs() / r.a
flat = act.mean()
r["err_flat"] = (r.n * flat - r.a).abs() / r.a
out["goal_total_abs_pct_error_by_rescuer_size"] = {
    lab: {"rescuers": int(len(q)), "model_median": round(float(q.err.median()), 3), "same_goal_for_all_median": round(float(q.err_flat.median()), 3)}
    for lab, q in (("5-19", r[r.n.between(5, 19)]), ("20-49", r[r.n.between(20, 49)]), ("50+", r[r.n >= 50]))}
out["all_listings_total_pred_over_actual"] = ci(lambda i: pred[i].sum() / act[i].sum())

# 3. Tips: difference in actual days, raw vs adjusted vs within rescuer + adjusted (OLS on demeaned data, cluster bootstrap).
lin = pd.DataFrame(D, columns=names)
tips = {"photos_5plus": (df.PhotoAmt >= 5).values, "video": (df.VideoAmt > 0).values,
        "description_60plus_words": (df.Description.fillna("").str.split().str.len() >= 60).values, "free": (df.Fee == 0).values}
drop = ["log_fee", "free", "log_photos", "no_photo", "has_video", "log_desc_words"]
X = np.column_stack([np.column_stack(list(tips.values())).astype(float), lin.drop(columns=drop).values])


def fit(i, within):
    A, b = X[i], act[i].astype(float)
    if within:
        c = codes[i]; n = np.bincount(c, minlength=len(uniq)).clip(1)
        A = A - np.column_stack([np.bincount(c, A[:, j], len(uniq)) / n for j in range(A.shape[1])])[c]
        b = b - (np.bincount(c, b, len(uniq)) / n)[c]
    else:
        A = np.column_stack([A, np.ones(len(A))])
    return np.linalg.lstsq(A, b, rcond=None)[0][:4]


full = np.arange(len(df))
res = {}
for w in (False, True):
    B = np.array([fit(i, w) for i in boots]); lo, hi = np.percentile(B, [2.5, 97.5], axis=0); m = fit(full, w)
    for j, t in enumerate(tips):
        res.setdefault(t, {})["within_rescuer" if w else "adjusted"] = np.round([m[j], lo[j], hi[j]], 1).tolist()
for t, s in tips.items():
    res[t]["raw"] = round(float(act[s].mean() - act[~s].mean()), 1); res[t]["share_with"] = round(float(s.mean()), 3)
out["tips_days_difference"] = res
(OUT / "evidence.json").write_text(json.dumps(out, indent=1))
top10 = out["top10pct_share_waited_100plus"]
(OUT / "app_evidence.json" if "PF_OUT" in os.environ else HERE / "app/evidence.json").write_text(json.dumps({k: top10[k][0] for k in ("model", "oldest_animal_first", "random")}))
print(json.dumps(out, indent=1))

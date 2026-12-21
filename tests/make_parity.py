"""Random made-up profiles with src/model.py's features and app/model.json's weights -> tests/parity_cases.json.
No competition data. Needs numpy and pandas: python tests/make_parity.py"""
import json
import random
import sys
from pathlib import Path

import numpy as np
import pandas as pd

H = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(H / "src"))
from model import dense_features  # noqa: E402

R = random.Random(1)
W = "friendly dog cat calm healthy good with children vaccinated rescued near market needs home soon KL 2kg".split()
pets = [{"Name": R.choice(["Ali", "No Name", None, "123", "Unknown", "Kopi"]), "Type": R.choice([1, 2]), "Age": R.choice([0, 1, 3, 4, 12, 23, 24, 60, 255]),
         "Breed1": R.choice([307, 266, 20]), "Breed2": R.choice([0, 307, 266]), **{c: R.randint(1, 3) for c in ("Gender", "FurLength", "Vaccinated", "Dewormed", "Sterilized", "Health")},
         "MaturitySize": R.randint(1, 4), "Quantity": R.choice([1, 1, 2, 7, 20]), "Fee": R.choice([0, 0, 50, 300, 3000]), "PhotoAmt": R.choice([0, 1, 5, 30]),
         "VideoAmt": R.choice([0, 0, 1, 3]), "Description": R.choice([None, " ".join(R.choices(W, k=R.randint(1, 90)))])} for _ in range(300)]
m = json.loads((H / "app/model.json").read_text())
X, _ = dense_features(pd.DataFrame(pets))
z = np.array(m["intercept"]) + (X - np.array(m["mu"])) / np.array(m["sd"]) @ np.array(m["w_dense"]).T
e = np.exp(z - z.max(1, keepdims=True))
(H / "tests/parity_cases.json").write_text(json.dumps({"pets": pets, "probs": (e / e.sum(1, keepdims=True)).tolist()}))
print("300 cases")

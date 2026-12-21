// Browser copy of src/model.py: dense_features() + multinomial logistic. Keep the two in step;
// tests/parity.mjs checks them against src/model.py's predictions.
import { monthsNeeded } from "./ledger.js";

const CAT = { Type: [1, 2], Gender: [1, 2, 3], MaturitySize: [1, 2, 3, 4], FurLength: [1, 2, 3],
  Vaccinated: [1, 2, 3], Dewormed: [1, 2, 3], Sterilized: [1, 2, 3], Health: [1, 2, 3] };

const clip = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const b = (x) => (x ? 1 : 0);

export function denseFeatures(p) {
  const age = clip(+p.Age || 0, 0, 240);
  const fee = clip(+p.Fee || 0, 0, 3000);
  const photos = clip(+p.PhotoAmt || 0, 0, 30);
  const desc = (p.Description || "").trim();
  const words = desc ? desc.split(/\s+/).length : 0;
  const name = p.Name == null ? null : String(p.Name);
  const b1 = +p.Breed1 || 0, b2 = +p.Breed2 || 0;
  const f = [
    Math.log1p(age), b(age <= 3), b(age >= 24),
    Math.log1p(fee), b(fee === 0),
    Math.log1p(photos), b(photos === 0), b((+p.VideoAmt || 0) > 0),
    Math.log1p(clip(+p.Quantity || 1, 1, 20)),
    b(b1 === 307), b(b2 > 0 && b2 !== b1),
    Math.log1p(words),
    b(name === null || /no name|unknown|^\W*$/i.test(name)),
  ];
  for (const [c, levels] of Object.entries(CAT)) {
    for (const lv of levels.slice(1)) f.push(b(+p[c] === lv));
  }
  return f;
}

export function predict(model, p) {
  const x = denseFeatures(p).map((v, i) => (v - model.mu[i]) / model.sd[i]);
  const z = model.intercept.map((b0, k) => b0 + model.w_dense[k].reduce((s, w, i) => s + w * x[i], 0));
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, v) => a + v, 0);
  const probs = e.map((v) => v / s);
  const days = probs.reduce((a, q, k) => a + q * model.days[k], 0);
  return { probs, days, pLong: probs[4] };
}

// Prices in RM; shelters can change them in the app. Month of care: SPCA Selangor's donation page. Vet work: SPCA
// Selangor's subsidised rates as listed by klinikhaiwan.com.my (from SPCA's page of Nov 2022).
export const COSTS = { month: 30, vaccinate: 50, deworm: 5, sterilizeDog: 180, sterilizeCat: 120 };

export function goal(p, pred, costs = COSTS) {
  const months = monthsNeeded(pred.days), care = months * costs.month, vet = [];
  if (+p.Vaccinated !== 1) vet.push(["Vaccination", costs.vaccinate]);
  if (+p.Dewormed !== 1) vet.push(["Deworming", costs.deworm]);
  if (+p.Sterilized !== 1) vet.push(["Sterilisation", +p.Type === 1 ? costs.sterilizeDog : costs.sterilizeCat]);
  return { months, care, vet, total: care + vet.reduce((a, [, v]) => a + v, 0) };
}

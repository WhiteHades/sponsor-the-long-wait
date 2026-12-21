// Loads the model and the animals, and gives each one its prediction and goal. Shared by the app and the embed card.
import { goal, predict } from "./model.js";
import { monthsSponsored } from "./ledger.js";
import { loadMine } from "./store.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const rm = (v) => "RM " + Math.round(v).toLocaleString("en-MY");
// The wall order the evidence was measured on: the chance of waiting over 100 days.
export const byWait = (a, b) => b.pLong - a.pLong;
export const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function toPet(model, p) {
  const pred = predict(model, p), g = goal(p, pred, p.costs);
  const age = +p.Age || 0, years = Math.floor(age / 12);
  return {
    id: p.PetID, name: p.Name, text: p.Description, sample: p.Sample || 0, mine: !!p.mine, type: +p.Type,
    img: p.mine ? null : `img/${p.PetID}.jpg`,
    about: `${+p.Type === 1 ? "Dog" : "Cat"}, ${years ? plural(years, "year") : plural(age, "month")}, ${p.BreedName}`,
    fee: +p.Fee || 0, days: pred.days, pLong: pred.pLong, probs: pred.probs, months: g.months, vet: g.vet, goal: g, monthPrice: g.care / g.months,
  };
}

export async function load() {
  const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
  const [model, raw] = await Promise.all([get("model.json"), get("pets.json")]);
  return { model, pets: [...raw, ...loadMine()].map((p) => toPet(model, p)).sort(byWait) };
}

export const photo = (pet) => pet.img
  ? `<img class="photo" src="${esc(pet.img)}" alt="${esc(pet.name)}">`
  : `<div class="photo none" aria-hidden="true">${esc(pet.name.slice(0, 1).toUpperCase())}</div>`;

// One block per month of predicted wait; `big` writes "Month 1", `label` replaces the text of single blocks.
export function strip(state, pet, { big = false, label = null } = {}) {
  const done = Math.min(pet.months, monthsSponsored(state, pet));
  const cells = Array.from({ length: pet.months }, (_, i) => {
    const l = label?.(i, i < done);
    return `<span class="${i < done ? "on" : l?.cls || ""}">${l?.text ?? (big ? `Month ${i + 1}` : i + 1)}</span>`;
  }).join("");
  return `<div class="strip${big ? " big" : ""}" role="img" aria-label="${done} of ${plural(pet.months, "month")} sponsored">${cells}</div>`;
}

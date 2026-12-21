// Sponsorship rules, with no page or storage code so tests/ledger.mjs can check them.
// A pet's predicted wait is split into 30-day months; one sponsor covers a month once.
export const DAYS_PER_MONTH = 30;
export const LIMITS = { perHour: 5, minFormMs: 2500 };

export const monthsNeeded = (days) => Math.max(1, Math.ceil(days / DAYS_PER_MONTH));
export const emptyState = () => ({ pledges: [], adopted: {}, fund: 0 });

const of = (state, id) => state.pledges.filter((p) => p.pet === id);
export const monthsSponsored = (state, pet) => (pet.sample || 0) + of(state, pet.id).reduce((a, p) => a + p.months, 0);
export const monthsOpen = (state, pet) => state.adopted[pet.id] ? 0 : Math.max(0, pet.months - monthsSponsored(state, pet));
export const vetOpen = (state, pet) => state.adopted[pet.id] ? []
  : pet.vet.filter(([name]) => !of(state, pet.id).some((p) => (p.vet || []).includes(name)));

// Why a pledge is refused, or null. `form` = {months, vet, honeypot, elapsedMs}; `recent` = times of earlier pledges.
export function refusal(state, pet, form, recent, now) {
  if (form.honeypot) return "This pledge could not be processed.";
  if (state.adopted[pet.id]) return `${pet.name} has been adopted. Please choose another pet.`;
  if (!Number.isInteger(form.months) || form.months < 0 || (form.months === 0 && !form.vet.length)) return "Choose at least one month or one vet item.";
  if (form.months > monthsOpen(state, pet)) return `Only ${monthsOpen(state, pet)} months are still open for ${pet.name}.`;
  if (form.vet.some((v) => !vetOpen(state, pet).some(([n]) => n === v))) return "That vet item is already covered.";
  if (form.elapsedMs < LIMITS.minFormMs) return "That was very quick. Please check your choice and press the button again.";
  if (recent.filter((t) => now - t < 3600e3).length >= LIMITS.perHour) return "You have reached the limit of 5 pledges an hour. Please come back later.";
  return null;
}

export function pledge(state, pet, { months, vet = [], name = "" }, now) {
  return { ...state, pledges: [...state.pledges, { pet: pet.id, months, vet, name: name.slice(0, 30), t: now }] };
}

// The pet goes home now: the month in progress is released to the shelter, every later sponsored month moves to the
// longest predicted wait that still has an open month, and what no pet can take goes to the shelter's general fund.
export function adopt(state, pet, pets, now) {
  const units = [...Array(pet.sample || 0).fill(null), ...of(state, pet.id).flatMap((p) => Array(p.months).fill(p))];
  let next = { ...state, adopted: { ...state.adopted, [pet.id]: now }, pledges: [...state.pledges] };
  const moved = [];
  let toFund = 0;
  for (const from of units.slice(1)) {
    const to = pets.filter((q) => monthsOpen(next, q) > 0).sort((a, b) => b.pLong - a.pLong)[0];
    if (!to) { toFund += 1; continue; }
    next = { ...next, pledges: [...next.pledges, { pet: to.id, months: 1, vet: [], name: from?.name || "", t: now, movedFrom: pet.id }] };
    moved.push({ to: to.id, yours: !!from });
  }
  next.fund = (state.fund || 0) + toFund;
  return { state: next, released: Math.min(1, units.length), moved, toFund };
}

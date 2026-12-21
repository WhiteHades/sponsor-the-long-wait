// node tests/ledger.mjs : sponsorship rules.
import assert from "node:assert/strict";
import { adopt, emptyState, monthsNeeded, monthsOpen, monthsSponsored, pledge, refusal, vetOpen } from "../app/ledger.js";

const A = { id: "a", name: "A", pLong: 0.66, months: 4, sample: 1, vet: [] };
const B = { id: "b", name: "B", pLong: 0.5, months: 3, sample: 2, vet: [["Vaccination", 50]] };
const C = { id: "c", name: "C", pLong: 0.1, months: 2, sample: 0, vet: [] };
const pets = [A, B, C], T = 1e12, ok = { months: 1, vet: [], honeypot: "", elapsedMs: 9999 };
const total = (s) => pets.reduce((a, p) => a + (s.adopted[p.id] ? 0 : monthsSponsored(s, p)), 0);

assert.deepEqual([0.5, 30, 30.1, 111, 150].map(monthsNeeded), [1, 1, 2, 4, 5]);
let s = emptyState();
assert.equal(monthsOpen(s, A), 3);
s = pledge(s, A, { months: 2, name: "x".repeat(50) }, T);
assert.equal(monthsOpen(s, A), 1); assert.equal(s.pledges[0].name.length, 30);

assert.equal(refusal(s, A, ok, [], T), null);
assert.match(refusal(s, A, { ...ok, months: 2 }, [], T), /Only 1/);
assert.match(refusal(s, A, { ...ok, months: 0 }, [], T), /at least one/);
assert.match(refusal(s, A, { ...ok, months: 1.5 }, [], T), /at least one/);
assert.match(refusal(s, A, { ...ok, months: -1 }, [], T), /at least one/);
assert.match(refusal(s, A, { ...ok, honeypot: "bot" }, [], T), /could not/);
assert.match(refusal(s, A, { ...ok, elapsedMs: 100 }, [], T), /quick/);
assert.match(refusal(s, A, ok, Array(5).fill(T - 1000), T), /limit/);
assert.equal(refusal(s, A, ok, Array(5).fill(T - 3600e3), T), null);
assert.match(refusal(s, B, { ...ok, months: 0, vet: ["Surgery"] }, [], T), /already covered/);
const v = pledge(s, B, { months: 0, vet: ["Vaccination"] }, T);
assert.deepEqual(vetOpen(v, B), []);

// A is adopted with 3 sponsored months (1 sample + 2 pledged): 1 released, 2 move, longest open wait first.
const before = total(s), r = adopt(s, A, pets, T);
assert.equal(r.released, 1);
assert.deepEqual(r.moved.map((m) => m.to), ["b", "c"]);           // B has one open month, then C
assert.equal(before, r.released + total(r.state) + r.toFund, "no month is lost");
assert.equal(monthsOpen(r.state, A), 0);
assert.match(refusal(r.state, A, ok, [], T), /adopted/);
// Nobody left to take the months: they go to the fund.
const r2 = adopt(pledge(emptyState(), A, { months: 3 }, T), A, [A], T);
assert.deepEqual([r2.released, r2.moved.length, r2.toFund, r2.state.fund], [1, 0, 3, 3]);
console.log("ledger ok");

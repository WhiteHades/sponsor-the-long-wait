// Demo storage: this browser only. Falls back to memory where storage is blocked (some embedded frames).
import { emptyState } from "./ledger.js";
const mem = {};
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return mem[key] ?? fallback; }
}
function write(key, value) {
  mem[key] = value;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* memory copy is used */ }
}
export const loadState = () => { const s = read("stlw-state-v2", null); return Array.isArray(s?.pledges) ? { ...emptyState(), ...s } : emptyState(); };
export const saveState = (s) => write("stlw-state-v2", s);
export const loadRate = () => { const r = read("stlw-rate-v2", []); return Array.isArray(r) ? r : []; };
export const saveRate = (r) => write("stlw-rate-v2", r.slice(-20));
export const loadMine = () => { const m = read("stlw-mine-v2", []); return Array.isArray(m) ? m : []; };
export const saveMine = (m) => write("stlw-mine-v2", m.slice(-10));
export const clearAll = () => { for (const k of ["stlw-state-v2", "stlw-rate-v2", "stlw-mine-v2"]) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* nothing stored */ } } };

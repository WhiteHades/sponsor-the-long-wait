// node tests/parity.mjs : browser model must match src/model.py on 300 made-up profiles (tests/make_parity.py).
import { readFileSync } from "node:fs";
import { predict } from "../app/model.js";
const model = JSON.parse(readFileSync(new URL("../app/model.json", import.meta.url)));
const { pets, probs } = JSON.parse(readFileSync(new URL("./parity_cases.json", import.meta.url)));
let worst = 0;
pets.forEach((p, i) => predict(model, p).probs.forEach((q, k) => { worst = Math.max(worst, Math.abs(q - probs[i][k])); }));
console.log(`max |p_js - p_py| over ${pets.length} pets: ${worst.toExponential(2)}`);
if (worst > 1e-3) { console.error("PARITY FAIL"); process.exit(1); }
console.log("parity ok");

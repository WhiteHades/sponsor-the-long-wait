import { COSTS } from "./model.js";
import { adopt, monthsOpen, monthsSponsored, pledge, refusal, vetOpen } from "./ledger.js";
import { clearAll, loadMine, loadRate, loadState, saveMine, saveRate, saveState } from "./store.js";
import { byWait, esc, load, photo, plural, rm, strip, toPet } from "./pets.js";

const $ = (s, el = document) => el.querySelector(s);
const view = $("#view");
const HERO = "roti"; // shown first while it has open months; otherwise the longest wait that does
let model, pets, evidence, state = loadState();

const byId = (id) => pets.find((p) => p.id === id);
const pct = (v) => Math.round(v * 100) + "%";
const bars = (rows, wide) => `<div class="bars${wide ? " wide" : ""}">${rows.map(([l, v, hi]) => `<div><span>${esc(l)}</span><span class="track" aria-hidden="true"><i class="${hi ? "hi" : ""}" style="width:${v * 100}%"></i></span><b>${pct(v)}</b></div>`).join("")}</div>`;
const WORDS = ["no", "one", "two", "three", "four", "five"];

// ---------- wall ----------
function card(p) {
  const open = monthsOpen(state, p), some = monthsSponsored(state, p) > 0, vet = vetOpen(state, p).length;
  const need = state.adopted[p.id] ? "Adopted"
    : open ? `${rm(open * p.monthPrice)} covers the ${!some ? p.months === 1 ? "full month" : `full ${p.months} months` : open === 1 ? "last month" : `next ${open} months`}${vet ? ". Vet work still needed" : ""}`
    : vet ? "Every month is covered. Vet work still needed" : "Fully sponsored";
  const cta = open || vet;
  return `<article class="card">${photo(p)}<div><h3>${esc(p.name)}</h3><p class="sub">${esc(p.about)}${p.mine ? ". Added by you, in this browser only" : ""}</p></div>
    <p><b>${pct(p.pLong)} chance</b> of waiting over 100 days</p>${strip(state, p)}<p class="sub">${need}</p>
    <a class="btn ghost" href="#/pet/${esc(p.id)}">${cta ? "Sponsor" : "See"} ${esc(p.name)}</a></article>`;
}
function wall() {
  const free = pets.filter((p) => monthsOpen(state, p) > 0), h = free.find((p) => p.id === HERO) || free[0] || pets[0];
  view.innerHTML = `<section class="hero">${photo(h)}<div><h1 tabindex="-1">${esc(h.name)} may wait ${WORDS[h.months] || h.months} ${h.months === 1 ? "month" : "months"} for a home.</h1>
      <p class="lead">RM 30 feeds and shelters a rescued pet for a month, by SPCA Selangor's figure. We predict which animals will wait longest, so your month goes where it is needed.</p>
      ${strip(state, h, { big: true })}
      <p class="row"><a class="btn" href="#/pet/${esc(h.id)}">Sponsor a month, ${rm(h.monthPrice)}</a><span class="sub">${monthsSponsored(state, h)} of ${plural(h.months, "month")} sponsored</span></p></div></section>
    <main><div class="head"><h2>Longest predicted waits first</h2><label class="inline">Show <select id="type"><option value="">Dogs and cats</option><option value="1">Dogs</option><option value="2">Cats</option></select></label></div>
    <div class="cards" id="cards"></div>
    <section class="proof"><div><h2>Does the order really find the long waits?</h2><p>We tested it on listings from rescuers the model had never seen. This is the share that really waited over 100 days among the first 10% on the wall.</p></div>
    ${bars([["Our order", evidence.model, true], ["Oldest animals first", evidence.oldest_animal_first], ["Random order", evidence.random]], true)}</section></main>`;
  const fill = () => { $("#cards").innerHTML = pets.filter((p) => p !== h && (!$("#type").value || String(p.type) === $("#type").value)).map(card).join("") || "<p>No pets to show.</p>"; };
  $("#type").addEventListener("change", fill); fill();
}

// ---------- one pet ----------
function petPage(id, note = "") {
  const p = byId(id);
  if (!p) return missing();
  const open = monthsOpen(state, p), vet = vetOpen(state, p), done = monthsSponsored(state, p), gone = state.adopted[p.id];
  const openedAt = Date.now();
  let n = Math.min(open, open >= 2 ? 2 : 1);
  const vetText = p.vet.length ? `Still needs ${p.vet.map(([v]) => v.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}.` : "Vaccinated, dewormed and sterilised.";
  view.innerHTML = `<main><p><a class="back" href="#/">Back to all pets</a></p><div class="two"><div class="stack">${photo(p)}<p class="lead">${esc(p.text)}</p></div>
    <div class="stack"><div><h1 tabindex="-1">${esc(p.name)}</h1><p class="sub">${esc(p.about)}. ${vetText}</p></div>
    <p class="lead"><b>${pct(p.pLong)} chance</b> of waiting over 100 days. We expect about ${plural(Math.round(p.days), "day")}, so ${plural(p.months, "month")} of care.</p>
    <div id="cells"></div><div id="note" role="status">${note}</div>
    ${gone || (!open && !vet.length) ? `<p>${gone ? `${esc(p.name)} has gone home.` : "Every month and vet item is covered."}</p><a class="btn" href="#/">See who is still waiting</a>` : `<form id="pay" class="stack" novalidate>
      ${open ? `<fieldset><legend>How many months?</legend><div class="choices">${Array.from({ length: open }, (_, i) => `<label><input type="radio" name="months" value="${i + 1}" ${i + 1 === n ? "checked" : ""}><span><b>${plural(i + 1, "month")}</b>${rm((i + 1) * p.monthPrice)}</span></label>`).join("")}</div></fieldset>` : ""}
      ${vet.length ? `<fieldset><legend>${open ? "Add vet work (optional)" : "Vet work"}</legend><div class="choices">${vet.map(([v, c]) => `<label><input type="checkbox" name="vet" value="${esc(v)}"><span><b>${esc(v)}</b>${rm(c)}</span></label>`).join("")}</div></fieldset>` : ""}
      <label class="field">Name on ${esc(p.name)}'s page (optional)<input name="who" maxlength="30" autocomplete="off"></label>
      <label class="hp" aria-hidden="true">Website <input name="website" tabindex="-1" autocomplete="off"></label>
      <p id="error" class="error" role="alert"></p><button class="btn" id="go"></button>
      <p class="sub">Simulated checkout. No money moves and no bank details are asked for.</p></form>`}
    <div id="names"></div></div></div>
    <section class="panel"><h2>What happens to your money</h2><ol><li>Each month you sponsor is held until that month starts.</li><li>It is released to the shelter only while ${esc(p.name)} is still waiting.</li><li>If ${esc(p.name)} goes home early, unused months move to the next longest wait, and you are told which animal.</li></ol>
    ${gone ? "" : `<p class="row"><button type="button" class="btn ghost" id="adopt">Try it: ${esc(p.name)} is adopted today</button><span class="sub">Demo only. In use, the shelter marks the adoption.</span></p>`}</section></main>`;
  const names = [...new Set(state.pledges.filter((x) => x.pet === p.id && x.name).map((x) => x.name))];
  if (names.length) $("#names").innerHTML = `<p>Sponsored by ${names.map(esc).join(", ")}</p>`;
  const form = $("#pay");
  const read = () => ({ months: +(form.elements.months?.value || $("[name=months]:checked", form)?.value || 0), vet: [...form.querySelectorAll("[name=vet]:checked")].map((x) => x.value) });
  const paint = () => {
    const f = form ? read() : { months: 0, vet: [] };
    $("#cells").innerHTML = gone ? "" : strip(state, p, { big: true, label: (i, on) => on ? { text: "Sponsored" } : i < done + f.months ? { text: "You", cls: "you" } : { text: "Open" } });
    if (form) $("#go").textContent = `Pay ${rm(f.months * p.monthPrice + p.vet.filter(([v]) => f.vet.includes(v)).reduce((a, [, c]) => a + c, 0))}`;
  };
  paint();
  form?.addEventListener("change", paint);
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    state = loadState(); // another tab may have pledged
    const f = read(), now = Date.now(), recent = loadRate();
    const why = refusal(state, p, { ...f, honeypot: form.elements.website.value, elapsedMs: now - openedAt }, recent, now);
    if (why) { $("#error").textContent = why; return; }
    state = pledge(state, p, { ...f, name: form.elements.who.value.trim() }, now);
    saveState(state); saveRate([...recent, now]);
    const what = [f.months ? plural(f.months, "month") + " of care" : "", ...f.vet.map((v) => v.toLowerCase())].filter(Boolean).join(" and ");
    petPage(id, `<div class="thanks"><b>Thank you.</b> You sponsored ${what} for ${esc(p.name)}.</div>`);
    $("#note").scrollIntoView({ block: "center" });
  });
  $("#adopt")?.addEventListener("click", () => {
    state = loadState();
    const r = adopt(state, p, pets, Date.now());
    state = r.state; saveState(state);
    const count = {};
    r.moved.forEach((m) => { count[m.to] = (count[m.to] || 0) + 1; });
    const list = Object.entries(count).map(([to, k]) => `<li>${plural(k, "month")} to <a href="#/pet/${esc(to)}">${esc(byId(to).name)}</a></li>`).join("");
    petPage(id, `<div class="thanks"><b>${esc(p.name)} is home.</b> ${r.released ? "The current month was released to the shelter." : "No months had been sponsored yet."}${list ? ` Unused months moved:<ul>${list}</ul>` : ""}${r.toFund ? ` ${plural(r.toFund, "month")} went to the shelter's general fund.` : ""}</div>`);
    $("#note").scrollIntoView({ block: "center" });
  });
}

// ---------- shelter tool ----------
// options are [value, label] pairs: an object would put numeric keys in ascending order and change the defaults
const opt = (o) => o.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
const YES = [[2, "No"], [1, "Yes"], [3, "Not sure"]];
const sel = (l, n, o) => `<label class="field">${l}<select name="${n}">${opt(o)}</select></label>`;
const num = (l, n, v, max, req = "") => `<label class="field">${l}<input name="${n}" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${v}" ${req}></label>`;
function shelter() {
  view.innerHTML = `<main><div><h1 tabindex="-1">How long will this animal wait?</h1><p class="lead">Enter a profile to get its predicted wait and a sponsorship goal. The model runs in your browser, so nothing you type is sent anywhere.</p></div>
    <div class="two"><form id="profile" class="grid"><label class="field">Name<input name="Name" required maxlength="40" autocomplete="off"></label>${sel("Species", "Type", [[1, "Dog"], [2, "Cat"]])}
    ${num("Age in months", "Age", 12, 240, "required")}${sel("Gender", "Gender", [[1, "Male"], [2, "Female"], [3, "Group"]])}${sel("Breed", "Breed1", [[307, "Mixed breed"], [1, "Pure breed"]])}${sel("Size", "MaturitySize", [[2, "Medium"], [1, "Small"], [3, "Large"], [4, "Extra large"]])}
    ${sel("Fur", "FurLength", [[1, "Short"], [2, "Medium"], [3, "Long"]])}${sel("Health", "Health", [[1, "Healthy"], [2, "Minor injury"], [3, "Serious injury"]])}${sel("Vaccinated", "Vaccinated", YES)}${sel("Dewormed", "Dewormed", YES)}${sel("Sterilised", "Sterilized", YES)}
    ${num("Adoption fee, RM", "Fee", 0, 3000)}${num("Photos", "PhotoAmt", 1, 30)}${num("Videos", "VideoAmt", 0, 5)}
    <label class="field full">Description<textarea name="Description" rows="3" maxlength="3000"></textarea></label><button class="btn full">Predict the wait</button></form>
    <section id="result" class="stack" aria-live="polite"><p class="empty">The predicted wait, the goal and its parts will appear here.</p></section></div></main>`;
  const costs = { ...COSTS };
  const show = () => {
    const raw = { ...Object.fromEntries(new FormData($("#profile"))), Quantity: 1 };
    raw.Name = raw.Name.trim() || "This pet";
    const p = toPet(model, { ...raw, PetID: "preview", costs, BreedName: +raw.Breed1 === 307 ? "mixed breed" : "pure breed", mine: true });
    const ster = p.type === 1 ? "sterilizeDog" : "sterilizeCat", KEY = { Vaccination: "vaccinate", Deworming: "deworm", Sterilisation: ster };
    const price = (l, k) => `<label class="price"><span>${l}</span><span>RM <input type="number" min="0" max="5000" step="1" value="${costs[k]}" data-cost="${k}"></span></label>`;
    $("#result").innerHTML = `<h2>${esc(p.name)}: about ${plural(Math.round(p.days), "day")}</h2>${strip({ pledges: [], adopted: {} }, p, { big: true })}
      ${bars(["Same day", "1 to 7 days", "8 to 30 days", "31 to 90 days", "Over 100 days"].map((l, i) => [l, p.probs[i], i === 4]))}
      <div class="goal"><h3>Sponsorship goal: <span id="total">${rm(p.goal.total)}</span></h3>${price(`${plural(p.months, "month")} of food and shelter, each`, "month")}${p.vet.map(([v]) => price(v, KEY[v])).join("")}<p class="sub">Change these prices to match your own shelter and clinic.</p></div>
      <div class="panel"><h3>Can you shorten the wait?</h3><p>${p.fee > 0 ? "Perhaps, by waiving the fee. Among animals from the same rescuer, free ones waited about a week less (2 to 12 days)." : "We found no listing change that reliably does."} Listings with five or more photos do move faster overall, but among animals from the same rescuer we found no difference, so we do not promise fewer days.</p></div>
      <button type="button" class="btn" id="create">Create ${esc(p.name)}'s sponsor card</button>`;
    $("#result").querySelectorAll("[data-cost]").forEach((i) => i.addEventListener("input", () => {
      costs[i.dataset.cost] = Math.min(5000, Math.max(0, +i.value || 0));
      $("#total").textContent = rm(toPet(model, { ...raw, PetID: "preview", costs }).goal.total);
    }));
    $("#create").addEventListener("click", () => {
      const mine = { ...raw, PetID: "my-" + Date.now().toString(36), costs: { ...costs }, BreedName: +raw.Breed1 === 307 ? "mixed breed" : "pure breed", mine: true };
      saveMine([...loadMine(), mine]);
      pets = [...pets, toPet(model, mine)].sort(byWait);
      location.hash = `#/add/${mine.PetID}`;
    });
  };
  $("#profile").addEventListener("submit", (e) => { e.preventDefault(); show(); if (matchMedia("(max-width: 900px)").matches) $("#result").scrollIntoView(); });
}

// ---------- embed ----------
function add(id) {
  const p = id ? byId(id) : pets[0];
  if (!p) return missing();
  const code = `<iframe src="${new URL(`embed.html?pet=${encodeURIComponent(p.id)}`, location.href.split("#")[0])}" width="340" height="340" style="border:0" title="Sponsor ${esc(p.name)}"></iframe>`;
  view.innerHTML = `<main><div><h1 tabindex="-1">Put a sponsor card on any listing</h1><p class="lead">Most visitors to a listing will not adopt that animal. One line of HTML gives them something else to do.</p></div>
    <label class="inline">Pet <select id="which">${pets.map((q) => `<option value="${esc(q.id)}" ${q === p ? "selected" : ""}>${esc(q.name)}</option>`).join("")}</select></label>
    <div class="code"><code>${esc(code)}</code><button type="button" id="copy">Copy code</button></div>
    ${p.mine ? `<p>You added ${esc(p.name)} in this browser, so this card works only here. In use, the shelter's list would supply it.</p>` : ""}
    <section class="listing" aria-label="Example listing"><p>Example listing on our own test page</p><div>${photo(p)}<div><h2>${esc(p.name)}</h2><p class="sub">${esc(p.about)}. ${p.fee ? `Adoption fee ${rm(p.fee)}.` : "No adoption fee."}</p><p>${esc(p.text)}</p></div>
    <iframe src="embed.html?pet=${encodeURIComponent(p.id)}" width="340" height="340" title="Sponsor ${esc(p.name)}"></iframe></div></section></main>`;
  $("#which").addEventListener("change", (e) => { location.hash = `#/add/${e.target.value}`; });
  $("#copy").addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(code); e.target.textContent = "Copied"; }
    catch { getSelection().selectAllChildren($(".code code")); e.target.textContent = "Selected, now copy"; }
  });
}

async function credits() {
  view.innerHTML = `<main><h1 tabindex="-1">Photo credits</h1><p class="lead">The animals in this demo are invented. Their photos are public domain (CC0), by these photographers.</p><ul id="credits"></ul></main>`;
  const list = await fetch("credits.json").then((r) => r.json());
  if ($("#credits")) $("#credits").innerHTML = list.map((c) => `<li><a href="${esc(c.page)}">${esc(byId(c.id)?.name)}</a>, ${esc(c.creator)}</li>`).join("");
}

const missing = () => { view.innerHTML = `<main><h1 tabindex="-1">We could not find that pet</h1><p>The link may be old, or the pet was added in another browser.</p><p><a class="btn" href="#/">See all pets</a></p></main>`; };

// ---------- routing ----------
function route(first) {
  const [page = "", id = ""] = location.hash.replace(/^#\/?/, "").split("/").map((x) => { try { return decodeURIComponent(x); } catch { return ""; } });
  state = loadState();
  ({ "": wall, pet: () => petPage(id), shelter, add: () => add(id), credits }[page] || missing)();
  document.querySelectorAll("#nav a").forEach((a) => a.toggleAttribute("aria-current", a.hash === (page === "shelter" || page === "add" ? `#/${page}` : "#/")));
  $("#nav").classList.remove("open"); $("#menu").setAttribute("aria-expanded", "false");
  document.title = page ? `${$("h1")?.textContent} | Sponsor the Long Wait` : "Sponsor the Long Wait";
  if (first !== true) { scrollTo(0, 0); $("h1")?.focus({ preventScroll: true }); }
}
$("#menu").addEventListener("click", (e) => { const o = $("#nav").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", String(o)); });
$("#reset").addEventListener("click", async () => { clearAll(); ({ model, pets } = await load()); if (location.hash === "#/" || !location.hash) route(); else location.hash = "#/"; });
try {
  [{ model, pets }, evidence] = await Promise.all([load(), fetch("evidence.json").then((r) => r.json())]);
  addEventListener("hashchange", route); route(true);
} catch (e) {
  console.error(e);
  view.innerHTML = `<main><h1>The pets did not load</h1><p>Check your connection, then reload the page.</p></main>`;
}

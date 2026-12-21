// node tests/e2e.cjs <base url> <playwright-core dir> [screenshot dir] [flows,comma separated] : every flow in real Chrome.
const [base, pw, shots] = process.argv.slice(2);
const { chromium } = require(pw);
const assert = require("node:assert/strict");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flows = {
  async sponsor(p) {
    await p.goto(base + "#/pet/roti"); await p.waitForSelector("#go");
    assert.equal(await p.textContent("#go"), "Pay RM 60");
    // a bot submits in the same tick the page opens
    await p.evaluate(async () => { location.hash = "#/"; await new Promise((r) => addEventListener("hashchange", r, { once: true })); location.hash = "#/pet/roti"; await new Promise((r) => addEventListener("hashchange", r, { once: true })); document.querySelector("#go").click(); });
    assert.match(await p.textContent("#error"), /very quick/);
    await p.click(".choices label:nth-child(3)"); assert.equal(await p.textContent("#go"), "Pay RM 90");
    await p.fill("[name=who]", "<img src=x onerror=alert(1)>"); await sleep(2600); await p.click("#go");
    assert.match(await p.textContent(".thanks"), /3 months of care for Roti/);
    assert.equal(await p.locator("#names img").count(), 0, "donor name is escaped");
    assert.match(await p.textContent("main"), /Every month and vet item is covered/);
    await p.reload(); await p.waitForSelector("#cells .strip"); assert.equal(await p.locator("#cells .on").count(), 4, "survives reload");
    await p.click("#adopt"); const t = await p.textContent(".thanks");
    assert.match(t, /Roti is home/); assert.match(t, /2 months to Petai/); assert.match(t, /1 month to Malam/);
    await p.goto(base + "#/"); await p.waitForSelector(".hero"); assert.doesNotMatch(await p.textContent(".hero h1"), /Roti/);
    await p.click("#reset"); await p.waitForFunction(() => /Roti/.test(document.querySelector(".hero h1").textContent));
  },
  async limits(p) {
    await p.goto(base + "#/pet/satay"); await p.waitForSelector("#go"); await sleep(2600);
    await p.evaluate(() => { document.querySelector("[name=website]").value = "bot"; }); await p.click("#go");
    assert.match(await p.textContent("#error"), /could not be processed/);
    await p.evaluate(() => { document.querySelector("[name=website]").value = ""; localStorage.setItem("stlw-rate-v2", JSON.stringify(Array(5).fill(Date.now()))); });
    await p.click("#go"); assert.match(await p.textContent("#error"), /limit of 5/);
    await p.evaluate(() => localStorage.removeItem("stlw-rate-v2"));
    await p.click(".choices label:has([value=Vaccination])"); assert.equal(await p.textContent("#go"), "Pay RM 110");
    await p.click("#go"); assert.match(await p.textContent(".thanks"), /2 months of care and vaccination/);
    assert.equal(await p.locator("[value=Vaccination]").count(), 0);
  },
  async shelter(p) {
    await p.goto(base + "#/shelter"); await p.waitForSelector("#profile"); await p.click("#profile .btn");
    assert.equal(await p.locator("#create").count(), 0, "name is required");
    const v = { Name: "Bruno <b>", Age: "36", PhotoAmt: "1", Description: "Friendly dog, good with children." };
    for (const k in v) await p.fill(`[name=${k}]`, v[k]);
    await p.click("#profile .btn"); await p.waitForSelector("#create");
    assert.match(await p.textContent("#result h2"), /Bruno <b>: about 103 days/); assert.equal(await p.textContent("#total"), "RM 355");
    await p.fill("[data-cost=sterilizeDog]", "250"); assert.equal(await p.textContent("#total"), "RM 425");
    await p.click("#create"); await p.waitForSelector(".listing iframe"); assert.match(await p.textContent("main"), /works only here/);
    const card = p.frameLocator(".listing iframe"); await card.locator(".btn").waitFor(); assert.match(await card.locator("h2").textContent(), /Bruno <b>/);
    await p.goto(base + "#/"); await p.waitForSelector("#cards"); assert.match(await p.textContent("#cards"), /Added by you/);
    if (shots) { // last, because a full-page screenshot resizes a phone viewport and the next tap can miss
      await p.goto(base + "#/shelter"); await p.waitForSelector("#profile"); for (const k in v) await p.fill(`[name=${k}]`, k === "Name" ? "Bruno" : v[k]);
      await p.click("#profile .btn"); await p.waitForSelector("#create"); await p.screenshot({ path: `${shots}/${p.tag}-shelter.png`, fullPage: true });
    }
  },
  async edges(p) {
    await p.goto(base + "#/pet/nope"); await p.waitForSelector("h1"); assert.match(await p.textContent("h1"), /could not find/);
    await p.goto(base + "#/%E0%A4%A"); await p.waitForSelector("h1");
    await p.evaluate(() => { localStorage.setItem("stlw-state-v2", "{broken"); localStorage.setItem("stlw-mine-v2", "7"); });
    await p.goto(base + "#/"); await p.reload(); await p.waitForSelector("#cards .card"); assert.equal(await p.locator("#cards .card").count(), 21);
    const order = await p.$$eval("#cards .card b", (x) => x.map((e) => parseInt(e.textContent, 10))); assert.match(await p.textContent("#cards"), /covers the full month/); assert.match(await p.textContent("#cards"), /3 years, Burmese/); assert.deepEqual(order, [...order].sort((a, b) => b - a), "longest chance first");
    await p.selectOption("#type", "2"); assert.equal(await p.locator("#cards .card").count(), 11);
    await p.goto(base + "#/credits"); await p.waitForSelector("#credits li"); assert.equal(await p.locator("#credits li").count(), 22);
    await p.goto(base + "embed.html?pet=nope"); await p.waitForSelector(".btn"); assert.match(await p.textContent("h2"), /no longer listed/);
    await p.goto(base + "embed.html?pet=petai"); await p.waitForSelector(".btn");
    await p.setViewportSize({ width: 340, height: 340 }); assert.ok(await p.evaluate(() => document.documentElement.scrollHeight) <= 340, "card fits its frame");
  },
  async look(p) {
    for (const [n, h] of [["wall", "#/"], ["pet", "#/pet/roti"], ["vet", "#/pet/satay"], ["add", "#/add/petai"]]) {
      await p.goto(base + h); await p.waitForSelector("h1"); await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready);
      for (const w of p.tag === "phone" ? [320, 390] : [700, 901, 1024, 1440, 1280]) { await p.setViewportSize({ width: w, height: 844 }); const sw = await p.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= w, `${n} overflows at ${w}: ${sw}`); }
      assert.equal(await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).length), 0, "broken image");
      if (shots) await p.screenshot({ path: `${shots}/${p.tag}-${n}.png`, fullPage: true });
    }
  },
};
(async () => {
  const want = process.argv[5]?.split(",") || Object.keys(flows);
  const b = await chromium.launch({ channel: "chrome" }); let bad = 0;
  const jobs = ["desktop", "phone"].flatMap((tag) => Object.entries(flows).filter(([n]) => want.includes(n)).map(([n, f]) => [tag, n, f]));
  const worker = async () => { for (let j; (j = jobs.shift());) await run(...j); };
  const run = async (tag, n, f) => {
    const c = await b.newContext({ viewport: tag === "phone" ? { width: 390, height: 844 } : { width: 1280, height: 900 } }), p = await c.newPage(), errs = [];
    p.tag = tag; p.setDefaultTimeout(20000); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
    try { await f(p); assert.deepEqual(errs, []); console.log("ok  ", tag, n); } catch (e) { bad++; console.log("FAIL", tag, n, e.message.slice(0, 400), errs.slice(0, 2), "at", p.url(), JSON.stringify((await p.textContent("#view").catch(() => "")).slice(0, 160))); }
    await c.close();
  };
  await Promise.all([worker(), worker(), worker()]);
  await b.close(); process.exit(bad ? 1 : 0);
})();

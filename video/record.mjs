import { chromium } from "playwright";
import fs from "node:fs";
const URL = "https://sunny.jairoamayac.workers.dev/", DOCS = "https://sunny-api.jairoamayac.workers.dev/docs";
fs.rmSync("rec", { recursive: true, force: true }); fs.mkdirSync("rec");
const b = await chromium.launch({ channel: "chrome" });
const marks = {};
const smooth = (p, y, ms) => p.evaluate(([y, ms]) => new Promise((r) => { const s = scrollY, t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / ms); scrollTo(0, s + (y - s) * (0.5 - Math.cos(Math.PI * k) / 2)); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }), [y, ms]);
const top = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY - 70 : scrollY + 900; }, sel);
async function desk(name, fn) {
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: "rec/" + name, size: { width: 1920, height: 1080 } } });
  await c.addInitScript(() => localStorage.setItem("sunny.lang", "en"));
  const p = await c.newPage(); const t0 = Date.now(); marks[name] = {}; const mk = (k) => (marks[name][k] = (Date.now() - t0) / 1000);
  await fn(p, mk); const v = p.video(); await c.close(); fs.renameSync(await v.path(), `rec/${name}.webm`);
}
await desk("landing", async (p, mk) => {
  await p.goto(URL, { waitUntil: "networkidle" }); mk("hero"); await p.waitForTimeout(5000);
  mk("scroll"); await smooth(p, 1000, 4000); await p.waitForTimeout(1000); await smooth(p, 2000, 4000); await p.waitForTimeout(1000);
  mk("agents"); await smooth(p, await top(p, "#agents"), 2000); await p.waitForTimeout(6000);
  mk("vault"); await smooth(p, (await top(p, "#agents")) + 1000, 2000); await p.waitForTimeout(7000);
  mk("end"); await smooth(p, await p.evaluate(() => document.body.scrollHeight - 1080), 5000); await p.waitForTimeout(4000);
});
await desk("docs", async (p, mk) => {
  await p.goto(DOCS, { waitUntil: "networkidle" }); mk("start"); await p.waitForTimeout(3000);
  await smooth(p, 1000, 3500); await p.waitForTimeout(800);
  mk("console"); await smooth(p, await top(p, "#console"), 2500); await p.waitForTimeout(800);
  const btns = p.locator("#console button"); const n = await btns.count();
  for (let i = 0; i < Math.min(n, 4); i++) { await btns.nth(i).click().catch(() => {}); await p.waitForTimeout(1600); }
  mk("vault"); await smooth(p, await top(p, "#vault"), 2500); await p.waitForTimeout(4000);
});
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordVideo: { dir: "rec/mobile", size: { width: 780, height: 1688 } } });
await m.addInitScript(() => localStorage.setItem("sunny.lang", "en"));
const p = await m.newPage(); const t0 = Date.now(); marks.mobile = {}; const mk = (k) => (marks.mobile[k] = (Date.now() - t0) / 1000);
await p.goto(URL, { waitUntil: "networkidle" }); mk("onb");
await p.getByRole("button", { name: /Try the live demo/ }).click();
await p.waitForTimeout(7000); mk("home");
await p.getByRole("button", { name: /^Pay$/ }).last().click(); await p.waitForTimeout(1500);
await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Get test USDC/.test(b.textContent) && !b.disabled), null, { timeout: 60000 });
mk("fund"); await p.getByRole("button", { name: /Get test USDC/ }).click();
await p.waitForFunction(() => /[1-9][\d,.]* USDC/.test(document.body.innerText), null, { timeout: 120000 }); mk("funded");
await p.waitForTimeout(1200); await p.getByRole("button", { name: /PIX/ }).click(); await p.waitForTimeout(1500);
mk("quote"); await p.getByRole("button", { name: /See the price/ }).click();
await p.getByText(/costs you/).waitFor({ timeout: 90000 }); mk("quoted"); await p.waitForTimeout(2500);
mk("pay"); await p.getByRole("button", { name: /^Pay \d/ }).click();
await p.getByText(/Paid ✓/).waitFor({ timeout: 180000 }); mk("paid"); await p.waitForTimeout(3000);
await p.getByRole("button", { name: /Pay another/ }).click(); await p.waitForTimeout(1000); mk("vn");
await p.getByRole("button", { name: /VietQR/ }).click(); await p.waitForTimeout(2000);
await p.getByRole("button", { name: /See the price/ }).click();
await p.getByText(/costs you/).waitFor({ timeout: 90000 }); mk("vnquoted"); await p.waitForTimeout(2000);
mk("vnpay"); await p.getByRole("button", { name: /^Pay \d/ }).click();
await p.getByText(/Paid ✓/).waitFor({ timeout: 180000 }); mk("vnpaid"); await p.waitForTimeout(3000);
const v = p.video(); await m.close(); fs.renameSync(await v.path(), "rec/mobile.webm");
fs.writeFileSync("rec/marks.json", JSON.stringify(marks, null, 1)); console.log(JSON.stringify(marks));
await b.close();

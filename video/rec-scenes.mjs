import { chromium } from "playwright"; import fs from "node:fs";
const D = { title: 16.1, payers: 13.1, agent: 25.2, fystack: 16.7, close: 13.8 };
const b = await chromium.launch({ channel: "chrome" });
const off = {};
for (const [id, s] of Object.entries(D)) {
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: "rec/s_" + id, size: { width: 1920, height: 1080 } } });
  const t0 = Date.now(); const p = await c.newPage(); await p.goto("file://" + process.cwd() + "/scenes.html#" + id, { waitUntil: "load" });
  off[id] = (Date.now() - t0) / 1000; // animations start ~here
  await p.waitForTimeout(s * 1000 + 300); const v = p.video(); await c.close(); fs.renameSync(await v.path(), `rec/s_${id}.webm`);
}
fs.writeFileSync("rec/off.json", JSON.stringify(off)); console.log(off); await b.close();

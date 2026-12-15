// Measures the production builds in the installed Chrome, headless, 1920x1080: the same keys held
// (src/bench.ts), the same CPU throttling, the apps in turn, a fresh browser context for each run.
// Prints a table of medians and writes every run to results/results.json.
//
//   pnpm --filter react-example build
//   pnpm --filter react-example bench --throttle 1,6,20 --runs 5 --interval 50
//
// Throttling slows the page's main thread only, not the GPU or the image worker: not a TV.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { cpus, loadavg } from "node:os";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { openApps } from "./serve.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const rates = arg("throttle", "1,6,20").split(",").map(Number);
const runs = Number(arg("runs", "5"));
const interval = Number(arg("interval", "50"));
const modes = arg("modes", "windowed,all").split(",");
const root = fileURLToPath(new URL("..", import.meta.url));

const size = (app) => {
  const dir = `${root}dist/${app}/assets/`;
  const code = readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => readFileSync(dir + f));
  return { min: code.reduce((n, c) => n + c.length, 0), gzip: code.reduce((n, c) => n + gzipSync(c, { level: 9 }).length, 0) };
};
// solid-host: the Solid screen on @tv-ui/react's host, to tell the framework's cost from the host's.
const APPS = arg("apps", "react,solid,solid-host").split(",");
const sizes = Object.fromEntries(APPS.map((app) => [app, size(app)]));

const { browser, url, close } = await openApps("dist");
const version = browser.version();

async function once(app, mode, rate) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate });
  await page.goto(`${url}/${app}/?mode=${mode}`);
  await page.waitForFunction(() => window.__bench, null, { timeout: 60000 });
  // The first screen's images are in and the engine has settled.
  await page.waitForTimeout(2500);
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("Performance.enable");
  const metrics = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const before = await metrics();
  const result = await page.evaluate((ms) => window.__bench.run(ms), interval);
  const after = await metrics();
  result.scriptMs = Math.round((after.ScriptDuration - before.ScriptDuration) * 1000);
  result.taskMs = Math.round((after.TaskDuration - before.TaskDuration) * 1000);
  await cdp.send("HeapProfiler.collectGarbage");
  result.heapMB = Math.round(((await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576) * 10) / 10;
  await context.close();
  if (errors.length) throw new Error(`${app} ${mode}: ${errors.join("; ")}`);
  return result;
}

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : Math.round(((s[s.length / 2 - 1] + s[s.length / 2]) / 2) * 100) / 100;
};
const medians = (list) => Object.fromEntries(Object.entries(list[0]).map(([k, v]) => [k, typeof v === "number" ? median(list.map((x) => x[k])) : v]));

const load = loadavg()[0];
const results = [];
let gl = "";
for (const mode of modes)
  for (const rate of rates) {
    const got = Object.fromEntries(APPS.map((app) => [app, []]));
    for (let r = 0; r < runs; r++)
      for (const app of APPS.map((_, i) => APPS[(i + r) % APPS.length])) {
        const result = await once(app, mode, rate);
        gl = result.gl;
        got[app].push(result);
        console.error(`${app} ${mode} ${rate}x run ${r + 1}: ${result.parts.map((p) => `${p.fps} fps, ${p.over25} over 25 ms`).join(" | ")}`);
      }
    // The same keys must have done the same thing in both.
    const ends = (list) => list.map((x) => x.parts.map((p) => p.focused).join("|"));
    const cards = new Set(APPS.flatMap((app) => ends(got[app])));
    if (cards.size !== 1) throw new Error(`${mode} ${rate}x: the apps did not end on the same cards: ${[...cards].join(" / ")}`);
    for (const app of APPS)
      results.push({ app, mode, rate, ...medians(got[app]), parts: got[app][0].parts.map((_, i) => medians(got[app].map((x) => x.parts[i]))), runs: got[app] });
  }
await browser.close();
await close();

const meta = { date: new Date().toISOString(), chrome: version, gl, cpu: cpus()[0].model, load, runs, interval, sizes };
mkdirSync(`${root}results`, { recursive: true });
writeFileSync(`${root}results/results.json`, JSON.stringify({ meta, results }, null, 1));
console.log(`Chrome ${version} headless, ${meta.cpu}, ${gl}. 1920x1080, a key every ${interval} ms, medians of ${runs} runs, load ${load.toFixed(1)} at the start.\n`);
console.log(`Bundles: ${APPS.map((app) => `${app} ${sizes[app].min} B min, ${sizes[app].gzip} B gzip`).join("; ")}.\n`);
console.log("| Mode | CPU | Part | App | fps | frames > 25 / 50 / 100 ms | frame p95 / max (ms) | key JS avg / p95 / max (ms) |\n| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const r of results) for (const p of r.parts) console.log(`| ${r.mode} | ${r.rate}x | ${p.name} | ${r.app} | ${p.fps} | ${p.over25} / ${p.over50} / ${p.over100} of ${p.frames} | ${p.p95} / ${p.max} | ${p.keyAvg} / ${p.keyP95} / ${p.keyMax} |`);
console.log("\n| Mode | CPU | App | script (ms) | main thread busy (ms) | mount to first frame (ms) | JS heap (MB) |\n| --- | --- | --- | --- | --- | --- | --- |");
for (const r of results) console.log(`| ${r.mode} | ${r.rate}x | ${r.app} | ${r.scriptMs} | ${r.taskMs} | ${r.mountMs} | ${r.heapMB} |`);

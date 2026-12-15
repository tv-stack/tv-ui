// The bench on a TV: serves the Chrome 53 builds on this computer's network address, prints the page to
// open on the TV, and collects what each page sends back. One launch runs every page in turn, the apps
// alternating, each a fresh load. Writes every run to results/tv.json and prints a table of medians.
//
//   pnpm --filter react-example build:chrome53
//   pnpm --filter react-example tv --host <this computer's address as the TV sees it> --runs 5
//
// Options: --runs (5), --interval (ms between keys, 50), --modes (windowed,all), --apps (react,solid),
// --port (5178). It also writes results/webos-app/, an app that only opens the page: package, install and
// launch it with the webOS CLI to measure in an app's web view, not in the TV's browser.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const host = arg("host", Object.values(networkInterfaces()).flat().find((a) => a?.family === "IPv4" && !a.internal)?.address ?? "localhost");
const runs = Number(arg("runs", "5"));
const modes = arg("modes", "windowed,all").split(",");
const apps = arg("apps", "react,solid").split(",");
const out = fileURLToPath(new URL("../results/", import.meta.url));

const pages = modes.flatMap((mode) => Array.from({ length: runs }, (_, r) => apps.map((_, i) => `${apps[(i + r) % apps.length]}:${mode}`)).flat());
const results = [];
const median = (list) => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];

const { port, close } = await serve("dist/chrome53", Number(arg("port", "5178")), async (body) => {
  const result = JSON.parse(body);
  results.push(result);
  writeFileSync(`${out}tv.json`, JSON.stringify(results, null, 1));
  console.log(`${results.length}/${pages.length} ${result.app} ${result.mode}: ${result.parts.map((p) => `${p.fps} fps, ${p.over50} over 50 ms`).join(" | ")}`);
  if (results.length < pages.length) return;
  console.log(`\n${result.userAgent}\n${result.gl}\n\n| Mode | Part | App | fps | frames > 25 / 50 / 100 ms | frame p95 (ms) | key JS avg / p95 (ms) | mount (ms) |\n| --- | --- | --- | --- | --- | --- | --- | --- |`);
  for (const mode of modes)
    for (const [i, part] of result.parts.entries())
      for (const app of apps) {
        const of = results.filter((r) => r.app === app && r.mode === mode);
        const m = (k) => median(of.map((r) => r.parts[i][k]));
        console.log(`| ${mode} | ${part.name} | ${app} | ${m("fps")} | ${m("over25")} / ${m("over50")} / ${m("over100")} | ${m("p95")} | ${m("keyAvg")} / ${m("keyP95")} | ${median(of.map((r) => r.mountMs))} |`);
      }
  await close();
});

const [first, ...queue] = pages;
const [app, mode] = first.split(":");
const query = new URLSearchParams({ bench: "", interval: arg("interval", "50"), report: `http://${host}:${port}/report`, mode, queue: queue.join(",") });
const url = `http://${host}:${port}/${app}/index.html?${query}`;
const stub = `${out}webos-app/`;
mkdirSync(stub, { recursive: true });
writeFileSync(`${stub}appinfo.json`, JSON.stringify({ id: "tvui.react.bench", version: "1.0.0", vendor: "tv-ui", type: "web", main: "index.html", title: "Card rows bench", icon: "icon.png", resolution: "1920x1080" }, null, 2));
writeFileSync(`${stub}index.html`, `<!doctype html><meta charset="utf-8"><script>location.replace(${JSON.stringify(url)})</script>\n`);
copyFileSync(new URL("../dist/chrome53/react/img/0.png", import.meta.url), `${stub}icon.png`);
console.log(`Open on the TV, and leave the remote alone until this ends (${pages.length} pages, about 15 s each):\n\n${url}\n
Or as a webOS app, from ${out}:
  ares-package webos-app && ares-install -d <TV> tvui.react.bench_1.0.0_all.ipk && ares-launch -d <TV> tvui.react.bench\n`);

// Runs the Chrome 53 builds in the installed Chrome with the built-ins that came after 53 taken away
// (from the page, not from the renderer's image worker). `--no-polyfills` also leaves out ours.
// A stand-in, not Chrome 53: it finds a missing built-in, and nothing of that engine's own WebGL, worker
// or speed. Syntax is the build's (`build.target`).
//
//   pnpm --filter react-example build:chrome53 && node apps/react/scripts/chrome53-check.mjs
import { openApps } from "./serve.mjs";

const NEWER = {
  window: ["globalThis", "queueMicrotask", "AbortController", "AbortSignal", "PointerEvent", "WeakRef", "FinalizationRegistry", "structuredClone", "ResizeObserver", "OffscreenCanvas", "reportError", "ReadableStream", "WritableStream", "TransformStream", "BigInt", "AggregateError", "scheduler", "navigation", "Iterator", "SharedArrayBuffer"],
  Object: ["values", "entries", "fromEntries", "hasOwn", "getOwnPropertyDescriptors", "groupBy"],
  "Array.prototype": ["flat", "flatMap", "at", "findLast", "findLastIndex", "toSorted", "toReversed", "toSpliced", "with"],
  "String.prototype": ["padStart", "padEnd", "replaceAll", "matchAll", "at", "trimStart", "trimEnd", "isWellFormed"],
  "Promise.prototype": ["finally"],
  Promise: ["allSettled", "any", "withResolvers", "try"],
  Symbol: ["asyncIterator", "dispose", "asyncDispose"],
  "Element.prototype": ["append", "prepend", "replaceWith", "before", "after", "replaceChildren"],
  "Node.prototype": ["isConnected"],
  "HTMLImageElement.prototype": ["decode"],
};
const takeAway = (newer) => {
  for (const path in newer) {
    const owner = path === "window" ? window : path.split(".").reduce((o, k) => o && o[k], window);
    for (const name of newer[path]) if (owner) delete owner[name];
  }
};
const leftOver = (newer) => {
  const left = [];
  for (const path in newer) {
    const owner = path === "window" ? window : path.split(".").reduce((o, k) => o && o[k], window);
    for (const name of newer[path]) if (owner && name in owner) left.push(`${path}.${name}`);
  }
  return left;
};
const polyfilled = !process.argv.includes("--no-polyfills");
const { browser, url, close } = await openApps("dist/chrome53");
let failed = false;
for (const app of ["react", "solid"]) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  // Straight through the DevTools protocol: Playwright's own page scripts use what is taken away.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable"); // or the script below is never run
  await cdp.send("Runtime.enable");
  cdp.on("Runtime.exceptionThrown", (e) => errors.push(e.exceptionDetails.exception?.description?.split("\n")[0] ?? e.exceptionDetails.text));
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) errors.push(exceptionDetails.exception?.description?.split("\n")[0] ?? exceptionDetails.text);
    return result.value;
  };
  if (!polyfilled) await page.route("**/index.html", async (route) => route.fulfill({ body: (await (await route.fetch()).text()).replace(/<script>[^]*?<\/script>/, ""), contentType: "text/html" }));
  await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: `(${takeAway})(${JSON.stringify(NEWER)})` });
  await page.goto(`${url}/${app}/index.html`);
  let started = false;
  for (let i = 0; i < 40 && !started; i++) started = (await new Promise((r) => setTimeout(r, 200)), await evaluate("!!window.__bench"));
  // The check checks itself: what should be gone is gone, unless our polyfills put it back.
  const left = await evaluate(`(${leftOver})(${JSON.stringify(NEWER)})`);
  console.log(`${app}: newer built-ins on the page: ${left.join(", ") || "none"}`);
  const result = started && (await evaluate("window.__bench.run(50)"));
  // The worker's images reached the screen: colors, not the placeholder's grey.
  const images = started && (await evaluate("window.__bench.renderer.stats.imageBytes > 0"));
  const ok = !!result && images && !errors.length && result.parts.every((p) => p.focused);
  failed ||= !ok;
  console.log(`${app}: ${ok ? "runs" : "fails"}${result ? `, ends on ${result.parts.map((p) => p.focused).join(" | ")}` : ""}${errors.length ? `\n  ${[...new Set(errors)].slice(0, 5).join("\n  ")}` : ""}`);
  await page.close();
}
await browser.close();
await close();
process.exitCode = failed ? 1 : 0;

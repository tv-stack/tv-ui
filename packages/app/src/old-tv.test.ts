import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { oldTv } from "./old-tv";

/** What the plugin makes of a built script. */
async function lowered(code: string) {
  const bundle = { "app.js": { type: "chunk", code }, "app.css": { type: "asset", source: "let a" } };
  await (oldTv().generateBundle as unknown as (options: unknown, bundle: unknown) => Promise<void>)({}, bundle);
  return bundle["app.js"].code;
}

test("a built script keeps none of the syntax an old TV's engine runs slowly, and does the same", async () => {
  const source = `(function () {
    const seen = [];
    let total = 0;
    const size = ([w, h], k = 2, ...more) => ({ area: w * h * k, more });
    for (const n of new Set([1, 2, 3])) { if (n > 2) break; total += n; seen.push(() => n); }
    for (const [key, { v }] of new Map([["a", { v: 4 }]])) seen.push(() => key + v);
    const [first, ...rest] = new Set([7, 8, 9]);
    return JSON.stringify([total, seen.map((f) => f()), size([2, 3]), size(...[[1, 2], 3, 4, 5]), first, rest, Math.max(...new Set([1, 5]))]);
  })()`;
  const out = await lowered(source);
  expect(out).not.toMatch(/\b(let|const)\b|\.\.\.| of /);
  expect(runInNewContext(out)).toBe(runInNewContext(source));
});

test("the build is for that browser, whatever the preset asked for", () => {
  const config = { build: { target: "es2022" } };
  (oldTv().configResolved as unknown as (config: unknown) => void)(config);
  expect(config.build.target).toBe("chrome53");
});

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

test("a function made a string runs where the script's helpers are not, as a worker's code does", async () => {
  // As @tv-stack/renderer starts its image worker: the functions' source joined into one script.
  const source = `(function () {
    function decode(bytes, k = 1) {
      const [w, h] = size(bytes);
      function size(b) { return [b.length, 2]; }
      let sum = 0;
      for (const v of new Set(bytes)) sum += v;
      return [w, h, sum * k, ...bytes].join();
    }
    const main = async (run) => { const [r] = [run([1, 2, 2], 3)]; return r; };
    const named = function inner({ a }) { return a; };
    const tpl = \`(\${named})({ a: 4 })\`;
    const [x, ...rest] = [5, 6, 7];
    const script = "(" + main + ")(" + decode + ")";
    return { script, tpl, worker: String(decode), other: decode.toString(), here: decode([3, 4]) + x + rest.length };
  })()`;
  const out = await lowered(source);
  const kept = runInNewContext(out) as Record<string, string>;
  // Each runs alone, in a context with none of the script's names.
  expect(await runInNewContext(kept.script!)).toBe("3,2,9,1,2,2");
  expect(runInNewContext(kept.tpl!)).toBe(4);
  expect(runInNewContext(`(${kept.worker})([1, 1])`)).toBe("2,2,1,1,1");
  expect(kept.other).toBe(kept.worker);
  expect(kept.here).toBe("2,2,7,3,452");
  // The rest of the script is lowered, the functions made strings are not.
  const texts = [/function decode[\s\S]*?\n {4}\}/, /async \(run\) => \{[^\n]*?return r; \}/, /function inner\(\{ a \}\) \{ return a; \}/].map((re) => source.match(re)![0]);
  const outside = texts.reduce((rest, text) => rest.replace(text, ""), out);
  expect(texts.every((text) => out.includes(text))).toBe(true);
  expect(outside).not.toMatch(/\b(let|const)\b|\.\.\./);
  expect(kept.worker).toContain("const [w, h] = size(bytes);");
});

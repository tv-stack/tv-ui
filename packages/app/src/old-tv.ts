// The build of a tv-ui app for TVs with an old browser (Chrome 53, a 2018 TV): a Vite plugin beside
// the preset, `plugins: [tvApp(), oldTv()]`. Opt-in, its own module: no other build loads Babel.
//
// That browser runs `let` and `const`, destructuring, `for...of`, default parameters and spread, but
// its engine (V8 5.3) cannot give a function that uses them to its usual optimizing compiler. It hands them to
// a young one whose code it throws away at the next value of another shape, and starts over: in one
// held arrow the renderer's `writeNode` was compiled 8 times, each in the way of the keys. Written as
// `var`s and plain loops the same code is compiled once and kept.
//
// It lowers the syntax only: the APIs that browser misses (`globalThis`, `Object.fromEntries`...) and
// a page without module scripts (they came with Chrome 61) are the app's.
import { transformAsync } from "@babel/core";
import presetEnv from "@babel/preset-env";
import type { Plugin } from "vite";

export interface OldTvOptions {
  /** The browser built for: Vite's `build.target` and Babel's. Default `"chrome53"`. */
  target?: `chrome${number}`;
}

/** What the browser runs, but not fast. */
const SLOW = ["block-scoping", "destructuring", "for-of", "parameters", "spread"].map((name) => `transform-${name}`);

/** Lowers the built scripts for an old TV's browser: see the module's comment. */
export function oldTv(options: OldTvOptions = {}): Plugin {
  const target = options.target ?? "chrome53";
  return {
    name: "tv-ui:old-tv",
    apply: "build",
    enforce: "post",
    // After the preset's own target.
    configResolved(config) {
      (config.build as { target: unknown }).target = target;
    },
    // Once the chunks are whole and minified: the minifier would write the short forms back.
    async generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        const out = await transformAsync(chunk.code, {
          configFile: false,
          babelrc: false,
          compact: true,
          comments: false,
          sourceType: "unambiguous",
          // A loop left early does not close its iterator (the kit's never need it): no `try` around each.
          assumptions: { skipForOfIteratorClosing: true, ignoreFunctionLength: true },
          presets: [[presetEnv, { targets: { chrome: target.slice("chrome".length) }, include: SLOW, modules: false }]],
        });
        chunk.code = out!.code!;
      }
    },
  };
}

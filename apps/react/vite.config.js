import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tvApp } from "../../packages/app/src/vite.ts";
import { LEGACY_POLYFILLS } from "../../vendor/stack/packages/micro/src/polyfills.ts";

// One app at a time, each with nothing of the other: APP=solid, or React by default. LEGACY=1 builds it
// for Chrome 53: one classic script (that engine has no modules), with the polyfills the app needs.
// APP=solid-host is the bench's control: the Solid screen on @tv-ui/react's host (src/solid-host/kit.ts).
const app = ["solid", "solid-host"].find((a) => a === process.env.APP) ?? "react";
const legacy = !!process.env.LEGACY;
const workspace = fileURLToPath(new URL("../..", import.meta.url));

const entry = {
  name: "entry",
  transformIndexHtml: { order: "pre", handler: (html) => html.replace("./src/main.tsx", `./src/${app}/main.tsx`) },
};
const control = {
  name: "solid-host-kit",
  enforce: "pre",
  // As the import reads, or as the preset's workspace alias, which runs first, has turned it.
  resolveId: (id, from) => (/(@tv-ui\/base|packages\/base\/src\/index\.ts)$/.test(id) && from?.endsWith("/src/solid/Screen.tsx") ? fileURLToPath(new URL("./src/solid-host/kit.ts", import.meta.url)) : null),
};
const classic = {
  name: "classic-script",
  // Here, not in `build` below: the app preset sets a target of its own, and a plugin's config wins.
  config: () => ({ build: { target: "chrome53" } }),
  transformIndexHtml: {
    order: "post",
    handler: (html) => ({
      html: html.replace(/<script type="module" crossorigin/g, "<script defer").replace(/<link rel="modulepreload"[^>]*>/g, ""),
      // What Solid 2 calls and Chrome 53 lacks (globalThis, queueMicrotask, flat). React's app needs none.
      tags: app !== "react" ? [{ tag: "script", children: LEGACY_POLYFILLS, injectTo: "head-prepend" }] : [],
    }),
  },
};

export default defineConfig({
  // The app preset's font, base and workspace aliases. Its Solid JSX only in the Solid app.
  plugins: [app === "solid-host" && control, tvApp({ adapter: "tvstack", workspace, html: false }).filter((p) => app !== "react" || p.name !== "tv-ui:solid-jsx"), entry, legacy && classic],
  resolve: {
    alias: [
      { find: /^@tv-ui\/react$/, replacement: `${workspace}packages/react/src/index.ts` },
      { find: /^@tv-ui\/react\/(.+)$/, replacement: `${workspace}packages/react/src/$1.ts` },
    ],
  },
  oxc: app === "react" ? { jsx: { runtime: "automatic", importSource: "react" } } : { jsx: "preserve" },
  build: {
    outDir: legacy ? `dist/chrome53/${app}` : `dist/${app}`,
    rolldownOptions: legacy ? { output: { format: "iife", codeSplitting: false } } : {},
  },
});

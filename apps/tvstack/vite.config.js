import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { solidJsx } from "../../rolldown.shared.js";

const src = (path) => fileURLToPath(new URL(path, import.meta.url));

// The kit runs from source, as in the OTT app; @tv-stack/renderer from its built dist in the
// workspace (vendor/stack: run `pnpm build` first). The OTT app's public folder lends its font.
export default defineConfig({
  base: "./",
  publicDir: "../ott/public",
  plugins: [solidJsx(/\/(apps\/tvstack\/src|packages\/[^/]+\/src)\/.*\.tsx$/)],
  resolve: {
    alias: [
      { find: /^@tv-ui\/core$/, replacement: src("../../packages/core/src/index.ts") },
      { find: /^@tv-ui\/base\/jsx-runtime$/, replacement: src("../../packages/base/src/jsx-runtime.ts") },
      { find: /^@tv-ui\/base$/, replacement: src("../../packages/base/src/index.ts") },
      { find: /^@tv-ui\/component$/, replacement: src("../../packages/component/src/index.ts") },
      { find: /^@tv-ui\/block$/, replacement: src("../../packages/block/src/index.ts") },
      { find: /^@tv-ui\/adapter-tvstack$/, replacement: src("../../packages/adapter-tvstack/src/index.ts") },
      { find: /^@tv-ui\/adapter-tvstack\/(.+)$/, replacement: src("../../packages/adapter-tvstack/src/$1.ts") },
      { find: /^@tv-ui\/(core|base|component|block)\/(.+)$/, replacement: src("../../packages/$1/src/$2/index") },
    ],
  },
  build: { target: "es2022" },
});

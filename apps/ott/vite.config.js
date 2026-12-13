import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tvApp } from "../../packages/app/src/vite.ts";

// @tv-ui/app's preset: the base (OTT_BASE, else <BASE_PATH>/apps/ott/preview/ in the docs site's
// build, else relative), the JSX, the renderer's colors, the lean router, the page and the font. The
// app runs the workspace packages from source, so a change to a block shows at once.
export default defineConfig({
  plugins: [tvApp({ name: "ott", baseEnv: "OTT_BASE", workspace: fileURLToPath(new URL("../..", import.meta.url)) })],
});

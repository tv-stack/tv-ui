import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { tvApp } from "../../packages/app/src/vite.ts";

// @tv-ui/app's preset: the base (OTT_BASE, else <BASE_PATH>/apps/ott/preview/ in the docs site's
// build, else relative), the JSX, the renderer's colors, the lean router, the page and the font.
// Set OTT_ADAPTER=lightning to run or build the app on @tv-ui/adapter-lightning instead of
// @tv-ui/adapter-solidtv.
const adapter = process.env.OTT_ADAPTER === "lightning" ? "lightning" : "solidtv";
const startLightning = fileURLToPath(new URL("./src/start-lightning.ts", import.meta.url));

export default defineConfig({
  plugins: [
    ...(adapter === "lightning"
      ? [
          {
            name: "ott:lightning-start",
            enforce: "pre",
            resolveId(id, importer) {
              if (id === "./start" && importer?.endsWith("/src/main.tsx")) return startLightning;
            },
          },
        ]
      : []),
    tvApp({ adapter, name: "ott", baseEnv: "OTT_BASE", workspace: fileURLToPath(new URL("../..", import.meta.url)) }),
  ],
});

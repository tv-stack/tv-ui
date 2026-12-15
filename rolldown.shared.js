import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { transformAsync } from "@solidjs/compiler";

/**
 * The JSX runtime of the renderer-agnostic packages. Their JSX names components only, which
 * compiles to createComponent, mergeProps and memo: none of them depends on a renderer.
 */
export const KIT_JSX = "@tv-ui/base/jsx-runtime";

/**
 * Which module a file's compiled JSX imports its runtime from. An `@jsxImportSource <module>`
 * pragma in the file decides; otherwise code of the @solidtv/solid adapter, and the .jsx that
 * @solidtv/solid ships, use @solidtv/solid, and everything else the kit runtime.
 */
export function jsxModuleFor(id, code = "") {
  const pragma = /@jsxImportSource\s+(\S+)/.exec(code)?.[1];
  if (pragma) return pragma === "@tv-ui/base" ? KIT_JSX : pragma;
  if (/\/packages\/adapter-solidtv\/|\/@solidtv\/solid\//.test(id)) return "@solidtv/solid";
  return KIT_JSX;
}

// Rolldown config for one workspace package: ESM in dist, its deps, peers and own subpaths
// external, Solid JSX compiled for the runtime jsxModuleFor picks. Every entry point is an export
// of package.json (`./dist/<path>.js` built from `src/<path>.ts` or `.tsx`), and modules are kept
// one file each, so an app's bundler drops what the app does not import (opt-in subpaths such as
// `@tv-ui/base/input/context-menu` cost nothing until imported).
export function packageConfig(dir) {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const deps = [...Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies }), pkg.name];
  const source = (built) => {
    const path = built.replace(/^\.\/dist\//, "src/").replace(/\.js$/, "");
    return [".ts", ".tsx"].map((ext) => path + ext).find((f) => existsSync(join(dir, f)));
  };
  // Exports without an `import` entry (files shipped as they are, such as @tv-ui/app's fonts) are not built.
  const input = Object.values(pkg.exports)
    .filter((e) => typeof e === "object" && e.import)
    .map((e) => source(e.import))
    .filter(Boolean);
  return {
    input: input.map((f) => join(dir, f)),
    output: { dir: join(dir, "dist"), format: "esm", sourcemap: true, preserveModules: true, preserveModulesRoot: join(dir, "src") },
    // Node's own modules too: @tv-ui/app's Vite preset runs in Node.
    external: (id) => id.startsWith("node:") || deps.some((d) => id === d || id.startsWith(d + "/")),
    plugins: [solidJsx()],
  };
}

// Compiles .tsx/.jsx in Solid's universal mode; shared by the builds, Vitest and the website's
// live previews (which pass a narrower `id` filter).
export function solidJsx(id = /\.[jt]sx$/) {
  return {
    name: "solid-jsx",
    enforce: "pre",
    transform: {
      filter: { id },
      async handler(code, id) {
        // React's JSX (packages/react, apps/react) is the bundler's own to compile.
        if (/@jsxImportSource\s+react\b/.test(code)) return null;
        const out = await transformAsync(code, {
          filename: id,
          moduleName: jsxModuleFor(id, code),
          generate: "universal",
          sourceMap: true,
        });
        return { code: out.code, map: out.map };
      },
    },
  };
}

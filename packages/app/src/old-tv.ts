// The build of a tv-ui app for TVs with an old browser (Chrome 53, a 2018 TV): a Vite plugin beside
// the preset, `plugins: [tvApp(), oldTv()]`. Opt-in, its own module: no other build loads Babel.
//
// That browser runs `let` and `const`, destructuring, `for...of`, default parameters and spread, but
// its engine (V8 5.3) cannot give a function that uses them to its usual optimizing compiler. It hands them to
// a young one whose code it throws away at the next value of another shape, and starts over: in one
// held arrow the renderer's `writeNode` was compiled 8 times, each in the way of the keys. Written as
// `var`s and plain loops the same code is compiled once and kept.
//
// A function whose source becomes a string (`"(" + main + ")()"` for a worker, `String(f)`, `f.toString()`,
// a template) runs where nothing of the script is: Babel's helpers (`_slicedToArray`...) would be missing
// there, and every image of @tv-stack/renderer is decoded in such a worker. Those functions keep their own
// text, untouched: that browser runs it, only without the speed-up.
//
// It lowers the syntax only: the APIs that browser misses (`globalThis`, `Object.fromEntries`...) and
// a page without module scripts (they came with Chrome 61) are the app's.
import { transformAsync, type NodePath, type PluginObject, type types as t } from "@babel/core";
import presetEnv from "@babel/preset-env";
import type { Plugin } from "vite";

export interface OldTvOptions {
  /** The browser built for: Vite's `build.target` and Babel's. Default `"chrome53"`. */
  target?: `chrome${number}`;
}

/** What the browser runs, but not fast. */
const SLOW = ["block-scoping", "destructuring", "for-of", "parameters", "spread"].map((name) => `transform-${name}`);

type Fn = t.Function;
/** Whether `node` gives a string: a string, a template, or `+` with one in it. */
const stringy = (node: t.Node): boolean => node.type === "StringLiteral" || node.type === "TemplateLiteral" || (node.type === "BinaryExpression" && node.operator === "+" && (stringy(node.left) || stringy(node.right)));
/** The function `path` is, or the one the name it is refers to. */
function functionAt(path: NodePath): Fn | undefined {
  if (path.isFunction()) return path.node;
  if (!path.isIdentifier()) return undefined;
  const binding = path.scope.getBinding(path.node.name);
  if (binding?.path.isFunctionDeclaration()) return binding.path.node;
  const init = binding?.path.isVariableDeclarator() ? binding.path.get("init") : undefined;
  return init && !Array.isArray(init) && init.isFunction() ? init.node : undefined;
}
const isName = (node: t.Node, name: string) => node.type === "Identifier" && node.name === name;
/** Finds the functions whose source is made a string. */
function serialized(found: Set<Fn>): PluginObject {
  const add = (path: NodePath | NodePath[] | null | undefined) => {
    const fn = path && !Array.isArray(path) ? functionAt(path) : undefined;
    if (fn) found.add(fn);
  };
  return {
    visitor: {
      BinaryExpression(path: NodePath<t.BinaryExpression>) {
        if (path.node.operator !== "+") return;
        if (stringy(path.node.right)) add(path.get("left"));
        if (stringy(path.node.left)) add(path.get("right"));
      },
      TemplateLiteral(path: NodePath<t.TemplateLiteral>) {
        for (const e of path.get("expressions")) add(e);
      },
      CallExpression(path: NodePath<t.CallExpression>) {
        const callee = path.get("callee");
        if (callee.isIdentifier({ name: "String" })) add(path.get("arguments")[0]);
        if (callee.isMemberExpression() && !path.node.arguments.length && isName(callee.node.property, "toString")) add(callee.get("object"));
      },
    },
  };
}

const KEEP = "__oldTvKeep";
/** Lowers `code`; the functions whose source is made a string keep their text. */
async function lower(code: string, target: string): Promise<string> {
  const found = new Set<Fn>();
  await transformAsync(code, { configFile: false, babelrc: false, code: false, sourceType: "unambiguous", plugins: [() => serialized(found)] });
  // The outermost of them, in order: each is put aside, a stand-in left in its place.
  const kept: { prefix: string; name: string; tail: string; start: number; end: number }[] = [];
  for (const fn of [...found].sort((a, b) => a.start! - b.start!)) {
    if (kept.length && fn.start! < kept[kept.length - 1]!.end) continue;
    const named = "id" in fn && fn.id ? fn.id : undefined;
    const paren = named ? named.end! : code.indexOf("(", fn.start!);
    const arrow = fn.type === "ArrowFunctionExpression";
    // The keyword and what comes before the name (`async function* `), and the rest after the name.
    const prefix = arrow ? "" : code.slice(fn.start!, named ? named.start! : paren);
    kept.push({ prefix, name: named?.name ?? "", tail: code.slice(arrow ? fn.start! : paren, fn.end!), start: fn.start!, end: fn.end! });
  }
  let marked = "";
  let at = 0;
  kept.forEach((k, i) => {
    const stand = k.prefix ? `${k.prefix}${k.name}(){${KEEP}${i}()}` : `function(){${KEEP}${i}()}`;
    marked += code.slice(at, k.start) + stand;
    at = k.end;
  });
  marked += code.slice(at);
  const out = await transformAsync(marked, {
    configFile: false,
    babelrc: false,
    compact: true,
    comments: false,
    sourceType: "unambiguous",
    // A loop left early does not close its iterator (the kit's never need it): no `try` around each.
    assumptions: { skipForOfIteratorClosing: true, ignoreFunctionLength: true },
    presets: [[presetEnv, { targets: { chrome: target.slice("chrome".length) }, include: SLOW, modules: false }]],
  });
  let left = kept.length;
  const back = out!.code!.replace(new RegExp(`(async\\s*)?function\\s*(\\*\\s*)?([\\w$]*)\\s*\\(\\s*\\)\\s*\\{\\s*${KEEP}(\\d+)\\(\\)\\s*;?\\s*\\}`, "g"), (_all, _a, _g, name: string, i: string) => {
    left--;
    const k = kept[+i]!;
    return k.prefix ? `${k.prefix}${name}${k.tail}` : k.tail;
  });
  if (left) throw new Error(`oldTv: ${left} function(s) made a string could not be put back`);
  return back;
}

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
        chunk.code = await lower(chunk.code, target);
      }
    },
  };
}

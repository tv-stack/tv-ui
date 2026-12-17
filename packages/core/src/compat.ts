// What the kit calls in place of built-ins an old TV's browser lacks (Chromium 53 on LG webOS 4.5, 69 on
// Samsung Tizen 5.5): the same behavior, written with what every engine has, so no app pays for a
// polyfill. `pnpm legacy` (scripts/legacy-check.mjs) fails on a newer built-in in shipped code.

/**
 * Runs `fn` once the current task is done, before the next frame (`queueMicrotask`, Chromium 71): a
 * resolved promise's callback, which every engine has.
 */
export function microtask(fn: () => void): void {
  void Promise.resolve().then(fn);
}

/** The global object (`globalThis`, Chromium 71): itself where the engine has it, else `self` (a page or a worker). */
export const globalScope: typeof globalThis =
  typeof globalThis !== "undefined" ? globalThis : (self as unknown as typeof globalThis);

/** `text` with `fill` before it up to `length` characters (`String.prototype.padStart`, Chromium 57). */
export function padStart(text: string, length: number, fill: string): string {
  while (text.length < length) text = fill + text;
  return text;
}

/** Every match of a global (`g`) regular expression, as `String.prototype.matchAll` gives them (Chromium 73). */
export function matchAll(text: string, pattern: RegExp): RegExpExecArray[] {
  const found: RegExpExecArray[] = [];
  const re = new RegExp(pattern.source, pattern.flags.indexOf("g") < 0 ? pattern.flags + "g" : pattern.flags);
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    found.push(m);
    if (!m[0]) re.lastIndex++;
  }
  return found;
}

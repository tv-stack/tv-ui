// The editing model of a text field: a value and a selection, and the pure edits a key or a pointer
// makes to them. No Solid, no renderer: an input on any adapter, or without Solid, runs these.

/**
 * A selection in a value, as UTF-16 offsets. `anchor` is the end that stays put while the
 * selection is extended, `focus` the end that moves: the caret. Collapsed (a plain caret) when
 * they are equal.
 */
export interface TextSelection {
  anchor: number;
  focus: number;
}

export interface TextEditState {
  value: string;
  selection: TextSelection;
}

/** `[start, end]` of a selection, start first. */
export function selectionRange(selection: TextSelection): [start: number, end: number] {
  return selection.anchor <= selection.focus ? [selection.anchor, selection.focus] : [selection.focus, selection.anchor];
}

export const isCollapsed = (selection: TextSelection) => selection.anchor === selection.focus;

/** A caret at `index`. */
export const caret = (index: number): TextSelection => ({ anchor: index, focus: index });

/** The selection with both ends inside `value` and on character boundaries. */
export function clampSelection(value: string, selection: TextSelection): TextSelection {
  const fit = (i: number) => snapToBoundary(value, Math.max(0, Math.min(value.length, i)));
  return { anchor: fit(selection.anchor), focus: fit(selection.focus) };
}

// Characters as a reader sees them: a base letter with its combining marks, an emoji with its
// modifiers. Intl.Segmenter where the engine has it (old TV browsers do not); code points else, with
// combining marks kept on the letter before them.
type Segmenter = { segment(input: string): Iterable<{ index: number }> };
const IntlWithSegmenter = Intl as unknown as { Segmenter?: new (locale?: string, options?: { granularity: string }) => Segmenter };
const segmenter: Segmenter | null =
  typeof IntlWithSegmenter.Segmenter === "function" ? new IntlWithSegmenter.Segmenter(undefined, { granularity: "grapheme" }) : null;
const COMBINING = /[̀-ͯ᪰-᫿᷀-᷿⃐-⃿︠-︯︎️‍]/;

/** Every character boundary of `value`, from 0 to `value.length`. */
export function boundaries(value: string): number[] {
  const out: number[] = [];
  if (segmenter) {
    for (const { index } of segmenter.segment(value)) out.push(index);
  } else {
    let i = 0;
    while (i < value.length) {
      out.push(i);
      i += codePointLength(value, i);
      // Marks, variation selectors and skin tones stay on the character; a joiner takes the next one too.
      for (;;) {
        if (i < value.length && COMBINING.test(value[i]!)) i += value.charCodeAt(i) === 0x200d && i + 1 < value.length ? 1 + codePointLength(value, i + 1) : 1;
        else if (value.charCodeAt(i) === 0xd83c && value.charCodeAt(i + 1) >= 0xdffb && value.charCodeAt(i + 1) <= 0xdfff) i += 2;
        else break;
      }
    }
  }
  out.push(value.length);
  return out;
}

const codePointLength = (value: string, i: number) => {
  const c = value.charCodeAt(i);
  return c >= 0xd800 && c <= 0xdbff && i + 1 < value.length ? 2 : 1;
};

/** `index`, or the character boundary before it when it falls inside a character. */
export function snapToBoundary(value: string, index: number): number {
  if (index <= 0 || index >= value.length) return Math.max(0, Math.min(value.length, index));
  let best = 0;
  for (const b of boundaries(value)) {
    if (b > index) break;
    best = b;
  }
  return best;
}

/** The character boundary before `index` (0 at the start). */
export function previousBoundary(value: string, index: number): number {
  let best = 0;
  for (const b of boundaries(value)) {
    if (b >= index) break;
    best = b;
  }
  return best;
}

/** The character boundary after `index` (`value.length` at the end). */
export function nextBoundary(value: string, index: number): number {
  for (const b of boundaries(value)) if (b > index) return b;
  return value.length;
}

/** Length in characters as a reader counts them, the unit of `maxLength` and the character counter. */
export function textLength(value: string): number {
  return boundaries(value).length - 1;
}

const isWordChar = (ch: string) => /[\p{L}\p{N}_]/u.test(ch);

/** The start of the word at or before `index`, skipping the spaces and punctuation before it. */
export function previousWordBoundary(value: string, index: number): number {
  let i = index;
  while (i > 0 && !isWordChar(value[i - 1]!)) i--;
  while (i > 0 && isWordChar(value[i - 1]!)) i--;
  return snapToBoundary(value, i);
}

/** The end of the word at or after `index`, skipping the spaces and punctuation before it. */
export function nextWordBoundary(value: string, index: number): number {
  let i = index;
  while (i < value.length && !isWordChar(value[i]!)) i++;
  while (i < value.length && isWordChar(value[i]!)) i++;
  return snapToBoundary(value, i);
}

/** `[start, end]` of the word under `index`; of the run of other characters there when it is not in a word. */
export function wordAt(value: string, index: number): [start: number, end: number] {
  if (value.length === 0) return [0, 0];
  const kind = (ch: string) => (isWordChar(ch) ? 0 : /\s/.test(ch) ? 1 : 2);
  const at = Math.min(index, value.length - 1);
  const k = kind(value[at]!);
  let start = at;
  let end = at + 1;
  while (start > 0 && kind(value[start - 1]!) === k) start--;
  while (end < value.length && kind(value[end]!) === k) end++;
  return [snapToBoundary(value, start), snapToBoundary(value, end)];
}

/** The start of the line `index` is on (after the `\n` before it). */
export const lineStart = (value: string, index: number) => value.lastIndexOf("\n", index - 1) + 1;

/** The end of the line `index` is on (before the `\n` after it). */
export function lineEnd(value: string, index: number): number {
  const at = value.indexOf("\n", index);
  return at === -1 ? value.length : at;
}

export type TextUnit = "character" | "word" | "line";

/**
 * One edit of a text field. `move` with `extend` moves the focus end only, which grows or shrinks
 * the selection; without it, a move collapses the selection (Left and Right first to its edge).
 */
export type TextCommand =
  | { type: "insert"; text: string }
  | { type: "deleteBackward"; unit: TextUnit }
  | { type: "deleteForward"; unit: TextUnit }
  | { type: "move"; direction: "backward" | "forward"; unit: TextUnit; extend?: boolean }
  | { type: "moveTo"; edge: "start" | "end"; extend?: boolean }
  | { type: "selectAll" }
  | { type: "select"; selection: TextSelection };

export interface TextEditOptions {
  /**
   * The value is hidden (a password): word moves and deletes act on the whole value, so their
   * stops do not tell where its words are.
   */
  masked?: boolean;
}

/** Replaces the selection with `text` and puts the caret after it. */
export function replaceSelection(state: TextEditState, text: string): TextEditState {
  const [start, end] = selectionRange(state.selection);
  const value = state.value.slice(0, start) + text + state.value.slice(end);
  return { value, selection: caret(start + text.length) };
}

function unitStop(value: string, index: number, unit: TextUnit, forward: boolean, options: TextEditOptions): number {
  if (unit === "word" && options.masked) unit = "line";
  if (unit === "character") return forward ? nextBoundary(value, index) : previousBoundary(value, index);
  if (unit === "word") return forward ? nextWordBoundary(value, index) : previousWordBoundary(value, index);
  return forward ? lineEnd(value, index) : lineStart(value, index);
}

/** The state after `command`. Pure: the state passed in is left as it is. */
export function editText(state: TextEditState, command: TextCommand, options: TextEditOptions = {}): TextEditState {
  const { value } = state;
  const selection = clampSelection(value, state.selection);
  const [start, end] = selectionRange(selection);
  switch (command.type) {
    case "insert":
      return replaceSelection({ value, selection }, command.text);
    case "deleteBackward":
    case "deleteForward": {
      if (start !== end) return replaceSelection({ value, selection }, "");
      const forward = command.type === "deleteForward";
      const stop = unitStop(value, start, command.unit, forward, options);
      // At a line's edge a line delete takes the line break, as a character delete does.
      const other = stop === start ? (forward ? nextBoundary(value, start) : previousBoundary(value, start)) : stop;
      const [from, to] = forward ? [start, other] : [other, start];
      return { value: value.slice(0, from) + value.slice(to), selection: caret(from) };
    }
    case "move": {
      const forward = command.direction === "forward";
      if (!command.extend && start !== end && command.unit === "character") return { value, selection: caret(forward ? end : start) };
      const from = command.extend ? selection.focus : forward ? end : start;
      const focus = unitStop(value, from, command.unit, forward, options);
      return { value, selection: command.extend ? { anchor: selection.anchor, focus } : caret(focus) };
    }
    case "moveTo": {
      const focus = command.edge === "start" ? 0 : value.length;
      return { value, selection: command.extend ? { anchor: selection.anchor, focus } : caret(focus) };
    }
    case "selectAll":
      return { value, selection: { anchor: 0, focus: value.length } };
    case "select":
      return { value, selection: clampSelection(value, command.selection) };
  }
}

/** A key as an input sees it: the `key` of a keyboard event, with its modifiers. */
export interface TextKey {
  key: string;
  shift?: boolean;
  ctrl?: boolean;
  alt?: boolean;
  meta?: boolean;
}

/**
 * What a key does in a text field that is being edited:
 * - a {@link TextCommand};
 * - `"submit"` (Enter on one line), `"cancel"` (Escape, or a remote's Back);
 * - `"lineUp"`/`"lineDown"` (Up and Down: a multi-line field moves the caret between lines, a
 *   one-line field lets focus move on), with `extend` when Shift is held;
 * - `"undo"`, `"redo"`, `"copy"`, `"cut"`, `"paste"`;
 * - `null` for a key a text field leaves alone.
 *
 * Word moves take Ctrl or Alt (Option on a Mac); Home and End, or Cmd with the arrows, go to the
 * line's edges, Ctrl or Cmd with them to the value's.
 */
export type TextKeyAction =
  TextCommand | { type: "submit" | "cancel" | "undo" | "redo" | "copy" | "cut" | "paste" } | { type: "lineUp" | "lineDown"; extend: boolean };

export function textKeyAction(key: TextKey, options: { multiline?: boolean } = {}): TextKeyAction | null {
  const k = key.key;
  const shortcut = !!(key.ctrl || key.meta);
  const extend = !!key.shift;
  const wordMod = !!(key.ctrl || key.alt);
  if (shortcut && !key.alt) {
    switch (k.toLowerCase()) {
      case "a":
        return { type: "selectAll" };
      case "z":
        return { type: extend ? "redo" : "undo" };
      case "y":
        return { type: "redo" };
      case "c":
        return { type: "copy" };
      case "x":
        return { type: "cut" };
      case "v":
        return { type: "paste" };
    }
  }
  switch (k) {
    case "ArrowLeft":
    case "ArrowRight": {
      const direction = k === "ArrowLeft" ? "backward" : "forward";
      if (key.meta) return { type: "move", direction, unit: "line", extend };
      return { type: "move", direction, unit: wordMod ? "word" : "character", extend };
    }
    case "ArrowUp":
    case "ArrowDown":
      if (key.meta) return { type: "moveTo", edge: k === "ArrowUp" ? "start" : "end", extend };
      return { type: k === "ArrowUp" ? "lineUp" : "lineDown", extend };
    case "Home":
    case "End":
      if (shortcut) return { type: "moveTo", edge: k === "Home" ? "start" : "end", extend };
      return { type: "move", direction: k === "Home" ? "backward" : "forward", unit: "line", extend };
    case "Backspace":
      return { type: "deleteBackward", unit: key.meta ? "line" : wordMod ? "word" : "character" };
    case "Delete":
      return { type: "deleteForward", unit: key.meta ? "line" : wordMod ? "word" : "character" };
    case "Enter":
      return options.multiline && !shortcut ? { type: "insert", text: "\n" } : { type: "submit" };
    case "Escape":
    case "Back":
      return { type: "cancel" };
    case "Tab":
      return null;
  }
  // A printable character: one grapheme, without Ctrl or Cmd (AltGr arrives as Ctrl+Alt on Windows).
  if (k.length > 0 && textLength(k) === 1 && !/^[\x00-\x1f\x7f]$/.test(k) && (!shortcut || (key.ctrl && key.alt))) {
    return { type: "insert", text: k };
  }
  return null;
}

export interface TextFilter {
  /** At most this many characters (as {@link textLength} counts them). Inserted text is cut to fit. */
  maxLength?: number;
  /** Every value must match it; an edit that would break it is refused. Test the whole value: `/^\d*$/`. */
  pattern?: RegExp;
  /** Returns whether `value` may be the field's value; an edit that would make it false is refused. */
  allow?: (value: string) => boolean;
  /** One line: line breaks in inserted text become spaces. */
  singleLine?: boolean;
}

/**
 * `next`, the result of an edit of `previous`, as the filter lets it through: inserted text cut to
 * `maxLength` and kept to one line, or `previous` itself when `pattern` or `allow` refuse it.
 * An edit that only shortens the value is always let through by `maxLength`.
 */
export function filterEdit(previous: TextEditState, next: TextEditState, filter: TextFilter): TextEditState {
  let out = next;
  if (out.value === previous.value) return out;
  if (filter.singleLine && /[\r\n]/.test(out.value)) {
    const value = out.value.replace(/\r\n?|\n/g, " ");
    out = { value, selection: clampSelection(value, out.selection) };
  }
  if (filter.maxLength !== undefined && textLength(out.value) > filter.maxLength && textLength(out.value) > textLength(previous.value)) {
    // Keep what came before and after the inserted run; cut the run to the room left.
    const [pStart, pEnd] = selectionRange(previous.selection);
    const before = previous.value.slice(0, pStart);
    const after = previous.value.slice(pEnd);
    if (out.value.startsWith(before) && out.value.endsWith(after)) {
      const inserted = out.value.slice(before.length, out.value.length - after.length);
      const room = Math.max(0, filter.maxLength - textLength(before) - textLength(after));
      const kept = boundaries(inserted)[Math.min(room, textLength(inserted))] ?? 0;
      const value = before + inserted.slice(0, kept) + after;
      if (value === previous.value) return previous;
      out = { value, selection: caret(before.length + kept) };
    } else return previous;
  }
  if (filter.pattern && !matchesWhole(filter.pattern, out.value)) return previous;
  if (filter.allow && !filter.allow(out.value)) return previous;
  return out;
}

function matchesWhole(pattern: RegExp, value: string): boolean {
  // A global or sticky pattern keeps its lastIndex between tests: start from 0 each time.
  pattern.lastIndex = 0;
  return pattern.test(value);
}

/** Undo history: states to go back to, and back forward. Typing runs are merged into one step. */
export interface TextHistory {
  undo: TextEditState[];
  redo: TextEditState[];
  /** When the last step was recorded, and of what kind, to merge a run of typing. */
  last?: { kind: string; time: number };
}

export const createHistory = (): TextHistory => ({ undo: [], redo: [] });

const HISTORY_LIMIT = 100;
const MERGE_WINDOW = 1000;

/**
 * Records `previous` as an undo step before an edit of `kind` ("insert", "delete", …). Edits of the
 * same kind within a second of each other are one step. Returns the history it changed.
 */
export function recordHistory(history: TextHistory, previous: TextEditState, kind: string, now: number): TextHistory {
  const merge = history.last && history.last.kind === kind && kind !== "other" && now - history.last.time < MERGE_WINDOW;
  if (!merge) {
    history.undo.push(previous);
    if (history.undo.length > HISTORY_LIMIT) history.undo.shift();
  }
  history.redo.length = 0;
  history.last = { kind, time: now };
  return history;
}

/** The state undo goes back to from `current`, or null when there is none. */
export function undoHistory(history: TextHistory, current: TextEditState): TextEditState | null {
  const previous = history.undo.pop();
  if (!previous) return null;
  history.redo.push(current);
  history.last = undefined;
  return previous;
}

/** The state redo goes forward to from `current`, or null when there is none. */
export function redoHistory(history: TextHistory, current: TextEditState): TextEditState | null {
  const next = history.redo.pop();
  if (!next) return null;
  history.undo.push(current);
  history.last = undefined;
  return next;
}

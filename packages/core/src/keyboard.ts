// An on-screen keyboard: layouts as data, where each key sits, how the arrows move between keys of
// different widths, what a key does to a text, and the accents of the Latin languages. The default
// layouts (QWERTY and two pages of numbers and symbols) are here; the others are opt-in, one export
// each, in `@tv-ui/core/keyboard-layouts`.
import type { IconData } from "./icon";
import { caret, editText, previousBoundary, selectionRange, type TextEditState } from "./text";

/**
 * What a key does:
 * - `char`: types `text`; with Shift or Caps lock, `shifted` (default: `text` upper-cased in the
 *   layout's locale);
 * - `text`: types a run of text as it is (`".com"`, `"https://"`, `"@gmail.com"`);
 * - `space`, `backspace`, `clear` (empties the text), `left` and `right` (move the caret);
 * - `enter`: submits (a Done, Go or Search key);
 * - `shift`: the next letter is upper-case; `caps`: every letter is, until pressed again;
 * - `layout`: switches to the layout with id `layout` (the first layout when there is none);
 * - `mark`: puts an accent (a combining mark, such as `"\u0301"` for ´) on the letter before the
 *   caret, or takes it off when it is already there. With `tone`, the mark is a Vietnamese tone:
 *   it goes on the vowel the spelling rules pick in the word before the caret, and replaces the
 *   word's other tone;
 * - `spacer`: an empty place in a row, which takes no focus.
 */
export type KeyboardAction =
  | { type: "char"; text: string; shifted?: string }
  | { type: "text"; text: string }
  | { type: "space" | "backspace" | "clear" | "left" | "right" | "enter" | "shift" | "caps" | "spacer" }
  | { type: "layout"; layout: string }
  | { type: "mark"; mark: string; tone?: boolean };

/** One key of a layout. */
export interface KeyboardKey {
  action: KeyboardAction;
  /** What the key shows. Default: from its action (the character, `"Space"`, `"Delete"`…). */
  label?: string;
  /** What the screen reader says. Default: from its action (`"a"`, `"Space"`, `"Delete"`, `"Shift, on"`). */
  spoken?: string;
  /** Its width, in key widths: `5` for a space bar. Default 1. */
  width?: number;
  /**
   * An icon the key shows in place of its label, such as `space` from `@tv-ui/core/icons`. The
   * label is still what `renderKey` gets, and the spoken label is unchanged.
   */
  icon?: IconData;
}

/** A keyboard layout: rows of keys, top to bottom. Define your own the same way. */
export interface KeyboardLayout {
  /**
   * What `layout` keys switch to. The alphabets use `"abc"` and the number pages `"123"` and
   * `"#+="`, so any alphabet works with the default number pages.
   */
  id: string;
  /** Its name, announced when the keyboard switches to it: `"Letters"`, `"Vietnamese"`. */
  name: string;
  /** A BCP 47 language tag: how `char` keys are upper-cased (`"tr"`, `"vi"`). */
  locale?: string;
  rows: readonly (readonly KeyboardKey[])[];
}

/** A key's place: its row, and its index in the row. */
export interface KeyPosition {
  row: number;
  index: number;
}

/** Where a key is drawn, in pixels from the keyboard's top-left corner. */
export interface KeyRect extends KeyPosition {
  key: KeyboardKey;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The size of a key one unit wide, and the space between keys. */
export interface KeyboardMetrics {
  /** Width of a key one unit wide. */
  keyWidth: number;
  keyHeight: number;
  /** Between keys of a row, and between rows. */
  gap: number;
}

/** Where every key of a layout is, row by row, and the keyboard's size. */
export interface KeyboardGeometry {
  rows: KeyRect[][];
  width: number;
  height: number;
}

/** The pixel width of a key `units` wide: it covers that many keys and the gaps between them. */
export const keyPixelWidth = (units: number, m: KeyboardMetrics): number => Math.round(units * m.keyWidth + (units - 1) * m.gap);

/** A row's width in pixels. */
function rowWidth(row: readonly KeyboardKey[], m: KeyboardMetrics): number {
  return row.reduce((sum, key, i) => sum + keyPixelWidth(key.width ?? 1, m) + (i > 0 ? m.gap : 0), 0);
}

/** The widest row of any of `layouts`, in pixels: a keyboard that switches between them keeps this width. */
export function keyboardWidth(layouts: readonly KeyboardLayout[], m: KeyboardMetrics): number {
  let width = 0;
  for (const layout of layouts) for (const row of layout.rows) width = Math.max(width, rowWidth(row, m));
  return width;
}

/**
 * Where each key of `layout` is drawn. Each row is centered in `width` (default: the widest row),
 * so a shorter row sits in the middle, as on most keyboards. Give every layout of a keyboard the
 * same `width` (see {@link keyboardWidth}) and their keys line up when it switches.
 */
export function keyboardGeometry(layout: KeyboardLayout, m: KeyboardMetrics, width?: number): KeyboardGeometry {
  const total = width ?? keyboardWidth([layout], m);
  const rows = layout.rows.map((row, r) => {
    let x = Math.round((total - rowWidth(row, m)) / 2);
    const y = r * (m.keyHeight + m.gap);
    return row.map((key, index) => {
      const w = keyPixelWidth(key.width ?? 1, m);
      const rect: KeyRect = { row: r, index, key, x, y, width: w, height: m.keyHeight };
      x += w + m.gap;
      return rect;
    });
  });
  const height = Math.max(0, layout.rows.length * (m.keyHeight + m.gap) - m.gap);
  return { rows, width: total, height };
}

/** Whether a key takes focus: every key but a spacer. */
export const isFocusableKey = (key: KeyboardKey): boolean => key.action.type !== "spacer";

const centerX = (r: KeyRect) => r.x + r.width / 2;
const centerY = (r: KeyRect) => r.y + r.height / 2;

/** A horizontal span, `left` to `right` in pixels: the key focus comes from. */
export interface KeySpan {
  left: number;
  right: number;
}

const EPSILON = 1e-6;
const overlap = (r: KeyRect, span: KeySpan | undefined) => (span ? Math.max(0, Math.min(r.x + r.width, span.right) - Math.max(r.x, span.left)) : 0);

/**
 * Of two keys that tie, the one to keep: a key with the same action as `prefer` first, then the
 * one whose span overlaps `span` more, then the right-hand one (the lower one across rows).
 */
function tieBreak(best: KeyRect, rect: KeyRect, span: KeySpan | undefined, prefer: KeyboardAction | undefined): KeyRect {
  const a = !!prefer && sameAction(best.key.action, prefer);
  if (a !== (!!prefer && sameAction(rect.key.action, prefer))) return a ? best : rect;
  const d = overlap(rect, span) - overlap(best, span);
  if (Math.abs(d) > EPSILON) return d > 0 ? rect : best;
  return rect.row > best.row || (rect.row === best.row && rect.x > best.x) ? rect : best;
}

/** The key that takes focus with the lowest `score`; ties as {@link tieBreak} breaks them. */
function pick(rects: readonly KeyRect[], score: (rect: KeyRect) => number, span?: KeySpan, prefer?: KeyboardAction): KeyRect | null {
  let best: KeyRect | null = null;
  let low = Infinity;
  for (const rect of rects) {
    if (!isFocusableKey(rect.key)) continue;
    const s = score(rect);
    if (s < low - EPSILON) {
      best = rect;
      low = s;
    } else if (best && s <= low + EPSILON) best = tieBreak(best, rect, span, prefer);
  }
  return best;
}

/**
 * Whether `v` is in the cell of `items[i]` along one axis: its span from `start` for `size`, and
 * half the gap on each side it shares with a neighbour.
 */
function inCell<T>(items: readonly T[], i: number, v: number, start: (t: T) => number, size: (t: T) => number): boolean {
  const it = items[i]!;
  const prev = items[i - 1];
  const next = items[i + 1];
  const lo = prev ? (start(prev) + size(prev) + start(it)) / 2 : start(it);
  const hi = next ? (start(it) + size(it) + start(next)) / 2 : start(it) + size(it);
  return v >= lo - EPSILON && v <= hi + EPSILON;
}

const inColumn = (row: readonly KeyRect[], rect: KeyRect, x: number) =>
  inCell(
    row,
    row.indexOf(rect),
    x,
    (r) => r.x,
    (r) => r.width,
  );

/**
 * The key of `row` under the vertical line at `x`: the one whose cell (its span, and half the gap
 * on each side it shares with a neighbour) holds `x`. A line on the boundary of two cells is a
 * tie: the key with the same action as `prefer`, then the one overlapping `span` more, then the
 * right-hand one. `null` when no key that takes focus is under the line (a shorter, centered row).
 */
export function keyUnder(row: readonly KeyRect[], x: number, span?: KeySpan, prefer?: KeyboardAction): KeyRect | null {
  return pick(row, (r) => (inColumn(row, r, x) ? 0 : Infinity), span, prefer);
}

/**
 * The key of `row` whose horizontal center is nearest `x`. On a tie, the one overlapping `span`
 * more, then the right-hand one. `null` when the row has no key that takes focus.
 */
export function nearestInRow(row: readonly KeyRect[], x: number, span?: KeySpan): KeyRect | null {
  return pick(row, (r) => Math.abs(centerX(r) - x), span);
}

export type KeyboardDirection = "up" | "down" | "left" | "right";

/**
 * Where an arrow moves focus from the key at `from`, or `null` when it leaves the keyboard (the
 * arrow then goes on to what is around it).
 *
 * - Up and Down go to the next row (above or below), to the key under a vertical line through the
 *   center of the key at `from` ({@link keyUnder}): real geometry, so keys of any width line up as
 *   they look. When no key of that row is under the line (a shorter, centered row), to the key
 *   whose center is nearest ({@link nearestInRow}). Ties go to the key overlapping the one at
 *   `from` more, then to the right-hand one. Nothing is remembered: from a wide space bar, Up goes
 *   to the key over its middle, wherever focus was in that row before. A row without a key that
 *   takes focus is passed over.
 * - Left and Right go to the next key of the row, passing over spacers. At the row's end they leave
 *   the keyboard, or with `wrap` go on from the other end.
 */
export function keyboardMove(geometry: KeyboardGeometry, from: KeyPosition, direction: KeyboardDirection, options: { wrap?: boolean } = {}): KeyPosition | null {
  const row = geometry.rows[from.row];
  const current = row?.[from.index];
  if (!row || !current) return null;
  if (direction === "up" || direction === "down") {
    const step = direction === "up" ? -1 : 1;
    const x = centerX(current);
    const span = { left: current.x, right: current.x + current.width };
    for (let r = from.row + step; r >= 0 && r < geometry.rows.length; r += step) {
      const target = geometry.rows[r]!;
      // The key under the line scores below any distance.
      const hit = pick(target, (k) => (inColumn(target, k, x) ? -1 : Math.abs(centerX(k) - x)), span);
      if (hit) return { row: hit.row, index: hit.index };
    }
    return null;
  }
  const step = direction === "left" ? -1 : 1;
  const n = row.length;
  for (let i = 1; i < n; i++) {
    const index = from.index + step * i;
    if (!options.wrap && (index < 0 || index >= n)) return null;
    const rect = row[(index + n) % n]!;
    if (isFocusableKey(rect.key)) return { row: rect.row, index: rect.index };
  }
  return null;
}

/** Whether two actions do the same thing. */
export function sameAction(a: KeyboardAction, b: KeyboardAction): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Where the key that had focus was: its center `x`, `y`, and optionally its `width` and `height`,
 * which break ties by overlap.
 */
export interface KeyPlace {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

/**
 * The key of a new layout to focus after a switch, so focus stays where it was on the screen: the
 * key under `point` (the center of the key that had focus) in the row under it, as
 * {@link keyUnder} finds it. When no key is under the point (a layout with fewer or shorter rows),
 * the key whose center is nearest. On a tie, a key with the same action as `prefer` wins, then
 * the one overlapping the old key more, then the right-hand (or lower) one. `null` when the layout
 * has no key that takes focus.
 */
export function keyboardNearest(geometry: KeyboardGeometry, point: KeyPlace, prefer?: KeyboardAction): KeyPosition | null {
  const span = point.width !== undefined ? { left: point.x - point.width / 2, right: point.x + point.width / 2 } : undefined;
  const rows = geometry.rows;
  // A key under the point scores below any distance.
  const under = (r: KeyRect) =>
    inCell(
      rows,
      r.row,
      point.y,
      (row) => row[0]?.y ?? 0,
      (row) => row[0]?.height ?? 0,
    ) && inColumn(rows[r.row]!, r, point.x);
  const best = pick(([] as KeyRect[]).concat(...rows), (r) => (under(r) ? -1 : Math.hypot(centerX(r) - point.x, centerY(r) - point.y)), span, prefer);
  return best ? { row: best.row, index: best.index } : null;
}

/** The center and size of a key, for {@link keyboardNearest}. */
export function keyCenter(geometry: KeyboardGeometry, at: KeyPosition): Required<KeyPlace> | null {
  const rect = geometry.rows[at.row]?.[at.index];
  return rect ? { x: centerX(rect), y: centerY(rect), width: rect.width, height: rect.height } : null;
}

/** The first key that takes focus, row by row. */
export function firstKey(geometry: KeyboardGeometry): KeyPosition | null {
  for (const row of geometry.rows) for (const rect of row) if (isFocusableKey(rect.key)) return { row: rect.row, index: rect.index };
  return null;
}

/** Shift (the next letter only) and Caps lock (every letter). */
export interface ShiftState {
  shift: boolean;
  caps: boolean;
}

/**
 * The shift state after a key: Shift turns the one-letter shift on and off (and Caps lock off);
 * Caps lock turns itself on and off; a typed `char` ends a one-letter shift.
 */
export function nextShiftState(state: ShiftState, action: KeyboardAction): ShiftState {
  switch (action.type) {
    case "shift":
      return state.caps ? { shift: false, caps: false } : { shift: !state.shift, caps: false };
    case "caps":
      return { shift: false, caps: !state.caps };
    case "char":
      return state.shift ? { shift: false, caps: state.caps } : state;
    default:
      return state;
  }
}

/**
 * What a `char` key types, with or without Shift or Caps lock: `shifted`, or the character
 * upper-cased in `locale` when that is one character too (`ß` stays `ß`).
 */
export function keyText(action: { text: string; shifted?: string }, upper: boolean, locale?: string): string {
  if (!upper) return action.text;
  if (action.shifted !== undefined) return action.shifted;
  const up = action.text.toLocaleUpperCase(locale);
  return [...up].length === [...action.text].length ? up : action.text;
}

const NAMES: Record<string, string> = {
  space: "Space",
  backspace: "Delete",
  clear: "Clear",
  left: "Move left",
  right: "Move right",
  enter: "Done",
  shift: "Shift",
  caps: "Caps lock",
  spacer: "",
};
const LABELS: Record<string, string> = { ...NAMES, left: "<", right: ">", caps: "Caps" };

/** What a key shows. */
export function keyLabel(key: KeyboardKey, upper = false, locale?: string): string {
  if (key.label !== undefined) return key.label;
  const a = key.action;
  if (a.type === "char") return keyText(a, upper, locale);
  if (a.type === "text") return a.text;
  if (a.type === "layout") return a.layout;
  if (a.type === "mark") return a.mark;
  return LABELS[a.type] ?? "";
}

/**
 * What the screen reader says for a key: its character (`"a"`, `"A"`), its text, or its name
 * (`"Space"`, `"Delete"`, `"Done"`); Shift and Caps lock add their state (`"Shift, on"`).
 */
export function keySpokenLabel(key: KeyboardKey, state: ShiftState = { shift: false, caps: false }, locale?: string): string {
  const a = key.action;
  let name: string;
  if (key.spoken !== undefined) name = key.spoken;
  else if (a.type === "char") name = keyText(a, state.shift || state.caps, locale);
  else if (a.type === "text") name = a.text;
  else if (a.type === "layout" || a.type === "mark") name = key.label ?? keyLabel(key);
  else name = NAMES[a.type] ?? "";
  if (a.type === "shift") return `${name}, ${state.shift ? "on" : "off"}`;
  if (a.type === "caps") return `${name}, ${state.caps ? "on" : "off"}`;
  return name;
}

const TONES = ["\u0301", "\u0300", "\u0309", "\u0303", "\u0323"];
const MODIFIERS = ["\u0302", "\u0306", "\u031b"];
const isLetter = (ch: string) => /\p{L}/u.test(ch);

/** A letter split into its base (with any non-tone marks) and its Vietnamese tone mark. */
function splitTone(ch: string): { base: string; tone: string } {
  const d = ch.normalize("NFD");
  let tone = "";
  let base = "";
  for (const c of d) {
    if (TONES.includes(c)) tone = c;
    else base += c;
  }
  return { base, tone };
}

const vowelBase = (ch: string) => "aeiouy".includes(ch.normalize("NFD")[0]!.toLowerCase());
const hasModifier = (ch: string) => MODIFIERS.some((m) => ch.normalize("NFD").includes(m));

/**
 * Which letter of a Vietnamese syllable takes its tone mark, as an index into `letters`, or -1
 * when it has no vowel:
 * - the `u` of `qu` and the `i` of `gi` before another vowel are part of the consonant;
 * - a vowel with a hat, breve or horn (â ă ê ô ơ ư) takes it (the last one: `ươ` → `ơ`);
 * - a single vowel takes it;
 * - in a syllable that ends in a consonant, the last vowel (`toán`, `muốn`);
 * - otherwise the first of two vowels (`hòa`, `mùa`), the middle one of three (`khuỷu`).
 */
export function vietnameseToneIndex(letters: readonly string[]): number {
  const lower = letters.map((c) => splitTone(c).base.normalize("NFC").toLowerCase());
  const vowels: number[] = [];
  lower.forEach((c, i) => {
    if (!vowelBase(c)) return;
    const next = lower[i + 1];
    const nextIsVowel = next !== undefined && vowelBase(next);
    if (i === 1 && c === "u" && lower[0] === "q") return;
    if (i === 1 && c === "i" && lower[0] === "g" && nextIsVowel) return;
    vowels.push(i);
  });
  if (!vowels.length) return -1;
  const marked = vowels.filter((i) => hasModifier(lower[i]!));
  if (marked.length) return marked[marked.length - 1]!;
  if (vowels.length === 1) return vowels[0]!;
  const last = vowels[vowels.length - 1]!;
  if (last < lower.length - 1) return last;
  return vowels.length >= 3 ? vowels[1]! : vowels[0]!;
}

/**
 * Puts `mark` on a letter before the caret, or takes it off when it is there already:
 * - a plain mark goes on the letter right before the caret (`n` + `̃` → `ñ`);
 * - a `tone` goes on the vowel {@link vietnameseToneIndex} picks in the word before the caret, and
 *   replaces the tone it had (`hoa` + sắc → `hóa`, then + huyền → `hòa`).
 * The text is left as it is when there is no letter to mark. A selection collapses to its end first.
 */
export function applyMark(state: TextEditState, mark: string, tone = false): TextEditState {
  const [, end] = selectionRange(state.selection);
  const { value } = state;
  // The letters of the word before the caret, as whole characters.
  const letters: string[] = [];
  let start = end;
  while (start > 0) {
    const prev = previousBoundary(value, start);
    const ch = value.slice(prev, start);
    if (!isLetter(ch)) break;
    letters.unshift(ch.normalize("NFC"));
    start = prev;
    if (!tone) break;
  }
  if (!letters.length) return { value, selection: caret(end) };
  const at = tone ? vietnameseToneIndex(letters) : letters.length - 1;
  if (at < 0) return { value, selection: caret(end) };
  if (tone) {
    for (let i = 0; i < letters.length; i++) {
      const { base, tone: had } = splitTone(letters[i]!);
      letters[i] = (i === at && had !== mark ? base + mark : base).normalize("NFC");
    }
  } else {
    const d = letters[at]!.normalize("NFD");
    letters[at] = (d.includes(mark) ? d.replace(mark, "") : d + mark).normalize("NFC");
  }
  const word = letters.join("");
  const next = value.slice(0, start) + word + value.slice(end);
  return { value: next, selection: caret(start + word.length) };
}

/**
 * What a key does to a text: the new text and caret, or `null` for a key that does not edit
 * (`enter`, `shift`, `caps`, `layout`, `spacer`). `upper` is whether Shift or Caps lock is on.
 */
export function keyboardEdit(state: TextEditState, action: KeyboardAction, upper = false, options: { locale?: string; masked?: boolean } = {}): TextEditState | null {
  switch (action.type) {
    case "char":
      return editText(state, { type: "insert", text: keyText(action, upper, options.locale) });
    case "text":
      return editText(state, { type: "insert", text: action.text });
    case "space":
      return editText(state, { type: "insert", text: " " });
    case "backspace":
      return editText(state, { type: "deleteBackward", unit: "character" }, options);
    case "clear":
      return { value: "", selection: caret(0) };
    case "left":
    case "right":
      return editText(state, { type: "move", direction: action.type === "left" ? "backward" : "forward", unit: "character" });
    case "mark":
      return options.masked ? state : applyMark(state, action.mark, action.tone);
    default:
      return null;
  }
}

/** The range of the character before the caret (or the selection), which Backspace removes. */
export function backspaceRange(state: TextEditState): [start: number, end: number] {
  const [start, end] = selectionRange(state.selection);
  return start !== end ? [start, end] : [previousBoundary(state.value, start), start];
}

/** Keys typing each character of `text`, one unit wide: `chars("qwertyuiop")`. `shifted` gives each one's Shift character. */
export function chars(text: string, shifted?: string): KeyboardKey[] {
  const up = shifted ? [...shifted] : [];
  return [...text].map((ch, i) => ({ action: up[i] ? { type: "char", text: ch, shifted: up[i] } : { type: "char", text: ch } }));
}

/** A key with an action other than typing a character. */
export function actionKey(action: KeyboardAction, width = 1, label?: string, spoken?: string): KeyboardKey {
  const key: KeyboardKey = { action, width };
  if (label !== undefined) key.label = label;
  if (spoken !== undefined) key.spoken = spoken;
  return key;
}

/** A key that switches to the layout with id `layout`, showing `label`; `name` is what it says. */
export const layoutKey = (layout: string, label: string, width = 1.5, name?: string): KeyboardKey =>
  actionKey({ type: "layout", layout }, width, label, name ?? `Switch to ${label}`);

/** The bottom row most layouts share: a switch key, Left, Space, Right, and Done. */
export function bottomRow(switchTo: KeyboardKey, done: KeyboardKey = actionKey({ type: "enter" }, 2)): KeyboardKey[] {
  return [switchTo, actionKey({ type: "left" }), actionKey({ type: "space" }, 4), actionKey({ type: "right" }), actionKey({ type: "clear" }, 1.5), done];
}

const SHIFT = actionKey({ type: "shift" }, 1.5);
const BACKSPACE = actionKey({ type: "backspace" }, 1.5);

/** QWERTY letters with Shift, Caps lock and Delete: the default alphabet. Its id is `"abc"`. */
export const qwertyLayout: KeyboardLayout = {
  id: "abc",
  name: "Letters",
  rows: [
    chars("1234567890"),
    chars("qwertyuiop"),
    [actionKey({ type: "caps" }, 1), ...chars("asdfghjkl")],
    [SHIFT, ...chars("zxcvbnm"), BACKSPACE],
    bottomRow(layoutKey("123", "?123", 1.5, "Numbers and symbols")),
  ],
};

/** Numbers and symbols, the first page (id `"123"`); `#+=` goes to the second. */
export const symbolsLayout: KeyboardLayout = {
  id: "123",
  name: "Numbers and symbols",
  rows: [
    chars("1234567890"),
    chars("@#$_&-+()/"),
    chars("*\"':;!?,."),
    [layoutKey("#+=", "#+=", 1.5, "More symbols"), ...chars("%=[]{}<"), BACKSPACE],
    bottomRow(layoutKey("abc", "ABC", 1.5, "Letters")),
  ],
};

/** More symbols, the second page (id `"#+="`); `123` goes back to the first. */
export const symbolsMoreLayout: KeyboardLayout = {
  id: "#+=",
  name: "More symbols",
  rows: [
    chars("~`|•¶÷×§¬°"),
    chars("£€¥¢^={}\\±"),
    chars("%©®™[]<>·"),
    [layoutKey("123", "123", 1.5, "Numbers and symbols"), ...chars("…¿¡«»¤¦"), BACKSPACE],
    bottomRow(layoutKey("abc", "ABC", 1.5, "Letters")),
  ],
};

/** The layouts a keyboard has by default: QWERTY and the two number and symbol pages. */
export const defaultKeyboardLayouts: readonly KeyboardLayout[] = [qwertyLayout, symbolsLayout, symbolsMoreLayout];

/** The layout with id `id`, or the first one. */
export function findLayout(layouts: readonly KeyboardLayout[], id: string | undefined): KeyboardLayout | undefined {
  return layouts.find((l) => l.id === id) ?? layouts[0];
}

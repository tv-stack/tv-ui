// Atomic inline tokens in a text value: a person, a document or a tag that sits in the text as one
// unit. Each token is one character of the value from Unicode's private use area (U+E000 to U+F8FF),
// and a TokenTable says which token each character stands for. Being one character, a token is
// atomic to everything that edits text: the caret steps over it, a selection takes all of it or
// none, and Backspace deletes it whole. Pure: an opt-in module, `@tv-ui/core/text-tokens`.

import { matchAll } from "../compat";

/** A token: what it stands for, and the label it shows. */
export interface TextToken {
  /** Its id within its kind: a person's or a document's id. */
  id: string;
  /** What the chip shows, and what plain text gets in its place. */
  label: string;
  /** What it is: `"person"`, `"doc"`, `"tag"`. Default `"token"`. */
  kind?: string;
  /** Anything else the app keeps with it. Keep it JSON for saving. */
  data?: unknown;
}

/** The first and last characters a token may take. */
export const TOKEN_FIRST = 0xe000;
export const TOKEN_LAST = 0xf8ff;

/** Whether `ch` is a character a token can take (it may be unknown to a table). */
export const isTokenChar = (ch: string): boolean => ch.length === 1 && ch.charCodeAt(0) >= TOKEN_FIRST && ch.charCodeAt(0) <= TOKEN_LAST;

const keyOf = (t: TextToken) => `${t.kind ?? "token"}:${t.id}`;

/** Which token each character of a value stands for. Share one table between the fields (and the views) that show the same tokens. */
export interface TokenTable {
  /** The character for `token`: the same character for the same kind and id. Throws when all 6400 are taken. */
  charFor(token: TextToken): string;
  /** The token a character stands for, or `undefined`. */
  tokenOf(ch: string): TextToken | undefined;
}

/** A new, empty table. */
export function createTokenTable(): TokenTable {
  const byChar = new Map<string, TextToken>();
  const byKey = new Map<string, string>();
  let next = TOKEN_FIRST;
  return {
    charFor(token) {
      const key = keyOf(token);
      let ch = byKey.get(key);
      if (ch === undefined) {
        if (next > TOKEN_LAST) throw new Error("tv-ui: a token table holds at most 6400 tokens");
        ch = String.fromCharCode(next++);
        byKey.set(key, ch);
      }
      // The latest label and data win: a renamed person shows the new name.
      byChar.set(ch, token);
      return ch;
    },
    tokenOf: (ch) => byChar.get(ch),
  };
}

/** A value split into runs of text and tokens: JSON when the tokens' `data` is, for saving. */
export type TokenSegment = string | TextToken;

/** `value` as runs of text and tokens. A token character the table does not know is dropped. */
export function toSegments(value: string, table: TokenTable): TokenSegment[] {
  const out: TokenSegment[] = [];
  let text = "";
  for (const ch of value) {
    if (!isTokenChar(ch)) {
      text += ch;
      continue;
    }
    const token = table.tokenOf(ch);
    if (!token) continue;
    if (text) out.push(text);
    text = "";
    out.push(token);
  }
  if (text) out.push(text);
  return out;
}

/** The value for runs of text and tokens, adding the tokens to `table`: restores what {@link toSegments} saved. */
export function fromSegments(segments: readonly TokenSegment[], table: TokenTable): string {
  return segments.map((s) => (typeof s === "string" ? stripTokenChars(s) : table.charFor(s))).join("");
}

/** `text` without any token character: text from outside (a paste, a saved string) cannot forge a token. */
export const stripTokenChars = (text: string): string => text.replace(/[-]/g, "");

/** `value` as plain text, each token as its label: to submit to a field that takes no tokens, or to read out. */
export function tokensToText(value: string, table: TokenTable, label: (token: TextToken) => string = (t) => t.label): string {
  return toSegments(value, table)
    .map((s) => (typeof s === "string" ? s : label(s)))
    .join("");
}

const escapeLabel = (s: string) => s.replace(/[\\\]]/g, (c) => `\\${c}`);
const escapeRef = (s: string) => s.replace(/[\\)]/g, (c) => `\\${c}`);
const unescape = (s: string) => s.replace(/\\(.)/g, "$1");
/** `@[label](kind:id)`, with `\` before a `]` in the label or a `)` in the id. */
const MARKUP = /@\[((?:\\.|[^\]\\])*)\]\(((?:\\.|[^)\\])*)\)/g;

/**
 * `value` as one string, each token written `@[label](kind:id)`: to save in a text column, or to send
 * to a server. `data` is not kept; use {@link toSegments} for that. A `@[` typed as text is written as is.
 */
export function toMarkup(value: string, table: TokenTable): string {
  return toSegments(value, table)
    .map((s) => (typeof s === "string" ? s : `@[${escapeLabel(s.label)}](${escapeRef(s.kind ?? "token")}:${escapeRef(s.id)})`))
    .join("");
}

/**
 * The value for a string written by {@link toMarkup}, adding its tokens to `table`. `resolve` may
 * look each one up (to bring back `data`, or a newer label), or return `null` to keep its label as
 * plain text, for a person who is gone.
 */
export function fromMarkup(markup: string, table: TokenTable, resolve?: (token: TextToken) => TextToken | null | undefined): string {
  let out = "";
  let last = 0;
  for (const m of matchAll(markup, MARKUP)) {
    out += stripTokenChars(markup.slice(last, m.index));
    last = m.index! + m[0].length;
    const ref = unescape(m[2]!);
    const colon = ref.indexOf(":");
    const parsed: TextToken = { label: unescape(m[1]!), kind: colon < 0 ? "token" : ref.slice(0, colon), id: colon < 0 ? ref : ref.slice(colon + 1) };
    const token = resolve ? resolve(parsed) : parsed;
    out += token ? table.charFor(token) : stripTokenChars(parsed.label);
  }
  return out + stripTokenChars(markup.slice(last));
}

/** Where a token is in a value. */
export interface TokenPlace {
  index: number;
  token: TextToken;
}

/** Every token in `value`, in order. */
export function tokensIn(value: string, table: TokenTable): TokenPlace[] {
  const out: TokenPlace[] = [];
  for (let i = 0; i < value.length; i++) {
    const token = isTokenChar(value[i]!) ? table.tokenOf(value[i]!) : undefined;
    if (token) out.push({ index: i, token });
  }
  return out;
}

/** The token at `index` of `value`, if one is there. */
export const tokenAt = (value: string, index: number, table: TokenTable): TextToken | undefined =>
  isTokenChar(value[index] ?? "") ? table.tokenOf(value[index]!) : undefined;

/** The token a selection covers exactly (`{ anchor: 3, focus: 4 }` over a token), if it does. */
export function selectedToken(value: string, selection: { anchor: number; focus: number }, table: TokenTable): TokenPlace | undefined {
  const start = Math.min(selection.anchor, selection.focus);
  if (Math.abs(selection.anchor - selection.focus) !== 1) return undefined;
  const token = tokenAt(value, start, table);
  return token && { index: start, token };
}

/** A trigger being typed: `@ad` before the caret. */
export interface TokenQuery {
  /** Where the trigger character is. */
  start: number;
  /** The caret: the end of the query. */
  end: number;
  /** What was typed after the trigger. */
  query: string;
}

/**
 * The query typed after `trigger` up to the caret, or `null`: the trigger must start the value or
 * follow a space, and the query must not hold a space (with `spaces`, it may hold single spaces)
 * nor a token, nor be longer than `maxLength` (default 40).
 */
export function tokenQuery(value: string, caret: number, trigger: string, options: { spaces?: boolean; maxLength?: number } = {}): TokenQuery | null {
  const max = options.maxLength ?? 40;
  for (let i = caret - 1; i >= 0 && caret - i - 1 <= max; i--) {
    const ch = value[i]!;
    if (value.startsWith(trigger, i) && (i === 0 || /\s/.test(value[i - 1]!))) {
      const query = value.slice(i + trigger.length, caret);
      return { start: i, end: caret, query };
    }
    if (isTokenChar(ch) || ch === "\n") return null;
    if (/\s/.test(ch) && (!options.spaces || /\s/.test(value[i - 1] ?? " "))) return null;
  }
  return null;
}

/**
 * Puts `token` in place of `from` to `to` (a typed `@ad`), with a space after it unless one follows
 * already. Returns the new value and the caret after the space.
 */
export function insertToken(value: string, from: number, to: number, token: TextToken, table: TokenTable): { value: string; caret: number } {
  const ch = table.charFor(token);
  const space = value[to] === " " ? "" : " ";
  return { value: value.slice(0, from) + ch + space + value.slice(to), caret: from + 1 + 1 };
}

/** Turns typed text into a token: `#news` into a tag, a link into a document. */
export interface TokenRule {
  /** What to look for. Its first match per run of text is taken, so give it no `g` flag. */
  pattern: RegExp;
  /** The token for a match, or `null` to leave it as text. */
  token(match: RegExpExecArray): TextToken | null | undefined;
}

/**
 * Applies `rules` to the text of `value`: each match becomes its token. A match still being typed is
 * left alone: one the caret is in or right after. A match counts once the next character is typed
 * (a space, a punctuation mark), or at once when the caret is elsewhere (a paste, a restored value).
 * Returns the new value and caret, or `null` when nothing changed.
 */
export function deriveTokens(value: string, caret: number, rules: readonly TokenRule[], table: TokenTable): { value: string; caret: number } | null {
  let out = value;
  let at = caret;
  for (const rule of rules) {
    const flags = rule.pattern.flags.includes("g") ? rule.pattern.flags : `${rule.pattern.flags}g`;
    let next = "";
    let last = 0;
    let moved = at;
    for (const m of matchAll(out, new RegExp(rule.pattern.source, flags))) {
      const start = m.index!;
      const end = start + m[0].length;
      if (!m[0] || Array.from(m[0]).some(isTokenChar) || (at > start && at <= end)) continue;
      const token = rule.token(m as RegExpExecArray);
      if (!token) continue;
      next += out.slice(last, start) + table.charFor(token);
      // The caret after the match moves back by what the token replaced.
      if (at >= end) moved -= m[0].length - 1;
      last = end;
    }
    if (last === 0) continue;
    out = next + out.slice(last);
    at = moved;
  }
  return out === value ? null : { value: out, caret: at };
}

/** What a field is, to tell whether it can hold tokens. */
export interface TokenFieldTraits {
  masked?: boolean;
  format?: unknown;
  pattern?: RegExp;
  inputMode?: string;
}

/**
 * Why a field cannot hold tokens, or `null` when it can. A masked field draws no tokens and hides its
 * value; a format or a pattern reshapes or tests every character, which a token is not; a numeric,
 * decimal, phone, email or URL field asks for a keyboard without words.
 */
export function tokenSupport(field: TokenFieldTraits): string | null {
  if (field.masked) return "a masked field cannot hold tokens";
  if (field.format !== undefined) return "a field with a format cannot hold tokens";
  if (field.pattern) return "a field with a pattern cannot hold tokens";
  if (field.inputMode && field.inputMode !== "text" && field.inputMode !== "search") return `a field with inputMode "${field.inputMode}" cannot hold tokens`;
  return null;
}

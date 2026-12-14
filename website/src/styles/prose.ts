import * as stylex from "@stylexjs/stylex";
import { colors, fonts, layout } from "./tokens.stylex";
import { cx } from "./site";

// The reading column. Rendered Markdown has no classes of its own and StyleX only styles the
// element a class is on (no descendant selectors), so styleHtml() puts these classes on the
// rendered tags when a page is built (components/Localized.astro). Shiki colours its tokens itself
// with light-dark() (astro.config.mjs), which follows the theme's color-scheme.
const anchorOffset = `calc(${layout.navHeight} + 1rem)`;

export const prose = stylex.create({
  // A word longer than the line (a long inline code path on a phone) breaks rather than widen the page.
  article: { maxWidth: "46rem", color: colors.subtle, overflowWrap: "break-word" },
  h1: {
    color: colors.foreground,
    fontSize: "2rem",
    fontWeight: 500,
    letterSpacing: "-0.025em",
    lineHeight: 1.2,
    margin: "0.5rem 0 0.75rem",
  },
  label: { marginBottom: "0.75rem" },
  standfirst: {
    fontSize: "1.05rem",
    marginTop: 0,
    paddingBottom: "1.75rem",
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colors.border,
  },
  // Shown above a page that has no translation yet.
  notice: {
    margin: "0.75rem 0",
    padding: "0.5rem 0.75rem",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
    backgroundColor: colors.muted,
    fontSize: 13,
  },
  h2: {
    color: colors.foreground,
    fontSize: "1.25rem",
    fontWeight: 500,
    letterSpacing: "-0.01em",
    margin: "3rem 0 0.75rem",
    scrollMarginTop: anchorOffset,
  },
  h3: {
    color: colors.foreground,
    fontSize: "1rem",
    fontWeight: 500,
    margin: "2rem 0 0.5rem",
    scrollMarginTop: anchorOffset,
  },
  strong: { color: colors.foreground },
  link: {
    color: colors.foreground,
    textDecorationLine: "underline",
    textDecorationColor: { default: colors.input, ":hover": "currentColor" },
    textUnderlineOffset: 3,
  },
  // A link in a table: underlined on hover only.
  cellLink: {
    color: colors.foreground,
    textDecorationLine: { default: "none", ":hover": "underline" },
    textDecorationColor: "currentColor",
    textUnderlineOffset: 3,
  },
  code: {
    padding: "0.15em 0.3em",
    backgroundColor: colors.muted,
    color: colors.foreground,
    fontSize: "0.85em",
    borderRadius: 0,
  },
  // The frame of a table: as wide as the column. Nothing scrolls sideways on a docs page, so cells wrap
  // instead (see `cell`).
  tableScroll: {
    maxWidth: "100%",
  },
  // A picture (a screenshot of an app, 1920 wide) shrinks to the column: nothing scrolls sideways.
  img: {
    maxWidth: "100%",
    height: "auto",
  },
  // Tables: a framed panel, a quiet header row, hairlines between rows.
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.border,
  },
  // A long type or name breaks anywhere rather than widen the table past the column.
  cell: {
    textAlign: "left",
    verticalAlign: "top",
    overflowWrap: "anywhere",
    padding: "10px 16px",
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colors.border,
  },
  th: { fontSize: 13, fontWeight: 400, color: colors.subtle },
  td: { color: colors.foreground },
  // A highlighted code block (Shiki): a framed panel. Examples are formatted to 80 columns
  // (scripts/format-docs.mjs); a narrower column wraps their lines rather than scroll sideways.
  pre: {
    margin: "1.25rem 0",
    padding: "14px 16px",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.frame,
    backgroundColor: colors.background,
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 1.7,
  },
  preCode: { padding: 0, backgroundColor: "transparent", fontSize: "inherit" },
  // A live preview: a 16:9 frame of the 1080p stage, outlined while it has keyboard focus.
  preview: {
    display: "block",
    margin: "1.5rem 0 0.75rem",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colors.frame,
    backgroundColor: colors.background,
    outline: { default: null, ":focus-within": `2px solid ${colors.blue}` },
    outlineOffset: { default: null, ":focus-within": 2 },
  },
});

/** Which class each rendered tag gets. `pre` also loses Shiki's own background. */
export interface ProseClasses {
  h2?: string;
  h3?: string;
  a?: string;
  cellLink?: string;
  strong?: string;
  code?: string;
  pre?: string;
  preCode?: string;
  table?: string;
  tableScroll?: string;
  img?: string;
  th?: string;
  td?: string;
  preview?: string;
}

export const proseClasses: ProseClasses = {
  h2: cx(prose.h2),
  h3: cx(prose.h3),
  a: cx(prose.link),
  cellLink: cx(prose.cellLink),
  strong: cx(prose.strong),
  code: cx(prose.code),
  pre: cx(prose.pre),
  preCode: cx(prose.preCode),
  table: cx(prose.table),
  tableScroll: cx(prose.tableScroll),
  img: cx(prose.img),
  th: cx(prose.cell, prose.th),
  td: cx(prose.cell, prose.td),
  preview: cx(prose.preview),
};

const addClass = (tag: string, cls: string | undefined) => {
  if (!cls) return tag;
  return /\sclass="/.test(tag) ? tag.replace(/\sclass="/, ` class="${cls} `) : tag.replace(/^<([\w-]+)/, `<$1 class="${cls}"`);
};

/** Puts the classes on the tags of rendered Markdown (or Shiki output). */
export function styleHtml(html: string, classes: ProseClasses = proseClasses): string {
  return (
    html
      // Code blocks first: their <code> is not inline code, and Shiki's background gives way to the panel's.
      .replace(/(<pre\b[^>]*>)(\s*<code\b[^>]*>)?/g, (_, pre: string, code = "") =>
        addClass(pre.replace(/background-color:[^;"]*;?/, ""), classes.pre) + (code && addClass(code, classes.preCode)),
      )
      // Links inside table cells are quieter than links in running text.
      .replace(/<td\b[^>]*>[\s\S]*?<\/td>/g, (cell) => cell.replace(/<a\b[^>]*>/g, (a) => addClass(a, classes.cellLink)))
      // Each table in a frame that scrolls it sideways.
      .replace(/<table\b[\s\S]*?<\/table>/g, (table) => `<div class="${classes.tableScroll ?? ""}">${table}</div>`)
      .replace(/<(h2|h3|strong|table|th|td|img|tv-preview)\b[^>]*>/g, (tag, name: string) =>
        addClass(tag, classes[name === "tv-preview" ? "preview" : (name as keyof ProseClasses)]),
      )
      .replace(/<a\b(?![^>]*\sclass=")[^>]*>/g, (a) => addClass(a, classes.a))
      .replace(/<code\b(?![^>]*\sclass=")[^>]*>/g, (code) => addClass(code, classes.code))
  );
}

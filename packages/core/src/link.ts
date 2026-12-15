// Links: where an `href` leads (inside the app or out of it), how a page opens one in a new tab or
// window, and the commands of a link's menu. Plain functions: the Link component and the adapters'
// `links` extension use them.

/** How to open a link: in place (`"self"`), in a new tab (`"tab"`) or in a new window (`"window"`). */
export type LinkOpen = "self" | "tab" | "window";

/** Where a link opens when it is pressed: in place (`"_self"`, the default) or in a new tab (`"_blank"`). */
export type LinkTarget = "_self" | "_blank";

/** How long OK (or a finger) is held on a link before its menu opens, in milliseconds. */
export const LINK_LONG_PRESS = 500;

/** `href` as an absolute URL, read against `base` (the page's address). `href` itself when it cannot be read. */
export function resolveHref(href: string, base?: string): string {
  try {
    return new URL(href, base).href;
  } catch {
    return href;
  }
}

/**
 * Whether `href` leads out of the app: a URL of another origin, or a scheme of its own (`mailto:`,
 * `tel:`). A path (`/title/1`, `title/1`, `?q=x`, `#top`) and a URL of the page's own origin lead
 * inside it. Without a `base`, only an href with a scheme of its own leads out.
 */
export function isExternalHref(href: string, base?: string): boolean {
  if (!base) return /^[a-z][a-z\d+.-]*:/i.test(href);
  try {
    return new URL(href, base).origin !== new URL(base).origin;
  } catch {
    return false;
  }
}

/** The third argument of `window.open` for `how`: a new tab or window never reaches back to the app (`noopener`). */
export function openFeatures(how: Exclude<LinkOpen, "self">): string {
  return how === "window" ? "noopener,popup" : "noopener";
}

/**
 * How a click opens a link, from the keys held: Shift a new window, Ctrl or Cmd (Meta) a new tab,
 * the middle button (`button` 1) a new tab; `null` for a plain click, which presses the link.
 */
export function clickOpen(e: { button?: number; ctrl?: boolean; meta?: boolean; shift?: boolean }): Exclude<LinkOpen, "self"> | null {
  if (e.button === 1) return "tab";
  if (e.button !== undefined && e.button !== 0) return null;
  if (e.shift) return "window";
  if (e.ctrl || e.meta) return "tab";
  return null;
}

/** A built-in command of a link's menu. */
export type LinkCommand = "open" | "openTab" | "openWindow" | "copyLink" | "copyText" | "share";

/** The commands of a link's menu, in their order. */
export const LINK_COMMANDS: readonly LinkCommand[] = ["open", "openTab", "openWindow", "copyLink", "copyText", "share"];

/** The commands' labels in English: what each item says and the screen reader announces. */
export const LINK_COMMAND_LABELS: Record<LinkCommand, string> = {
  open: "Open link",
  openTab: "Open in new tab",
  openWindow: "Open in new window",
  copyLink: "Copy link address",
  copyText: "Copy link text",
  share: "Share…",
};

/** What the platform can do with a link, for {@link linkCommands}. */
export interface LinkAbilities {
  /** It opens new tabs and windows (a browser; not a TV). */
  windows?: boolean;
  /** It has a clipboard to copy to. */
  clipboard?: boolean;
  /** It has a share sheet (a phone's). */
  share?: boolean;
  /** The link has text of its own to copy. */
  text?: boolean;
}

/** The commands a link's menu shows on a platform that can do `can`: those it cannot do are left out. */
export function linkCommands(can: LinkAbilities): LinkCommand[] {
  return LINK_COMMANDS.filter((c) => {
    if (c === "openTab" || c === "openWindow") return !!can.windows;
    if (c === "copyLink") return !!can.clipboard;
    if (c === "copyText") return !!can.clipboard && !!can.text;
    if (c === "share") return !!can.share;
    return true;
  });
}

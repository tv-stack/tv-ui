// A remote's and a keyboard's keys in the kit's terms. Plain data in, plain data out: it reads the fields
// of a key event and no DOM, so every adapter and every framework binding names keys the same way.

/**
 * A key pressed while a focusable has focus. `key` is the keyboard event's `key`: a printable
 * character (`"a"`, `"é"`, `" "`) or a key name (`"Enter"`, `"Backspace"`, `"Delete"`,
 * `"ArrowLeft"`, `"Home"`, `"Escape"`…). A remote's Back key arrives as `"Back"`, whatever the
 * platform calls it; a key an input method is composing arrives as `"Process"`.
 */
export interface HostKeyEvent {
  key: string;
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
  meta: boolean;
  /** Sent again because the key is held down. */
  repeat: boolean;
}

// What platforms call a remote's Back key: webOS (GoBack, 461), Tizen (XF86Back, 10009), browsers.
const BACK_NAMES = new Set(["Back", "GoBack", "XF86Back", "BrowserBack"]);
const BACK_CODES = new Set([461, 10009]);
// Key names for engines that report only a keyCode (old webOS and Tizen browsers).
const CODE_NAMES: Record<number, string> = {
  8: "Backspace",
  9: "Tab",
  13: "Enter",
  27: "Escape",
  32: " ",
  35: "End",
  36: "Home",
  37: "ArrowLeft",
  38: "ArrowUp",
  39: "ArrowRight",
  40: "ArrowDown",
  46: "Delete",
};

/** The fields of a DOM keyboard event the adapter reads; an adapter's key handlers get one. */
export interface KeyLike {
  key?: string;
  keyCode?: number;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  repeat?: boolean;
}

/** A keyboard event as a {@link HostKeyEvent}: Back keys as `"Back"`, a key in composition as `"Process"`. */
export function toHostKey(e: KeyLike): HostKeyEvent {
  const code = e.keyCode ?? 0;
  let key = e.key && e.key !== "Unidentified" ? e.key : (CODE_NAMES[code] ?? "Unidentified");
  if (BACK_NAMES.has(key) || BACK_CODES.has(code)) key = "Back";
  if (code === 229) key = "Process";
  return { key, shift: !!e.shiftKey, ctrl: !!e.ctrlKey, alt: !!e.altKey, meta: !!e.metaKey, repeat: !!e.repeat };
}

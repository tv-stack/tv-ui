// DOM helpers every adapter that runs in a browser shares: key events in kit terms, the browser's
// clipboard, the files a paste carries, and the platform's text entry, a hidden DOM input (focusing one is what brings up a TV's or a phone's
// on-screen keyboard, runs input methods and receives pastes). No renderer: plain DOM.
import { runWithOwner } from "solid-js";
import { LINK_LONG_PRESS, openFeatures } from "@tv-ui/core";
import type {
  FocusableProps,
  HostAdapterExtension,
  HostClipboard,
  HostFile,
  HostKeyEvent,
  HostLayout,
  HostLinks,
  TargetFilter,
  TextInputHandle,
  TextInputSession,
} from "./types";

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

const call = <T>(fn: () => T): T => runWithOwner(null, fn) as T;

const TEXT_INPUT_ATTR = "data-tv-ui-text-input";
let activeTextInputs = 0;

/**
 * Whether a platform text input (opened by {@link openTextInput}) or a DOM text field (`<input>`,
 * `<textarea>`, `<select>`, or `contentEditable`) is actively being edited right now, so desktop
 * shortcuts can avoid hijacking typing.
 */
export function isEditingText(): boolean {
  if (activeTextInputs > 0) return true;
  if (typeof document === "undefined") return false;
  const active = document.activeElement as { tagName?: string; isContentEditable?: boolean } | null;
  if (!active) return false;
  if (active.isContentEditable) return true;
  const tag = active.tagName?.toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Whether a DOM event's `target` belongs to an external DOM element matching `filter` (e.g. an
 * embedded DOM code editor) that the canvas app's global listeners should leave alone. Never treats
 * tv-ui's own hidden text input as external.
 */
export function isExternalTarget(target: EventTarget | null | undefined, filter?: TargetFilter): boolean {
  if (!filter || !target) return false;
  if (typeof filter === "function") return filter(target);
  const el = target as { tagName?: string; hasAttribute?: (name: string) => boolean; closest?: (sel: string) => unknown };
  if (el.hasAttribute?.(TEXT_INPUT_ATTR)) return false;
  if (typeof filter === "string") return !!el.closest?.(filter);
  if (el.closest?.("[data-tv-ui-ignore]")) return true;
  const tag = el.tagName?.toUpperCase();
  return !!tag && tag !== "CANVAS" && tag !== "BODY" && tag !== "HTML";
}

function placeInput(el: HTMLElement, rect?: HostLayout, toCss?: (r: HostLayout) => HostLayout): void {
  if (!rect) return;
  const css = toCss ? toCss(rect) : rect;
  const maxX = typeof innerWidth === "number" ? Math.max(0, innerWidth - 1) : Infinity;
  const maxY = typeof innerHeight === "number" ? Math.max(0, innerHeight - 1) : Infinity;
  const x = Math.max(0, Math.min(maxX, Math.round(css.x)));
  const y = Math.max(0, Math.min(maxY, Math.round(css.y)));
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.height = `${Math.max(1, Math.round(css.height))}px`;
}

/**
 * Opens a hidden `<input>` (a `<textarea>` for several lines) for a field that starts editing and
 * focuses it, so the platform shows its keyboard and sends composed and pasted text. When
 * `session.rect` is given (and optional `toCss` maps stage pixels to viewport CSS pixels), the
 * hidden input is placed at that rect so OS IME candidate windows appear beside the active caret.
 * Keys the field consumes are default-prevented by the adapter, so they never reach the input as
 * well. Returns `null` where there is no DOM.
 */
export function openTextInput(session: TextInputSession, toCss?: (rect: HostLayout) => HostLayout): TextInputHandle | null {
  if (typeof document === "undefined" || typeof document.createElement !== "function" || !document.body) return null;
  const el = document.createElement(session.multiline ? "textarea" : "input") as HTMLInputElement & HTMLTextAreaElement;
  // In view (an off-screen input makes some browsers scroll to it) but invisible and click-through.
  Object.assign(el.style, {
    position: "fixed",
    left: "0",
    top: "0",
    width: "1px",
    height: "1px",
    padding: "0",
    border: "0",
    margin: "0",
    opacity: "0",
    color: "transparent",
    background: "transparent",
    caretColor: "transparent",
    pointerEvents: "none",
    // 16px stops iOS from zooming the page in on focus.
    fontSize: "16px",
    resize: "none",
  });
  placeInput(el, session.rect, toCss);
  for (const [name, value] of [
    ["autocomplete", "off"],
    ["autocorrect", "off"],
    ["autocapitalize", "off"],
    ["spellcheck", "false"],
    ["inputmode", session.inputMode ?? "text"],
    [TEXT_INPUT_ATTR, ""],
    // The app speaks for itself through its announcer: screen readers skip the stand-in.
    ["aria-hidden", "true"],
  ]) {
    el.setAttribute(name!, value!);
  }
  let masked = !!session.masked;
  if (!session.multiline) el.type = masked ? "password" : "text";
  el.readOnly = !!session.readOnly;
  el.value = session.value;

  let composing = false;
  let closed = false;
  const select = (start: number, end: number) => {
    try {
      el.setSelectionRange(Math.min(start, end), Math.max(start, end), start > end ? "backward" : "forward");
    } catch {
      // Some input types refuse a selection; the field keeps its own.
    }
  };
  const report = () => call(() => session.onInput(el.value, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, composing));
  const onInput = () => report();
  const onCompositionStart = () => {
    composing = true;
  };
  const onCompositionEnd = () => {
    composing = false;
    report();
  };
  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData("text/plain") ?? "";
    if (call(() => session.onPaste?.(text)) === true) e.preventDefault();
  };
  const onBlur = () => {
    if (closed) return;
    teardown();
    call(() => session.onClose?.());
  };
  // A press on the app's canvas would take focus from the input (and close a phone's keyboard)
  // only for the click to open it again: keep it. A click elsewhere on the page still blurs it.
  const onMouseDown = (e: Event) => {
    if ((e.target as { tagName?: string } | null)?.tagName === "CANVAS") e.preventDefault();
  };
  // Up and Down leave a one-line field for the remote to move focus; the input would move its own
  // caret to an edge, out of step with the field's.
  const onKeyDown = (e: KeyboardEvent) => {
    if (!session.multiline && (e.key === "ArrowUp" || e.key === "ArrowDown")) e.preventDefault();
  };
  el.addEventListener("keydown", onKeyDown as EventListener);
  el.addEventListener("input", onInput);
  el.addEventListener("compositionstart", onCompositionStart);
  el.addEventListener("compositionend", onCompositionEnd);
  el.addEventListener("paste", onPaste as EventListener);
  el.addEventListener("blur", onBlur);
  document.addEventListener("mousedown", onMouseDown, true);

  function teardown() {
    if (closed) return;
    closed = true;
    activeTextInputs = Math.max(0, activeTextInputs - 1);
    el.removeEventListener("keydown", onKeyDown as EventListener);
    el.removeEventListener("input", onInput);
    el.removeEventListener("compositionstart", onCompositionStart);
    el.removeEventListener("compositionend", onCompositionEnd);
    el.removeEventListener("paste", onPaste as EventListener);
    el.removeEventListener("blur", onBlur);
    document.removeEventListener("mousedown", onMouseDown, true);
    el.remove();
  }

  activeTextInputs++;
  document.body.appendChild(el);
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  select(session.selectionStart, session.selectionEnd);

  return {
    update(value, start, end, options) {
      if (closed) return;
      if (options?.rect) placeInput(el, options.rect, toCss);
      // Writing to the input mid-composition would cancel what the input method is building.
      if (composing) return;
      if (options?.masked !== undefined && options.masked !== masked && !session.multiline) {
        masked = options.masked;
        el.type = masked ? "password" : "text";
      }
      if (el.value !== value) el.value = value;
      select(start, end);
    },
    close() {
      if (closed) return;
      teardown();
      el.blur();
    },
  };
}

type AsyncClipboard = {
  writeText?(text: string): Promise<void>;
  readText?(): Promise<string>;
  read?(): Promise<{ types: readonly string[]; getType(type: string): Promise<Blob> }[]>;
};

const clipboardApi = () => (typeof navigator !== "undefined" ? (navigator as { clipboard?: AsyncClipboard }).clipboard : undefined);

/**
 * The browser's async Clipboard API, for a menu's Copy and Paste: what every browser adapter's
 * `clipboard` extension adds. A browser asks for permission to read it, or refuses outside a secure
 * (https) page: the calls then resolve `false` and `null`, and the kit falls back on its own clipboard.
 */
export const domClipboard: HostClipboard = {
  async writeText(text) {
    try {
      await clipboardApi()!.writeText!(text);
      return true;
    } catch {
      return false;
    }
  },
  async read() {
    const c = clipboardApi();
    try {
      if (!c?.read) return c?.readText ? { text: await c.readText(), files: [] } : null;
      let text = "";
      const files: HostFile[] = [];
      for (const item of await c.read()) {
        for (const type of item.types) {
          const blob = await item.getType(type);
          if (type === "text/plain") text ||= await blob.text();
          else if (!type.startsWith("text/")) files.push({ name: "", type, size: blob.size, data: blob });
        }
      }
      return { text, files };
    } catch {
      return null;
    }
  },
};

/**
 * A paste into a field also hands its files over (an image copied from a page, a file from the
 * desktop), as the DOM's File objects in `onPaste`'s second argument: what every browser adapter's
 * `paste-files` extension is. Without it, `onPaste` gets the text alone.
 */
export const pasteFiles: HostAdapterExtension = (adapter) => ({
  ...adapter,
  openTextInput(session) {
    // The paste's files, read ahead of the text input's own paste handler (capture runs first).
    let files: HostFile[] = [];
    const onPaste = (e: ClipboardEvent) => {
      files = Array.from(e.clipboardData?.files ?? [], (f) => ({ name: f.name, type: f.type, size: f.size, data: f }));
    };
    const listen = typeof document !== "undefined" && typeof document.addEventListener === "function";
    if (listen) document.addEventListener("paste", onPaste as EventListener, true);
    const stop = () => listen && document.removeEventListener("paste", onPaste as EventListener, true);
    const handle = adapter.openTextInput({
      ...session,
      onInput: session.onInput,
      onPaste: (text) => {
        const taken = session.onPaste?.(text, { text, files });
        files = [];
        return taken;
      },
      onClose() {
        stop();
        session.onClose?.();
      },
    });
    if (!handle) {
      stop();
      return null;
    }
    return {
      update: handle.update,
      close() {
        stop();
        handle.close();
      },
    };
  },
});

/**
 * The browser's links, for an adapter's `links` extension: a new tab or window through `window.open`
 * (with `noopener`; only when `windows`, else in place), the page's address otherwise, the share
 * sheet through `navigator.share`, and the link under the pointer as `hovered` reads it.
 */
export function domLinks(windows: boolean, hovered: () => string | null): HostLinks {
  return {
    windows,
    open(url, how) {
      if (how !== "self" && windows && typeof window.open === "function") return void window.open(url, "_blank", openFeatures(how));
      globalThis.location?.assign?.(url);
    },
    canShare: () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    share: (link) => navigator.share({ url: link.url, title: link.title }),
    hovered,
  };
}

// Options objects, not `true`: some engines do not remove a listener added with a bare `true`.
const CAPTURE = { capture: true };
// The OK press held on a link now, while its key is down.
let held: { timer: ReturnType<typeof setTimeout>; fired: boolean; stop(): void } | null = null;

/**
 * OK held on a focused link that has a menu (`href` and `onContextMenu`): takes the key from the
 * focus engine and waits for its release. Let go before {@link LINK_LONG_PRESS}, the link is pressed
 * (`onPress`) as OK would; held that long, its menu opens under it (`onContextMenu` at its bottom
 * left) and the release presses nothing. OK with Shift, Ctrl, Alt or Cmd is left alone. `keyups` is
 * where the release is heard. Returns whether it took the key.
 */
export function holdLinkKey(e: KeyLike, focused: { props: FocusableProps; height: number } | null, keyups: EventTarget): boolean {
  if (toHostKey(e).key !== "Enter") return false;
  // Its repeats while it is held, wherever the focus went (the menu that opened): no item is chosen by them.
  if (held && e.repeat) return true;
  held?.stop();
  const props = focused?.props;
  if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || !props?.href || !props.onContextMenu || props.disabled) return false;
  const up = (u: Event) => {
    if (toHostKey(u as KeyLike).key !== "Enter") return;
    const fired = press.fired;
    press.stop();
    if (!fired) runWithOwner(null, () => props.onPress?.());
  };
  const press = {
    fired: false,
    timer: setTimeout(() => {
      press.fired = true;
      runWithOwner(null, () => props.onContextMenu!({ x: 0, y: focused!.height, clicks: 1, shift: false }));
    }, LINK_LONG_PRESS),
    stop() {
      clearTimeout(press.timer);
      keyups.removeEventListener("keyup", up, CAPTURE);
      if (held === press) held = null;
    },
  };
  held = press;
  keyups.addEventListener("keyup", up, CAPTURE);
  return true;
}

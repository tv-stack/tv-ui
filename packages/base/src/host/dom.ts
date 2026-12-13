// DOM helpers every adapter that runs in a browser shares: key events in kit terms, and the
// platform's text entry, a hidden DOM input (focusing one is what brings up a TV's or a phone's
// on-screen keyboard, runs input methods and receives pastes). No renderer: plain DOM.
import { runWithOwner } from "solid-js";
import type { HostKeyEvent, TextInputHandle, TextInputSession } from "./types";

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

/**
 * Opens a hidden `<input>` (a `<textarea>` for several lines) for a field that starts editing and
 * focuses it, so the platform shows its keyboard and sends composed and pasted text. Keys the field
 * consumes are default-prevented by the adapter, so they never reach the input as well. Returns
 * `null` where there is no DOM.
 */
export function openTextInput(session: TextInputSession): TextInputHandle | null {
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
  for (const [name, value] of [
    ["autocomplete", "off"],
    ["autocorrect", "off"],
    ["autocapitalize", "off"],
    ["spellcheck", "false"],
    ["inputmode", session.inputMode ?? "text"],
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
    closed = true;
    el.removeEventListener("keydown", onKeyDown as EventListener);
    el.removeEventListener("input", onInput);
    el.removeEventListener("compositionstart", onCompositionStart);
    el.removeEventListener("compositionend", onCompositionEnd);
    el.removeEventListener("paste", onPaste as EventListener);
    el.removeEventListener("blur", onBlur);
    document.removeEventListener("mousedown", onMouseDown, true);
    el.remove();
  }

  document.body.appendChild(el);
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  select(session.selectionStart, session.selectionEnd);

  return {
    update(value, start, end, options) {
      // Writing to the input mid-composition would cancel what the input method is building.
      if (closed || composing) return;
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

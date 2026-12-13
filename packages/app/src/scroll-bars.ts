// The app's default scroll bars: on a desktop, a phone or a tablet, every list a block or a screen
// scrolls draws one; a TV gets none. AppFrame (./frame) hands them to every block below it. Rows draw
// none unless they ask (the bar's default) but still take the wheel, Shift and sideways swipes.
import { createSignal, type Accessor } from "solid-js";
import type { ScrollBarFeature } from "@tv-ui/base";
import { scrollBar } from "@tv-ui/component/scroll-bar";
import { hasTouch, isDesktop } from "./stage";

/**
 * The scroll bar every screen gets by default, for this device: on a desktop, bars that show while
 * the mouse is in use and drag with a press (`drag`, with the adapter's `dragScroll`); on anything
 * with a touch screen and no fine main pointer (a phone, a tablet), bars that show only while their
 * list scrolls, as a phone's own do, and a swipe drags; on a TV `undefined`: no bar, no node, no work.
 */
export function defaultScrollBar(): ScrollBarFeature | undefined {
  if (!hasScrollBars()) return undefined;
  if (isDesktop()) return scrollBar({ drag: true });
  return scrollBar({ drag: true, show: "scroll" });
}

/** Whether this device gets scroll bars by default (a desktop, or anything with a touch screen): a "Show scroll bars" setting shows only then. */
export const hasScrollBars = (): boolean => isDesktop() || hasTouch();

/** Where the "Show scroll bars" setting is kept in the browser's storage. */
export const SCROLL_BARS_KEY = "tv-ui.scrollBars";

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    // Storage can be off (a private window) or missing (a TV's local files): nothing kept.
    return null;
  }
}

/**
 * The "Show scroll bars" setting, kept in the browser's storage under `key` (storage can be off or
 * full: it then lasts until the page reloads). Returns the setting and its setter; give the setting
 * to AppFrame's `showScrollBars` (or `ScrollBarProvider`'s `enabled`) and the setter to a toggle in
 * the app's settings. The wheel, a drag and a swipe still scroll with the bars off.
 */
export function createScrollBarSetting(key: string = SCROLL_BARS_KEY): [Accessor<boolean>, (on: boolean) => void] {
  const [on, setOn] = createSignal(stored(key) !== "off");
  const set = (next: boolean) => {
    setOn(next);
    try {
      localStorage.setItem(key, next ? "on" : "off");
    } catch {
      // Not kept; it still applies until the page reloads.
    }
  };
  return [on, set];
}

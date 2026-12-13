// The clipboard extension: the browser's async Clipboard API, for a menu's Copy and Paste. Opt-in:
// `createRendererWith([clipboard], options, target)`. A browser asks for permission to read it, or
// refuses outside a secure (https) page: the calls then resolve `false` and `null`, and the kit
// falls back on its own clipboard. The clipboard itself is the DOM helper every browser adapter shares.
import { domClipboard, type HostAdapterExtension } from "@tv-ui/base";

export { domClipboard };

/** Adds `clipboard`: the browser's clipboard, for menus. */
export const clipboard: HostAdapterExtension = (adapter) => ({ ...adapter, clipboard: domClipboard });

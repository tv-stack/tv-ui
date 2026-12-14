// What the host's lists and the pointer's focus tell an opt-in extension: empty unless one fills it
// (the `reveal` extension, ./reveal, which `scroll` brings along). An app with none ships none of
// that code: a list calls nothing here but an empty check.
import type { ElementNode } from "@solidtv/solid";
import type { Orientation } from "@tv-ui/core";

/** Calls from the host into an extension, set once by the extension that needs them. */
export const listHooks: {
  /** A list was made: the first call starts what the extension watches. */
  made?(): void;
  /** A list moved its selection; its scrolling runs next. */
  selected?(list: ElementNode): void;
  /** A list was laid out. */
  laidOut?(list: ElementNode): void;
  /** The pointer is about to give `node` the focus. */
  pointerFocus?(node: ElementNode): void;
  /** `node` is about to get the focus at once (`focus(node, { instant: true })`): its lists move without a transition. */
  instant?(node: ElementNode): void;
  /** How far a list may scroll past its end (`scrollPastEnd`), from its start: 0 for none. */
  reach?(list: ElementNode, o: Orientation): number;
} = {};

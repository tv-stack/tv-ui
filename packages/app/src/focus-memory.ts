// Going back to a screen puts the focus back where it was: the second card of the third rail, not
// the screen's first control. A screen is mounted again when it is shown, so what is kept is the way
// to the focused node from the screen's root (the index of each node in its parent), per entry (a
// history entry, a screen). Opening a screen anew forgets what its entry held (`forgetFocus`).
//
// It reads the tree through the host contract (`activeNode`, `parentNode`, `childNodes`,
// `hasFocusable`, `focus`), so it works under every adapter that has them.
import { createEffect } from "solid-js";
import { useHost, type HostAdapter, type HostNode } from "@tv-ui/base";

const kept = new Map<string, number[]>();

/** Forgets the focus kept for `entry`: the screen opened there starts at its `autofocus`. */
export function forgetFocus(entry: string): void {
  kept.delete(entry);
}

type Tree = Required<Pick<HostAdapter, "parentNode" | "childNodes">>;

function pathTo(tree: Tree, node: HostNode, root: HostNode): number[] | undefined {
  const path: number[] = [];
  for (let n: HostNode | null = node; n !== root; ) {
    const parent: HostNode | null = n && tree.parentNode(n);
    if (!parent) return undefined;
    path.unshift(tree.childNodes(parent).indexOf(n!));
    n = parent;
  }
  return path;
}

/** The node at the end of the way, and the last node of the way that exists. */
function follow(tree: Tree, root: HostNode, path: readonly number[]): { node: HostNode | undefined; near: HostNode } {
  let near = root;
  for (const i of path) {
    const next = tree.childNodes(near)[i];
    if (!next) return { node: undefined, near };
    near = next;
  }
  return { node: near, near };
}

// Keys from the remote (or the keyboard) while the focus is being given back: the user moved on.
const listenKeys = (stop: () => void) => {
  if (typeof addEventListener !== "function") return () => {};
  addEventListener("keydown", stop, true);
  return () => removeEventListener("keydown", stop, true);
};

/** How long a screen whose content comes later (a grid after its loading state) may take to show the kept node. */
export const FOCUS_MEMORY_WAIT = 2000;

/**
 * Keeps the focus of the screens under `root` for each entry (`entry()` names the current one: a
 * route's depth and path), and gives it back when an entry that kept one is shown again. It gives it
 * at once (`focus(node, { instant: true })`): the screen's first frame shows the node focused and the
 * lists around it in place, with no scroll or focus animation; later moves animate. A screen
 * whose content comes later gets it once that content is there, for up to {@link FOCUS_MEMORY_WAIT}
 * ms; a key pressed meanwhile cancels it. A grid that makes only the rows near the view keeps a
 * stand-in (a focusable with nothing under it) where a far row is: the way leads to it first, it
 * takes the focus and the grid makes the row, and the focus then goes on to the card. Call it during
 * setup, under the adapter. Does nothing under an adapter without `activeNode`, `parentNode` and
 * `childNodes`.
 */
export function useFocusMemory(root: () => HostNode | undefined, entry: () => string): void {
  const host = useHost();
  const { activeNode, parentNode, childNodes } = host;
  if (!activeNode || !parentNode || !childNodes) return;
  const tree: Tree = { parentNode, childNodes };
  const focusable = (node: HostNode) => host.hasFocusable?.(node) ?? true;
  let pending: (() => void) | undefined;

  createEffect(
    () => activeNode(),
    (node) => {
      const r = root();
      const path = node && r && pathTo(tree, node, r);
      if (path) kept.set(entry(), path);
    },
  );
  createEffect(entry, (key) => {
    pending?.();
    const path = kept.get(key);
    if (!path) return;
    const until = Date.now() + FOCUS_MEMORY_WAIT;
    let timer: ReturnType<typeof setTimeout>;
    let entered = false;
    const stop = () => {
      clearTimeout(timer);
      unlisten();
      pending = undefined;
    };
    const unlisten = listenKeys(stop);
    const attempt = () => {
      const r = root();
      const { node, near } = r ? follow(tree, r, path) : { node: undefined, near: undefined };
      if (node && focusable(node)) {
        stop();
        if (activeNode() !== node) host.focus(node, { instant: true });
        return;
      }
      // The way stops at a focusable with nothing under it: a grid's stand-in for a row it has not made.
      if (near && near !== r && !entered && childNodes(near).length === 0 && focusable(near)) {
        entered = true;
        host.focus(near, { instant: true });
      }
      if (Date.now() < until) timer = setTimeout(attempt, 50);
      else stop();
    };
    pending = stop;
    // First in a microtask: after the screen has mounted and laid out (and taken its autofocus), before
    // the renderer draws its first frame, so the screen shows already in place.
    queueMicrotask(() => pending === stop && attempt());
  });
}

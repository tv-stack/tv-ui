// The control of the comparison: Solid on @tv-ui/react's host (its framework-free part), in place of
// @tv-ui/adapter-tvstack. The Solid adapter does more than that host (pointer, transitions, hover,
// extensions), so React against it compares two hosts as well as two frameworks; this one leaves only
// the framework. Just what the screen uses, and no kit component runs on it.
import { createRenderEffect, omit, untrack, type Element } from "solid-js";
import { createRenderer } from "@solidjs/universal";
import { createHost, type Host, type Kind, type Stage, type TvNode, type HostOptions } from "@tv-ui/react/host";

let host: Host;
let queued = false;
const changed = () => {
  if (queued) return;
  queued = true;
  void Promise.resolve().then(() => {
    queued = false;
    host.commit();
  });
};
const parentOf = (node: TvNode): TvNode | undefined => {
  const p = node.parent as TvNode | null;
  return !p ? undefined : p.kind ? p : (p.parent as TvNode);
};
const never = (): never => {
  throw new Error("solid-host: strings go in a Text.");
};

const solid = createRenderer<TvNode>({
  createElement: never,
  createTextNode: (value) => (value === "" ? host.createNode("box", { hidden: true }) : never()),
  replaceText: never,
  isTextNode: () => false,
  setProperty: never,
  insertNode(parent, node, anchor) {
    host.insert(parent, node, anchor);
    changed();
  },
  removeNode(parent, node) {
    host.remove(parent, node);
    changed();
  },
  getParentNode: parentOf,
  getFirstChild: (node) => node.kids[0],
  getNextSibling(node) {
    const kids = parentOf(node)?.kids;
    return kids?.[kids.indexOf(node) + 1];
  },
});

const component = (kind: Kind) => (props: Record<string, unknown>) =>
  untrack(() => {
    const own = kind === "text" ? props : omit(props, "children");
    let node: TvNode | undefined;
    createRenderEffect(
      () => {
        const next = { ...own };
        // Made by the first read of its props, so nothing is read or drawn twice.
        node ??= host.createNode(kind, next);
        return next;
      },
      (next) => {
        if (node!.props !== next) host.update(node!, next);
      },
    );
    if (kind !== "text") solid.insert(node!, () => props.children as TvNode);
    return node as unknown as Element;
  });

export const Box = component("box");
export const Text = component("text");
export const Focusable = component("focusable");
export const List = component("list");

/** Mounts `code` on `stage`, with the document's keys. */
export function mount(code: () => Element, stage: Stage, options: HostOptions) {
  host = createHost(stage, options);
  const dispose = solid.render(code as unknown as () => TvNode, host.app);
  host.commit();
  const onKey = (e: KeyboardEvent) => {
    if (host.key(e)) e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  return {
    host,
    unmount() {
      document.removeEventListener("keydown", onKey);
      dispose();
      host.destroy();
    },
  };
}

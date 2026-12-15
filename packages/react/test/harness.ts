// The React root on adapter-tvstack's headless stage: the renderer's own nodes and layout, no WebGL.
import { act, type ReactNode } from "react";
import { createRoot, type RootOptions, type TvNode } from "../src";
import { headlessStage } from "../../adapter-tvstack/test/harness";

// React warns about updates outside `act` only when told that a test runs.
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

export async function mount(ui: ReactNode, options: RootOptions = {}) {
  const stage = headlessStage();
  const root = createRoot(stage, { animate: false, ...options });
  const render = (next: ReactNode) => act(async () => root.render(next));
  await render(ui);
  const key = (name: string) => act(async () => void root.key({ key: name }));
  return {
    stage,
    root,
    render,
    key,
    async press(...names: string[]) {
      for (const name of names) await key(name);
    },
    focus: (node: TvNode) => act(async () => void root.focus(node)),
    label: () => root.focused()?.props.label,
    /** The app's first node. */
    first: () => root.host.app.kids[0]!,
    unmount: () => act(async () => root.unmount()),
  };
}

/** Where a node shows on the stage, its lists' scrolls counted. */
export function bounds(node: TvNode) {
  let x = 0;
  let y = 0;
  for (let n: { parent: unknown; _x: number; _y: number; _lx: number; _ly: number } | null = node; n; n = n.parent as typeof n) {
    x += n._x + n._lx;
    y += n._y + n._ly;
  }
  return { x, y, width: node._w, height: node._h };
}

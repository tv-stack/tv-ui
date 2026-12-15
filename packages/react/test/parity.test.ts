// The Solid adapter as the reference: the comparison app's screen (apps/react), made by each, gets the
// same keys, and must have the same focus and the same nodes in the same places after every one.
import { act, createElement } from "react";
import { createComponent } from "solid-js";
import { afterEach, expect, test } from "vitest";
import type { Node } from "@tv-stack/renderer";
import { mount as mountSolid, type Harness } from "../../adapter-tvstack/test/harness";
import { metaOf } from "../../adapter-tvstack/src";
import { internalOf } from "../../adapter-tvstack/src/kit";
import { Screen as ReactScreen } from "../../../apps/react/src/react/Screen";
import { Screen as SolidScreen } from "../../../apps/react/src/solid/Screen";
import { mount as mountReact } from "./harness";

let solid: Harness | undefined;
afterEach(() => solid?.dispose());

/** What the renderer would draw: every node's box on the stage, fill, border, image and text. */
function picture(node: Node, x = 0, y = 0): string[] {
  const at = [x + node._x + node._lx, y + node._y + node._ly] as const;
  const own =
    node._hidden || !(node._color || node._borderWidth || node.src || node.text)
      ? []
      : [`${at.join(",")} ${node._w}x${node._h} r${node._radius} ${node._color.toString(16)} b${node._borderWidth}:${node._borderColor.toString(16)} ${node.src ?? ""} ${node.text ?? ""}`];
  return node._hidden ? [] : [...own, ...node.children.flatMap((c) => picture(c, ...at))];
}

test("the same keys give the same focus and the same picture as @tv-ui/adapter-tvstack", async () => {
  const react = await mountReact(createElement(ReactScreen));
  await react.focus(react.root.host.app);
  const s = (solid = await mountSolid(() => createComponent(SolidScreen, {}), { extensions: [] }));
  s.adapter.focus(s.adapter.app);
  const solidLabel = () => metaOf(internalOf(s.adapter).focused()!)?.props.label;
  const same = async (step: string) => {
    await s.settle();
    await act(async () => {});
    expect([step, react.label()]).toEqual([step, solidLabel()]);
    const [a, b] = [picture(react.root.host.app), picture(s.adapter.app)];
    expect(a.length).toBeGreaterThan(100);
    expect([step, ...a]).toEqual([step, ...b]);
  };
  await same("start");
  // A fixed walk that turns, reaches each end and comes back to rows it left scrolled.
  const script = "RRRDRRRRRDLLURRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRLLDDDDDDDDDDDDDDDDDDDDDRRRRUUUUUUUUUUUUUUUUUUUUUUUUL";
  const names = { R: "ArrowRight", L: "ArrowLeft", D: "ArrowDown", U: "ArrowUp" } as const;
  for (const [i, k] of [...script].entries()) {
    const key = names[k as keyof typeof names];
    await react.key(key);
    s.adapter.handleKey({ key });
    await same(`key ${i + 1}, ${key}`);
  }
}, 30000);

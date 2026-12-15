/** @jsxImportSource react */
// What React does to the tree: mounts, updates, moves by key, removals, Suspense and unmount, and where
// the focus is after each.
import { Component, Suspense, act, use, useEffect, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { runLayout, type Node } from "@tv-stack/renderer";
import { Box, Focusable, List, Text, createRoot, type TvNode } from "../src";
import { bounds, mount } from "./harness";

const Item = ({ id, onFocusChange }: { id: string; onFocusChange?: (on: boolean) => void }) => <Focusable label={id} width={100} height={100} onFocusChange={onFocusChange} />;
const rail = (ids: string, rest: object = {}) => (
  <List width={300} height={100} {...rest}>
    {[...ids].map((id) => (
      <Item key={id} id={id} />
    ))}
  </List>
);
const ids = (list: TvNode) => list.kids.map((n) => n.props.label).join("");
const count = (node: Node): number => node.children.reduce((n, c) => n + count(c), 1);

test("mounts nested nodes in order, and hands each ref its node", async () => {
  let box: TvNode | null = null;
  const app = await mount(
    <Box>
      <Box ref={(n) => void (box = n)} width={5} />
      <>
        <Text>one</Text>
        {[<Text key="2">two</Text>, null, false]}
      </>
    </Box>,
  );
  expect(app.first().kids.map((n) => n.kind)).toEqual(["box", "text", "text"]);
  expect(app.first().kids[0]).toBe(box);
  expect(app.first().kids[2]!.text).toBe("two");
  await app.unmount();
  expect(box).toBe(null);
});

test("updates the node in place: changed props, and props that went", async () => {
  const app = await mount(<Box width={10} height={20} x={5} color="#ff0000ff" direction="row" gap={4} hidden />);
  const node = app.first();
  await app.render(<Box width={30} height={20} color="#00ff00ff" />);
  expect(app.first()).toBe(node);
  expect([node._w, node._x, node._color, node.layout, node._gap, node._hidden]).toEqual([30, 0, 0x00ff00ff, null, 0, false]);
});

test("an update that changes nothing writes nothing to the node", async () => {
  const ui = () => <Box width={10} height={10} padding={[1, 2]} border={{ width: 1, color: "#ffffffff" }} style={{ color: "#ff0000ff" }} />;
  const app = await mount(ui());
  const mark = vi.spyOn(app.first(), "mark");
  await app.render(ui());
  expect(mark).not.toHaveBeenCalled();
});

test("a keyed reorder moves the nodes: the same ones, the focus and the list's place with them", async () => {
  const app = await mount(rail("abcdef"));
  await app.focus(app.first());
  await app.press("ArrowRight", "ArrowRight");
  const focused = app.root.focused()!;
  const before = new Map(app.first().kids.map((n) => [n.props.label, n]));
  await app.render(rail("fcaebd"));
  expect(ids(app.first())).toBe("fcaebd");
  for (const n of app.first().kids) expect(n).toBe(before.get(n.props.label));
  expect(app.root.focused()).toBe(focused);
  await app.key("ArrowRight");
  expect(app.label()).toBe("a");
  // Moved past the end of what shows, the focused item stays in view.
  await app.render(rail("fcebda"));
  const b = bounds(app.root.focused()!);
  expect(app.label()).toBe("a");
  expect(b.x >= 0 && b.x + b.width <= 300).toBe(true);
});

test("inserts at the start, in the middle and at the end keep the focus where it was", async () => {
  const app = await mount(rail("bd"));
  await app.focus(app.first());
  await app.key("ArrowRight");
  await app.render(rail("abcde"));
  expect(ids(app.first())).toBe("abcde");
  expect(app.label()).toBe("d");
  await app.key("ArrowRight");
  expect(app.label()).toBe("e");
});

test("removing an item that has no focus leaves the focus; removing the focused one gives it to what took its place", async () => {
  const left = vi.fn();
  const ui = (list: string) => (
    <List width={300} height={100}>
      {[...list].map((id) => (
        <Item key={id} id={id} onFocusChange={id === "c" ? left : undefined} />
      ))}
    </List>
  );
  const app = await mount(ui("abcd"));
  await app.focus(app.first());
  await app.press("ArrowRight", "ArrowRight");
  await app.render(ui("bcd"));
  expect(app.label()).toBe("c");
  await app.render(ui("bd"));
  expect(app.label()).toBe("d");
  expect(left.mock.calls).toEqual([[true], [false]]);
  await app.render(ui("b"));
  expect(app.label()).toBe("b");
  // Nothing left to focus: none, and the keys are nobody's.
  await app.render(ui(""));
  expect(app.root.focused()).toBe(null);
  expect(app.root.key({ key: "ArrowLeft" })).toBe(false);
});

test("a row that goes with the focus in it hands the focus to the row that took its place", async () => {
  const ui = (rows: string) => (
    <List orientation="vertical" width={300} height={500}>
      {[...rows].map((row) => (
        <Box key={row}>{rail(`${row}12`.replace(/\d/g, (d) => String.fromCharCode(row.charCodeAt(0) + Number(d))))}</Box>
      ))}
    </List>
  );
  const app = await mount(ui("adg"));
  await app.focus(app.first());
  await app.press("ArrowDown", "ArrowRight");
  expect(app.label()).toBe("e");
  await app.render(ui("ag"));
  expect(app.label()).toBe("g");
});

test("autofocus takes the focus once the node is on the stage", async () => {
  const app = await mount(
    <List width={300} height={100}>
      <Item id="a" />
      <Focusable label="b" autofocus width={100} height={100} />
    </List>,
  );
  expect(app.label()).toBe("b");
});

test("a suspended subtree leaves the screen and the arrows, and comes back with its nodes", async () => {
  let done!: () => void;
  const wait = new Promise<void>((r) => (done = r));
  const Slow = ({ on }: { on: boolean }) => {
    if (on) use(wait);
    return <Item id="slow" />;
  };
  const ui = (on: boolean) => (
    <List width={300} height={100}>
      <Item id="a" />
      <Suspense fallback={<Item id="wait" />}>
        <Slow on={on} />
      </Suspense>
    </List>
  );
  const app = await mount(ui(false));
  await app.focus(app.first());
  await app.key("ArrowRight");
  const slow = app.root.focused()!;
  expect(app.label()).toBe("slow");
  await app.render(ui(true));
  expect(slow._hidden).toBe(true);
  expect(app.label()).not.toBe("slow");
  await act(async () => done());
  expect(slow._hidden).toBe(false);
  expect(ids(app.first())).toBe("aslow");
});

test("unmount removes every node and the key listener, and runs the effects' cleanups", async () => {
  const cleanup = vi.fn();
  const pressed = vi.fn();
  const keys = new EventTarget();
  const Effect = () => {
    useEffect(() => cleanup, []);
    return <Focusable label="a" autofocus onPress={pressed} />;
  };
  const app = await mount(<Effect />, { keys });
  const enter = () => {
    const e = Object.assign(new Event("keydown", { cancelable: true }), { key: "Enter" });
    keys.dispatchEvent(e);
    return e.defaultPrevented;
  };
  expect(enter()).toBe(true);
  expect(pressed).toHaveBeenCalledOnce();
  await app.unmount();
  expect(count(app.stage.root)).toBe(1);
  expect(cleanup).toHaveBeenCalledOnce();
  expect(enter()).toBe(false);
  expect(pressed).toHaveBeenCalledOnce();
  // The stage takes another app.
  const again = createRoot(app.stage, { keys });
  await act(async () => again.render(<Text>again</Text>));
  expect(again.host.app.kids[0]!.text).toBe("again");
  await act(async () => again.unmount());
});

test("two roots keep their own nodes and focus", async () => {
  const a = await mount(rail("ab"));
  const b = await mount(rail("cd"));
  await a.focus(a.first());
  await b.focus(b.first());
  await a.key("ArrowRight");
  expect([a.label(), b.label()]).toEqual(["b", "c"]);
});

test("a string outside a Text fails with a message that says so", async () => {
  class Catch extends Component<{ children: ReactNode }> {
    state = { message: "" };
    static getDerivedStateFromError = (e: Error) => ({ message: e.message });
    render = () => (this.state.message ? <Text>{this.state.message}</Text> : this.props.children);
  }
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const app = await mount(
    <Catch>
      <Box>loose</Box>
    </Catch>,
  );
  expect(app.first().text).toMatch(/inside a <Text>/);
  error.mockRestore();
});

test("a list without a size takes its children's", async () => {
  const app = await mount(
    <List gap={10}>
      <Item id="a" />
      <Item id="b" />
    </List>,
  );
  runLayout(app.stage.root);
  expect([app.first()._w, app.first()._h]).toEqual([210, 100]);
});

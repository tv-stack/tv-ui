/** @jsxImportSource react */
// The shared conformance suite (test/conformance.tsx) writes its screens in Solid, so it cannot mount
// them here. These are its specs for what this package has (Box, Text, Focusable, List, keys, focus),
// under the same names and with the same expectations, so a change to one is looked for in the other.
// parity.test.ts checks the rest of the behavior against the Solid adapter itself.
import { act, useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { numberToColor } from "@tv-ui/core";
import { runLayout } from "@tv-stack/renderer";
import { Box, Focusable, List, Text, type FocusableProps } from "../src";
import { bounds, mount } from "./harness";

const color = (n: number) => numberToColor(n);
const Button = (props: FocusableProps) => <Focusable width={100} height={100} {...props} />;

describe("conformance: react", () => {
  test("Enter presses the focused Button; its label is announced", async () => {
    const onPress = vi.fn();
    const app = await mount(<Button label="Play" onPress={onPress} />);
    await app.focus(app.first());
    expect(app.label()).toBe("Play");
    await app.key("Enter");
    expect(onPress).toHaveBeenCalledOnce();
  });

  test("a disabled Button ignores Enter and has $disabled, reactively", async () => {
    const onPress = vi.fn();
    const ui = (disabled: boolean) => <Button label="Play" disabled={disabled} onPress={onPress} style={{ $disabled: { alpha: 0.4 } }} />;
    const app = await mount(ui(false));
    await app.focus(app.first());
    await app.render(ui(true));
    expect(app.first()._alpha).toBe(0.4);
    await app.key("Enter");
    expect(onPress).not.toHaveBeenCalled();
    await app.render(ui(false));
    expect(app.first()._alpha).toBe(1);
  });

  test("Box draws its props and style", async () => {
    const app = await mount(<Box width={200} height={100} color="#3b82f6ff" radius={12} alpha={0.5} border={{ width: 2, color: "#ffffffff" }} style={{ scale: 1.5, color: "#000000ff" }} />);
    const node = app.first();
    expect([node._w, node._h, color(node._color), node._radius, node._alpha, node._scale]).toEqual([200, 100, "#3b82f6ff", 12, 0.5, 1.5]);
    expect([node._borderWidth, color(node._borderColor)]).toEqual([2, "#ffffffff"]);
  });

  test("a row lays out its children with gap; Text carries its text", async () => {
    const app = await mount(
      <Box direction="row" gap={16} width={400} height={50}>
        <Text fontSize={30}>
          Hello {"you"} {2}
        </Text>
        <Box width={10} height={10} />
        <Box width={10} height={10} />
      </Box>,
    );
    runLayout(app.stage.root);
    const [text, a, b] = app.first().kids;
    expect(text!.text).toBe("Hello you 2");
    expect(bounds(a!).x).toBe(text!._w + 16);
    expect(bounds(b!).x).toBe(bounds(a!).x + 26);
  });

  test("a border with an offset is an outer ring: drawn outside the box, it moves and resizes nothing", async () => {
    const app = await mount(
      <Box direction="row" gap={10} width={400} height={100}>
        <Box width={100} height={80} radius={12} border={{ width: 4, color: "#3b82f6ff", offset: 3 }} />
        <Box width={100} height={80} />
      </Box>,
    );
    runLayout(app.stage.root);
    const [outer, plain] = app.first().kids;
    expect(outer!._borderWidth).toBe(0);
    expect({ x: outer!.ring!._x, w: outer!.ring!._w, h: outer!.ring!._h, r: outer!.ring!._radius }).toEqual({ x: -7, w: 114, h: 94, r: 19 });
    expect(bounds(plain!).x).toBe(110);
    // It is the node's own, not one of its children.
    expect(outer!.kids).toHaveLength(0);
  });

  test("a $focus style applies while focused", async () => {
    const ring = { width: 4, color: "#3b82f6ff", offset: 3 } as const;
    const style = { color: "#262626ff", border: { ...ring, width: 0 }, $focus: { color: "#3b82f6ff", border: ring } } as const;
    const app = await mount(
      <List width={400} height={100}>
        <Button label="A" style={style} />
        <Button label="B" style={style} />
      </List>,
    );
    const look = () => app.first().kids.map((n) => [color(n._color), !!n.ring && !n.ring._hidden]);
    await app.focus(app.first());
    expect(look()).toEqual([
      ["#3b82f6ff", true],
      ["#262626ff", false],
    ]);
    await app.key("ArrowRight");
    expect(look()).toEqual([
      ["#262626ff", false],
      ["#3b82f6ff", true],
    ]);
    expect(app.first().kids[1]!._scale).toBe(1);
  });

  test("an image box paints nothing until its image is in", async () => {
    const loaded = vi.fn();
    const failed = vi.fn();
    const ui = (src?: string) => <Box width={10} height={10} color="#ffffffff" src={src} onLoad={loaded} onError={failed} />;
    const app = await mount(ui("a.png"));
    const node = app.first();
    expect([node.src, node._color]).toEqual(["a.png", 0]);
    node.onLoad!(node, { width: 20, height: 30 });
    node.onError!(node, new Error("no"));
    expect(loaded).toHaveBeenCalledWith({ width: 20, height: 30 });
    expect(failed).toHaveBeenCalledOnce();
    await app.render(ui());
    expect([node.src, color(node._color)]).toEqual([null, "#ffffffff"]);
  });

  test("a horizontal List moves with Left/Right and skips disabled items", async () => {
    const app = await mount(
      <List width={300} height={100}>
        <Button label="One" />
        <Button label="Two" disabled />
        <Button label="Three" />
      </List>,
    );
    await app.focus(app.first());
    expect(app.label()).toBe("One");
    await app.key("ArrowRight");
    expect(app.label()).toBe("Three");
    await app.key("ArrowRight");
    expect(app.label()).toBe("Three");
    await app.key("ArrowLeft");
    expect(app.label()).toBe("One");
  });

  const grid = (
    <List orientation="vertical" width={300} height={500}>
      {[0, 1, 2, 3, 4].map((i) => (
        <List key={i} width={300} height={100}>
          <Button label={`Row ${i} A`} />
          <Button label={`Row ${i} B`} />
        </List>
      ))}
    </List>
  );

  test("a vertical List moves with Up/Down, and nested lists hand keys up", async () => {
    const app = await mount(grid);
    await app.focus(app.first());
    await app.press("ArrowRight", "ArrowDown");
    expect(app.label()).toBe("Row 1 A");
    await app.key("ArrowUp");
    expect(app.label()).toBe("Row 0 B");
  });

  test("focus given deep inside a List that already held it moves its selection there: the next arrow goes on from it", async () => {
    const app = await mount(grid);
    await app.focus(app.first());
    await app.focus(app.first().kids[3]!.kids[1]!);
    expect(app.label()).toBe("Row 3 B");
    await app.key("ArrowDown");
    expect(app.label()).toBe("Row 4 A");
    await app.press("ArrowUp", "ArrowUp");
    expect(app.label()).toBe("Row 2 A");
  });

  test("a change of a List's `selected` is where focus enters it next", async () => {
    const ui = (selected: number) => (
      <List orientation="vertical" width={300} height={200}>
        <List width={300} height={100} selected={selected}>
          <Button label="A" />
          <Button label="B" />
          <Button label="C" />
        </List>
        <Button label="Below" />
      </List>
    );
    const app = await mount(ui(0));
    await app.focus(app.first());
    await app.key("ArrowDown");
    expect(app.label()).toBe("Below");
    await app.render(ui(2));
    await app.key("ArrowUp");
    expect(app.label()).toBe("C");
  });

  test("onKeyDown sees a key before the adapter; true consumes it", async () => {
    const seen: string[] = [];
    let keep = true;
    const onKeyDown = (e: { key: string }) => {
      seen.push(e.key);
      return keep;
    };
    const app = await mount(
      <List width={300} height={100}>
        <Button label="A" onKeyDown={onKeyDown} />
        <Button label="B" />
      </List>,
    );
    await app.focus(app.first());
    await app.key("ArrowRight");
    expect(app.label()).toBe("A");
    // A remote's Back, by its code alone, as an old TV sends it.
    await act(async () => void app.root.key({ keyCode: 10009 }));
    expect(seen).toEqual(["ArrowRight", "Back"]);
    keep = false;
    await app.key("ArrowRight");
    expect(app.label()).toBe("B");
  });

  test("a key scrolls the focused item into view: a rail past the stage's end, and a page of rails at their own x", async () => {
    const app = await mount(
      <List orientation="vertical" width={1920} height={1080} gap={40}>
        {Array.from({ length: 6 }, (_, r) => (
          <List key={r} x={64} width={1856} height={300} gap={20}>
            {Array.from({ length: 12 }, (_, i) => (
              <Button key={i} label={`Card ${r}.${i}`} width={200} height={300} />
            ))}
          </List>
        ))}
      </List>,
    );
    const inView = () => {
      const b = bounds(app.root.focused()!);
      return b.x >= 0 && b.x + b.width <= 1920 && b.y >= 0 && b.y + b.height <= 1080;
    };
    await app.focus(app.first());
    expect(bounds(app.root.focused()!).x).toBe(64);
    for (let i = 0; i < 9; i++) await app.key("ArrowRight");
    expect(app.label()).toBe("Card 0.9");
    expect(inView()).toBe(true);
    for (let i = 0; i < 5; i++) await app.key("ArrowDown");
    expect(app.label()).toBe("Card 5.0");
    expect(inView()).toBe(true);
  });

  test("a held key's state changes are in before the next key", async () => {
    // Outside `act`, as on a page: each key is its own task, and its update runs in the key's microtasks.
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
    const drawn: number[] = [];
    function Rail() {
      const [selected, setSelected] = useState(0);
      drawn.push(selected);
      return (
        <List width={300} height={100} onSelectedChange={setSelected}>
          {[0, 1, 2, 3].map((i) => (
            <Button key={i} label={`${i}`} />
          ))}
        </List>
      );
    }
    const app = await mount(<Rail />);
    app.root.focus(app.first());
    for (const at of [1, 2, 3]) {
      app.root.key({ key: "ArrowRight", repeat: true });
      await Promise.resolve();
      await Promise.resolve();
      expect(drawn[drawn.length - 1]).toBe(at);
    }
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  });
});

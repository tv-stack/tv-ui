import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Button } from "../button";
import { TreeView, type TreeViewItem } from "./TreeView";

const sample: TreeViewItem[] = [
  {
    value: "scene",
    label: "Scene",
    items: [
      { value: "bg", label: "Background" },
      { value: "title", label: "Title" },
    ],
  },
  { value: "audio", label: "Audio" },
];

test("TreeView expands, collapses, selects single and multiple items, and supports trailing buttons", async () => {
  const onSelectedChange = vi.fn();
  const { root, host } = await mount(() => (
    <TreeView
      items={sample}
      selectionMode="multiple"
      onSelectedChange={onSelectedChange}
      trailing={(item) => (
        <>
          <Button label={`Hide ${item.label}`} />
          <Button label={`Lock ${item.label}`} />
        </>
      )}
    />
  ));
  const sceneRow = root.find((n) => !!n.label?.startsWith("Scene"))!;
  expect(sceneRow.label).toBe("Scene, level 1, collapsed");
  sceneRow.focus();

  // Right expands collapsed branch.
  expect(host.key("right")).toBe(true);
  expect(sceneRow.label).toBe("Scene, level 1, expanded");
  expect(root.find((n) => !!n.label?.startsWith("Background"))).toBeDefined();

  // Right again moves into the trailing action buttons (Hide -> Lock).
  expect(host.key("right")).toBe(true);
  expect(host.focused()?.label).toBe("Hide Scene");
  expect(host.key("right")).toBe(true);
  expect(host.focused()?.label).toBe("Lock Scene");

  // Multi-select with Ctrl+click and Shift+click.
  const bgRow = root.find((n) => !!n.label?.startsWith("Background"))!;
  const audioRow = root.find((n) => !!n.label?.startsWith("Audio"))!;
  sceneRow.click(100, 10);
  expect(onSelectedChange).toHaveBeenLastCalledWith(["scene"]);
  audioRow.click(100, 10, { ctrl: true });
  expect(onSelectedChange).toHaveBeenLastCalledWith(["scene", "audio"]);
  bgRow.click(100, 10, { shift: true });
  expect(onSelectedChange).toHaveBeenLastCalledWith(["bg", "title", "audio"]);

  // Left on expanded branch collapses it.
  sceneRow.focus();
  expect(host.key("left")).toBe(true);
  expect(root.find((n) => !!n.label?.startsWith("Background"))).toBeUndefined();
});

test("TreeView preserves focused row identity when new items are appended (owner rule 10)", async () => {
  const [items, setItems] = createSignal<TreeViewItem[]>([
    { value: "a", label: "Layer A" },
    { value: "b", label: "Layer B" },
  ]);
  const { root, host } = await mount(() => <TreeView items={items()} />);
  const rowA = root.find((n) => !!n.label?.startsWith("Layer A"))!;
  rowA.focus();
  expect(host.focused()).toBe(rowA);

  setItems([...items(), { value: "c", label: "Layer C" }]);
  flush();
  expect(host.focused()).toBe(rowA);
  expect(root.find((n) => !!n.label?.startsWith("Layer C"))).toBeDefined();
});

test("TreeView: chevron Ctrl-click does not leak to Enter, Shift-range skips disabled, and trailing buttons keep focus on expand/append", async () => {
  const [items, setItems] = createSignal<TreeViewItem[]>([
    {
      value: "scene",
      label: "Scene",
      items: [{ value: "bg", label: "Background" }],
    },
    { value: "locked", label: "Locked", disabled: true },
    { value: "audio", label: "Audio" },
  ]);
  const onSelectedChange = vi.fn();
  const { root, host } = await mount(() => (
    <TreeView
      items={items()}
      selectionMode="multiple"
      defaultSelected={["scene"]}
      onSelectedChange={onSelectedChange}
      trailing={(item) => <Button label={`Eye ${item.label}`} />}
    />
  ));
  const sceneRow = root.find((n) => !!n.label?.startsWith("Scene"))!;
  const audioRow = root.find((n) => !!n.label?.startsWith("Audio"))!;

  // Shift-clicking Audio from Scene must skip disabled Locked item.
  audioRow.click(100, 10, { shift: true });
  expect(onSelectedChange).toHaveBeenLastCalledWith(["scene", "audio"]);

  // Ctrl-clicking Scene's chevron expands it without leaving stale ctrl modifier for Enter.
  sceneRow.pointerDown(12, 10, { ctrl: true });
  sceneRow.pointerUp(12, 10);
  expect(root.find((n) => !!n.label?.startsWith("Background"))).toBeDefined();
  sceneRow.focus();
  host.key("enter");
  // Plain Enter replaces selection with ["scene"] (NOT toggling off as Ctrl+Enter would).
  expect(onSelectedChange).toHaveBeenLastCalledWith(["scene"]);

  // Focused trailing button keeps identity and focus when a new sibling item is appended.
  const eyeBtn = root.find((n) => n.label === "Eye Scene")!;
  eyeBtn.focus();
  expect(host.focused()).toBe(eyeBtn);
  setItems([...items(), { value: "fx", label: "FX" }]);
  flush();
  expect(host.focused()).toBe(eyeBtn);
});

import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Box, Text } from "../host";
import { Button } from "../button";
import { Accordion, Collapsible } from "./index";

test("Collapsible toggles with Enter and Space, unmounts hidden content, and announces state", async () => {
  const onOpenChange = vi.fn();
  const { root, host } = await mount(() => (
    <Collapsible label="Transform" onOpenChange={onOpenChange} trigger={(s) => <Text>{s.open ? "Open" : "Closed"}</Text>}>
      <Button label="Reset" />
    </Collapsible>
  ));
  const trigger = root.find((n) => n.kind === "focusable")!;
  expect(trigger.label).toBe("Transform, collapsed");
  expect(root.find((n) => n.label === "Reset")).toBeUndefined();

  trigger.focus();
  host.key("enter");
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
  expect(trigger.label).toBe("Transform, expanded");
  expect(root.find((n) => n.label === "Reset")).toBeDefined();

  expect(host.keyDown(" ")).toBe(true);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(root.find((n) => n.label === "Reset")).toBeUndefined();
});

test("Accordion supports single-open, multiple-open, Home/End, and disabled items", async () => {
  const onValueChange = vi.fn();
  const { root, host } = await mount(() => (
    <Accordion
      items={[
        { value: "transform", label: "Transform", content: <Box><Text>T</Text></Box> },
        { value: "effects", label: "Effects", disabled: true, content: <Box><Text>E</Text></Box> },
        { value: "audio", label: "Audio", content: <Box><Text>A</Text></Box> },
      ]}
      onValueChange={onValueChange}
      renderTrigger={(item) => <Text>{item.label}</Text>}
    />
  ));
  const triggers = [...root.walk()].filter((n) => n.kind === "focusable");
  expect(triggers).toHaveLength(3);
  triggers[0]!.focus();
  host.key("enter");
  expect(onValueChange).toHaveBeenLastCalledWith(["transform"]);

  // End jumps to the last enabled header ("Audio"), skipping disabled "Effects".
  expect(host.keyDown("End")).toBe(true);
  expect(host.focused()).toBe(triggers[2]);
  host.key("enter");
  // Single-open closes "transform" and opens "audio".
  expect(onValueChange).toHaveBeenLastCalledWith(["audio"]);

  expect(host.keyDown("Home")).toBe(true);
  expect(host.focused()).toBe(triggers[0]);

  const multi = await mount(() => (
    <Accordion
      multiple
      defaultValue={["a"]}
      items={[
        { value: "a", label: "A", content: <Text>Body A</Text> },
        { value: "b", label: "B", content: <Text>Body B</Text> },
      ]}
      renderTrigger={(item) => <Text>{item.label}</Text>}
    />
  ));
  const multiTriggers = [...multi.root.walk()].filter((n) => n.kind === "focusable");
  multiTriggers[1]!.focus();
  multi.host.key("enter");
  expect(multi.root.find((n) => n.text === "Body A")).toBeDefined();
  expect(multi.root.find((n) => n.text === "Body B")).toBeDefined();
});

test("ArrowDown enters open Collapsible and Accordion body controls, then moves to the next section", async () => {
  const { root, host } = await mount(() => (
    <Accordion
      defaultValue={["transform"]}
      items={[
        {
          value: "transform",
          label: "Transform",
          content: (
            <>
              <Button label="Reset X" />
              <Button label="Reset Y" />
            </>
          ),
        },
        { value: "audio", label: "Audio", content: <Button label="Mute" /> },
      ]}
      renderTrigger={(item) => <Text>{item.label}</Text>}
    />
  ));
  const header1 = root.find((n) => n.kind === "focusable" && !!n.label?.startsWith("Transform"))!;
  header1.focus();
  expect(host.key("down")).toBe(true);
  expect(host.focused()?.label).toBe("Reset X");
  expect(host.key("down")).toBe(true);
  expect(host.focused()?.label).toBe("Reset Y");
  expect(host.key("down")).toBe(true);
  expect(host.focused()?.label).toBe("Audio, collapsed");
});

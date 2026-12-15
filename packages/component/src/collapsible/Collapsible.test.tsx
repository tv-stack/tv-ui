import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { Text } from "@tv-ui/base";
import { darkTheme } from "../theme";
import { Accordion, Collapsible } from "./index";

test("styled Collapsible uses focus fill with no scaling and theme tokens", async () => {
  const { root } = await mount(() => (
    <Collapsible title="Layout" width={300}>
      <Text>Controls</Text>
    </Collapsible>
  ));
  const trigger = root.find((n) => n.kind === "focusable")!;
  expect(trigger.get("color")).toBe(darkTheme.colors.surface);
  trigger.focus();
  expect(trigger.get("color")).toBe(darkTheme.colors.focus);
  expect(trigger.get("scale")).toBe(1);
});

test("styled Accordion renders themed headers with no focus scaling", async () => {
  const { root } = await mount(() => (
    <Accordion
      width={300}
      items={[
        { value: "one", label: "One", content: <Text>Body 1</Text> },
        { value: "two", label: "Two", content: <Text>Body 2</Text> },
      ]}
    />
  ));
  const triggers = [...root.walk()].filter((n) => n.kind === "focusable");
  expect(triggers).toHaveLength(2);
  triggers[0]!.focus();
  expect(triggers[0]!.get("color")).toBe(darkTheme.colors.focus);
  expect(triggers[0]!.get("scale")).toBe(1);
});

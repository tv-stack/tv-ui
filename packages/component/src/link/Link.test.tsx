import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { focusRing, noRing } from "@tv-ui/core";
import { darkTheme } from "../theme";
import { Link } from "./Link";

test("a link: its text over a line in the foreground color, announced as a link, its text what is copied", async () => {
  const { root } = await mount(() => <Link href="/help">Help center</Link>);
  expect(root.kind).toBe("focusable");
  expect(root.label).toBe("Help center, link");
  expect(root.props.href).toBe("/help");
  expect(root.get("border")).toEqual(noRing(darkTheme));
  const text = root.find((n) => n.kind === "text")!;
  expect(text.text).toBe("Help center");
  expect(text.props.color).toBe(darkTheme.colors.foreground);
  expect(text.props.fontSize).toBe(darkTheme.typography.md.fontSize);
  const line = root.find((n) => n.kind === "box" && n.props.height === 2)!;
  expect(line.props.color).toBe(darkTheme.colors.foreground);
});

test("focus is the outer ring, never a scale; underline off draws no line", async () => {
  const onPress = vi.fn(() => true);
  const { root, host } = await mount(() => (
    <Link href="/help" size="sm" underline={false} onPress={onPress}>
      Help
    </Link>
  ));
  root.focus();
  expect(root.get("scale")).toBe(1);
  expect(root.get("border")).toEqual(focusRing(darkTheme));
  expect(root.find((n) => n.kind === "box" && n.props.height === 2)).toBeUndefined();
  expect(root.find((n) => n.kind === "text")!.props.fontSize).toBe(darkTheme.typography.sm.fontSize);
  host.key("enter");
  expect(onPress).toHaveBeenCalledTimes(1);
});

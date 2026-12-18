import { expect, test } from "vitest";
import { flush } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Tabs, type TabItem } from "../Tabs";
import { tabsIndicator } from ".";

const items: TabItem[] = [
  { value: "home", label: "Home" },
  { value: "movies", label: "Movies" },
  { value: "shows", label: "Shows" },
];

// The headless adapter has no layout pass: each tab's layout is reported here as an adapter's would be.
const lay = (tabs: { layout(l: { x: number; y: number; width: number; height: number }): void }[]) =>
  tabs.forEach((tab, i) => tab.layout({ x: 10 + i * 200, y: 5, width: 100 + i * 20, height: 60 }));

test("the indicator sits on the selected tab at once, then slides with its width to the next one", async () => {
  const { root, host } = await mount(() => (
    <Tabs items={items} autofocus x={40} y={30} color="#222222ff" radius={12} indicator={tabsIndicator({ color: "#ffffffff", radius: 8 })} />
  ));
  // The frame takes the bar's place and fill; the list sits at its start, clear, after the indicator's box.
  expect([root.props.x, root.props.y, root.props.color, root.props.radius]).toEqual([40, 30, "#222222ff", 12]);
  const [holder, list] = root.children;
  expect([holder!.props.width, holder!.props.height]).toEqual([0, 0]);
  expect([list!.props.x, list!.props.y, list!.props.color]).toEqual([0, 0, "#00000000"]);
  const indicator = holder!.children[0]!;
  lay(list!.children);
  flush();
  expect([indicator.props.x, indicator.props.y, indicator.props.width, indicator.props.height, indicator.props.alpha]).toEqual([10, 5, 100, 60, 1]);
  expect([indicator.props.color, indicator.props.radius]).toEqual(["#ffffffff", 8]);
  // The first place shows at once; the motion is set a moment later, before any move.
  expect(indicator.props.transition.x).toEqual({ duration: 0 });
  await new Promise((r) => setTimeout(r));
  flush();
  host.key("right");
  host.key("right");
  host.key("enter");
  flush();
  expect([indicator.props.x, indicator.props.width]).toEqual([410, 140]);
  expect(indicator.props.transition.x).toEqual({ duration: 200, easing: "ease-out" });
  expect(indicator.props.transition.width).toEqual({ duration: 200, easing: "ease-out" });
});

test("a place option draws the indicator where it says (an underline under the label)", async () => {
  const { root } = await mount(() => (
    <Tabs items={items} defaultValue="movies" indicator={tabsIndicator({ place: (t) => ({ x: t.x + 8, y: t.y + t.height - 4, width: t.width - 16, height: 4 }) })} />
  ));
  const [holder, list] = root.children;
  lay(list!.children);
  flush();
  const indicator = holder!.children[0]!;
  expect([indicator.props.x, indicator.props.y, indicator.props.width, indicator.props.height]).toEqual([218, 61, 104, 4]);
});

test("without an indicator the bar is the list itself and its tabs report no layout", async () => {
  const { root } = await mount(() => <Tabs items={items} x={40} />);
  expect(root.props.x).toBe(40);
  expect(root.children).toHaveLength(3);
  expect(root.children[0]!.props.onLayout).toBeUndefined();
});

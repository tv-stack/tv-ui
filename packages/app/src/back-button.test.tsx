import { expect, test, vi } from "vitest";
import { createSignal, flush } from "solid-js";
import { mount, type TestNode } from "@tv-ui/adapter-test";
import { Box, Focusable, List } from "@tv-ui/base";
import { ThemeProvider, darkTheme, lightTheme } from "@tv-ui/component";
import { liveTheme } from "@tv-ui/component/theme/live";
import { BACK_BUTTON_FILL, BACK_BUTTON_HOVER, BACK_BUTTON_MIN, BackButton, backButtonRoom, backButtonSide, backOrHome, type BackNavigation } from "./back-button";

const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await Promise.resolve();
    flush();
  }
};

const navAt = (depth: number) => {
  const nav = { root: "/app/", depth: () => depth, back: vi.fn(() => true), replace: vi.fn() } satisfies BackNavigation;
  return nav;
};

test("backOrHome goes back a screen while the app added history, else to the first screen in place, never out of the app", () => {
  const inApp = navAt(2);
  backOrHome(inApp);
  expect(inApp.back).toHaveBeenCalledTimes(1);
  expect(inApp.replace).not.toHaveBeenCalled();
  // Opened directly (a deep link, a reload): Home, as the entry the app was opened at.
  const direct = navAt(0);
  backOrHome(direct);
  expect(direct.back).not.toHaveBeenCalled();
  expect(direct.replace).toHaveBeenCalledWith("/app/", 0);
  const other = navAt(0);
  backOrHome(other, "/browse");
  expect(other.replace).toHaveBeenCalledWith("/app/browse", 0);
});

const button = (root: TestNode) => root.find((n) => n.props.label === "Back");

test("a round button at the side inset, at least 44 CSS pixels, black at 45% with a darker hover, out of the remote's way", async () => {
  const nav = navAt(1);
  const { root, host } = await mount(() => (
    <Box width={1920} height={1080}>
      <List width={1920} height={200}>
        <Focusable label="Play" width={200} height={100} autofocus />
        <Focusable label="Trailer" width={200} height={100} />
      </List>
      <BackButton nav={nav} show ratio={0.4} />
    </Box>
  ));
  await settle();
  const b = button(root)!;
  expect(b).toBeDefined();
  // 44 CSS pixels at 0.4 CSS pixels per stage pixel.
  expect(b.props.width).toBe(Math.round(BACK_BUTTON_MIN / 0.4));
  expect(b.props.height).toBe(b.props.width);
  expect(b.props.radius).toBe(b.props.width / 2);
  expect(b.props.x).toBe(64);
  expect(b.props.y).toBe(64);
  expect(b.props.style.color).toBe(BACK_BUTTON_FILL);
  expect(b.props.style.$hover.color).toBe(BACK_BUTTON_HOVER);
  // The arrow is an icon, not a character.
  expect(b.find((n) => n.kind === "text")).toBeUndefined();
  // The arrows never reach it.
  expect(host.focused()?.label).toBe("Play");
  host.key("left");
  host.key("up");
  await settle();
  expect(host.focused()?.label).toBe("Play");
  host.key("right");
  host.key("right");
  await settle();
  expect(host.focused()?.label).toBe("Trailer");
  // A press goes back.
  b.props.onPress();
  expect(nav.back).toHaveBeenCalledTimes(1);
});

test("on a TV (show false) it draws nothing; onPress takes the press in place of the navigation", async () => {
  const [show, setShow] = createSignal(false);
  const onPress = vi.fn();
  const { root } = await mount(() => (
    <Box width={1920} height={1080}>
      <BackButton onPress={onPress} show={show()} label="Quay lại" />
    </Box>
  ));
  await settle();
  expect(root.find((n) => n.props.label === "Quay lại")).toBeUndefined();
  setShow(true);
  await settle();
  root.find((n) => n.props.label === "Quay lại")!.props.onPress();
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a live theme recolors it in place: the same node", async () => {
  const [dark, setDark] = createSignal(true);
  const { root } = await mount(() => (
    <ThemeProvider theme={liveTheme(() => (dark() ? darkTheme : lightTheme))}>
      <Box width={1920} height={1080}>
        <BackButton show onPress={() => {}} />
      </Box>
    </ThemeProvider>
  ));
  await settle();
  const before = button(root)!;
  expect(before.props.style.$focus.color).toBe(darkTheme.colors.focus ?? darkTheme.colors.ring);
  setDark(false);
  await settle();
  const after = button(root)!;
  expect(after).toBe(before);
  expect(after.props.style.$focus.color).toBe(lightTheme.colors.focus ?? lightTheme.colors.ring);
  // Over a picture in either theme: the same dark fill.
  expect(after.props.style.color).toBe(BACK_BUTTON_FILL);
});

test("backButtonRoom: where a page's first row starts clear of the button, only where it shows", () => {
  // A 1920 stage at 1 CSS pixel per stage pixel: the inset (64), the button, then spacing.md.
  const side = backButtonSide(darkTheme, 1);
  expect(side).toBeGreaterThanOrEqual(BACK_BUTTON_MIN);
  expect(backButtonRoom(darkTheme, 1920, { ratio: 1, show: true })).toBe(64 + side + darkTheme.spacing.md);
  // A phone's 0.4: 44 CSS pixels.
  expect(backButtonSide(darkTheme, 0.4)).toBe(110);
  // A TV: no button, the page keeps its default.
  expect(backButtonRoom(darkTheme, 1920, { show: false })).toBeUndefined();
});

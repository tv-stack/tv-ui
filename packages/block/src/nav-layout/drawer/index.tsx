// The bar at the top on a narrow stage, its items in a drawer from the left (NavLayout's `drawer`).
// Opt-in: a layout without `drawer={navDrawer()}` carries none of it.
import { For, Show, createMemo, createSignal, type Accessor, type Element } from "solid-js";
import { sideInset } from "@tv-ui/core";
import { Box, Focusable, Icon, List, Sheet, Text, useTheme, useViewport, type HostNode, type HostPointerEvent, type HostPointerUpEvent } from "@tv-ui/component";
import { menu } from "@tv-ui/core/icons";
import { navIcon, type NavItem } from "../../shared/nav";
import { lineOf, rowStyle, textOf, useRowFocus } from "../../shared/style";
import type { NavDrawerFeature, NavDrawerSlot } from "../NavLayout";

export type { NavDrawerFeature, NavDrawerSlot } from "../NavLayout";

/** What the drawer hands its `menuButton`: a button that opens it. */
export interface NavMenuButtonProps {
  /** What the button says to a screen reader (`menuLabel`). */
  label: string;
  onPress: () => void;
  ref: (node: HostNode) => void;
}

/** What the drawer hands its `backdrop`: the panel's size. */
export interface NavDrawerBackdropProps {
  width: number;
  height: number;
}

export interface NavDrawerOptions {
  /** The menu button's label, spoken and given to `menuButton`. Default `"Menu"`. */
  menuLabel?: string;
  /** The label of the drawer's empty space, which a tap closes. Default `"Close menu"`. */
  closeLabel?: string;
  /** The drawer's width. Default: 80% of the stage's width, at most 640. */
  width?: number;
  /** Drawn at the top of the drawer, above the items: a wordmark. Called each time the drawer opens. */
  header?: () => Element;
  /**
   * The menu button, for a button that looks like the app's others. Default: the kit's `menu` icon in
   * a square as tall as a tab, with the theme's focus fill.
   */
  menuButton?: (props: NavMenuButtonProps) => Element;
  /**
   * A frosted drawer: pass `Backdrop` (`@tv-ui/component/backdrop`), and the page is drawn blurred
   * behind it instead of a solid `surface`. Needs the adapter's `backdrop` extension; without it, or
   * where the GPU cannot, it is solid. A drawer without it carries none of it.
   */
  backdrop?: (props: NavDrawerBackdropProps) => Element;
}

/** A finger (or a mouse) moves this far before a press is a swipe, and this far left in all to close. */
const SLOP = 12;
const CLOSE = 64;

/**
 * The bar at the top on a narrow stage, for NavLayout's `drawer`: the `start` (a wordmark) on the left,
 * and at the right edge the `end` (a search, a settings button) and the menu button after them, the
 * last one at the edge. The menu button opens a drawer that slides in from the left (the styled `Sheet`,
 * `side="left"`) with the items, the current one filled, the focus on it. Choosing an item calls
 * `onActivate` and closes it; so do a tap on the scrim, a swipe to the left, Back and Escape. On a wide
 * stage and on a TV NavLayout keeps its tabs and never calls it.
 */
export function navDrawer(options: NavDrawerOptions = {}): NavDrawerFeature {
  return (slot) => <NavDrawer slot={slot} options={options} />;
}

/** The handlers of a press that closes the drawer when it swipes left, and taps when it does not move. */
function swipeOf(close: () => void, tap?: () => void) {
  let press: { x: number; y: number; moved: boolean } | null = null;
  return {
    onPointerDown: (e: HostPointerEvent) => {
      if ((e.button ?? 0) !== 0) return false;
      press = { x: e.x, y: e.y, moved: false };
      return true;
    },
    onPointerMove: (e: HostPointerEvent) => {
      if (!press) return false;
      const dx = e.x - press.x;
      const dy = e.y - press.y;
      if (!press.moved) {
        if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return true;
        // Mostly up or down: the list scrolling, not a swipe.
        if (Math.abs(dy) > Math.abs(dx)) {
          press = null;
          return false;
        }
        press.moved = true;
      }
      return true;
    },
    onPointerUp: (e: HostPointerUpEvent) => {
      const p = press;
      press = null;
      if (!p || e.canceled) return;
      if (!p.moved) tap?.();
      else if (p.x - e.x >= CLOSE) close();
    },
  };
}

function NavDrawer(props: { slot: NavDrawerSlot; options: NavDrawerOptions }) {
  const theme = useTheme();
  const viewport = useViewport();
  const slot = props.slot;
  const [open, setOpen] = createSignal(false);
  const rows: HostNode[] = [];
  const activeIndex = () => Math.max(0, slot.items.findIndex((i) => i.id === slot.active));
  const size = () => props.options.width ?? Math.min(640, Math.round(slot.width * 0.8));
  const tab = lineOf(theme, "md") + 2 * theme.spacing.xs;
  const label = () => props.options.menuLabel ?? "Menu";
  const close = () => setOpen(false);
  const choose = (id: string) => {
    setOpen(false);
    slot.onActivate?.(id);
  };
  // The wordmark made once: each read of an element prop would make it again.
  const start = createMemo(() => slot.start);
  const Glass = props.options.backdrop;
  const button = props.options.menuButton ?? MenuButton;
  return (
    <>
      <Box direction="row" align="center" width={slot.width} height={slot.height} padding={[0, sideInset(theme, slot.width)]}>
        <Show when={start()}>{start()}</Show>
        <Box grow={1} height={tab} />
        <List ref={(n: HostNode) => slot.navRef(n)} orientation="horizontal" gap={theme.spacing.xs} height={tab}>
          {slot.end}
          {button({
            // Read where it draws: a language switch changes it in place.
            get label() {
              return label();
            },
            onPress: () => setOpen(true),
            ref: () => {},
          })}
        </List>
      </Box>
      <Sheet
        side="left"
        open={open()}
        onOpenChange={setOpen}
        size={size()}
        padding={0}
        closeButton={false}
        color={Glass ? "#00000000" : theme.colors.surface}
        autofocus={() => rows[activeIndex()] ?? null}
      >
        <Box width={size()} height={viewport().height}>
          {Glass && <Glass width={size()} height={viewport().height} />}
          <Focusable x={0} y={0} width={size()} height={viewport().height} label={props.options.closeLabel ?? "Close menu"} style={{ color: "#00000000", $hover: { color: "#00000000" }, $active: { color: "#00000000" } }} {...swipeOf(close)} />
          <Box direction="column" width={size()} padding={[theme.spacing.lg, theme.spacing.sm]} gap={theme.spacing.lg}>
            <Show when={props.options.header}>
              <Box direction="row" padding={[0, theme.spacing.sm]}>
                {props.options.header!()}
              </Box>
            </Show>
            <List orientation="vertical" width={size() - 2 * theme.spacing.sm} gap={theme.spacing.xs} selected={activeIndex()} scroll="none">
              <For each={slot.items}>
                {(item: NavItem, index: Accessor<number>) => (
                  <DrawerRow
                    ref={(n) => (rows[index()] = n)}
                    item={item}
                    current={item.id === slot.active}
                    width={size() - 2 * theme.spacing.sm}
                    onPress={() => choose(item.id)}
                    onSwipe={close}
                  />
                )}
              </For>
            </List>
          </Box>
        </Box>
      </Sheet>
    </>
  );
}

/** A row of the drawer: the item's icon and label, the current one filled; the theme's focus fill, no scale. */
function DrawerRow(props: { item: NavItem; current: boolean; width: number; ref: (node: HostNode) => void; onPress: () => void; onSwipe: () => void }) {
  const theme = useTheme();
  const look = useRowFocus(theme);
  const text = textOf(theme, "md");
  const idle = () => (props.current ? theme.colors.foreground : theme.colors.mutedForeground);
  const Glyph = navIcon(props.item);
  // A tap presses it, a swipe to the left closes the drawer: the row takes its own presses.
  const press = swipeOf(
    () => props.onSwipe(),
    () => props.onPress(),
  );
  return (
    <Focusable
      ref={(n: HostNode) => props.ref(n)}
      width={props.width}
      style={rowStyle(theme, { direction: "row", align: "center", gap: theme.spacing.md, padding: [0, theme.spacing.md], height: lineOf(theme, "md") + 2 * theme.spacing.md }, props.current ? theme.colors.secondary : "#00000000")}
      disabled={props.item.disabled}
      label={props.current ? `${props.item.label}, current` : props.item.label}
      onPress={() => props.onPress()}
      onFocusChange={look.focus}
      {...press}
    >
      {Glyph && <Glyph color={look.ink(idle())} size={text.fontSize!} />}
      <Text {...text} color={look.ink(idle())}>
        {props.item.label}
      </Text>
    </Focusable>
  );
}

/** The default menu button: the `menu` icon in a square as tall as a tab, the theme's focus fill. */
function MenuButton(props: NavMenuButtonProps) {
  const theme = useTheme();
  const look = useRowFocus(theme);
  const side = lineOf(theme, "md") + 2 * theme.spacing.xs;
  return (
    <Focusable ref={(n: HostNode) => props.ref(n)} label={props.label} onPress={props.onPress} onFocusChange={look.focus} style={rowStyle(theme, { width: side, height: side, direction: "row", justify: "center", align: "center" })}>
      <Icon icon={menu} size="md" color={look.ink(theme.colors.foreground)} />
    </Focusable>
  );
}

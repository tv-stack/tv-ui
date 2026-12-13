import { For, Show, createSignal, omit, type Element } from "solid-js";
import { Box, Focusable, List, Text, useTheme, useViewport, type ListProps, type OmitProps } from "@tv-ui/component";
import type { NavItem } from "../top-nav";
import { lineOf, motionOf, rowStyle, textOf, useRowFocus } from "../shared/style";

export type { NavItem } from "../top-nav";

export interface SideNavProps extends OmitProps<ListProps, "children" | "orientation" | "selected" | "width"> {
  items: readonly NavItem[];
  /** The id of the current section: drawn with a bar beside it. */
  active?: string;
  /** Enter on an item (or focus on one, with `activateOnFocus`). */
  onActivate?: (id: string) => void;
  /** Switches section as soon as an item takes focus, without Enter. Default `false`. */
  activateOnFocus?: boolean;
  /** Width while the focus is outside: icons only. Default 112. */
  collapsedWidth?: number;
  /** Width while an item has focus: icons and labels. Default 360. */
  expandedWidth?: number;
  /** Keeps the labels shown when the focus is outside too. */
  expanded?: boolean;
  /** Drawn above the items: a wordmark. Not focusable. */
  header?: Element;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
}

/**
 * A vertical menu for the left edge of a screen. It shows icons while the content has focus and
 * widens to show labels when the focus enters it (Left from the content). Up and Down move between
 * items; Right goes back to the content when both sit in a horizontal `List`.
 */
export function SideNav(props: SideNavProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const rest = omit(props, "items", "active", "onActivate", "activateOnFocus", "collapsedWidth", "expandedWidth", "expanded", "header", "height");
  // The item that has focus, or -1: the nav is open while one of its items has focus.
  const [focused, setFocused] = createSignal(-1);
  const open = () => props.expanded || focused() >= 0;
  const width = () => (open() ? (props.expandedWidth ?? 360) : (props.collapsedWidth ?? 112));
  const text = textOf(theme, "md");
  const itemHeight = lineOf(theme, "md") + 2 * theme.spacing.sm;
  const glyph = lineOf(theme, "md");
  const activeIndex = () => Math.max(0, props.items.findIndex((i) => i.id === props.active));
  return (
    <Box
      direction="column"
      gap={theme.spacing.lg}
      width={width()}
      height={props.height ?? viewport().height}
      padding={[theme.spacing.xl, theme.spacing.sm]}
      color={theme.colors.surface}
      clip
      transition={{ width: motionOf(theme) }}
    >
      <Show when={props.header}>{props.header}</Show>
      <List gap={theme.spacing.xs} selected={activeIndex()} {...rest} orientation="vertical">
        <For each={props.items}>
          {(item, index) => {
            const active = () => item.id === props.active;
            const look = useRowFocus(theme);
            return (
              <Focusable
                style={rowStyle(theme, { direction: "row", align: "center", gap: theme.spacing.md, padding: [0, theme.spacing.sm], height: itemHeight })}
                width={(props.expandedWidth ?? 360) - 2 * theme.spacing.sm}
                disabled={item.disabled}
                label={active() ? `${item.label}, current` : item.label}
                onPress={() => props.onActivate?.(item.id)}
                onFocusChange={(has) => {
                  look.focus(has);
                  if (has) {
                    setFocused(index());
                    if (props.activateOnFocus) props.onActivate?.(item.id);
                  } else if (focused() === index()) setFocused(-1);
                }}
              >
                <Box width={4} height={glyph} radius={theme.radius.full} color={active() ? look.ink(theme.colors.foreground) : "#00000000"} />
                <Box width={glyph} height={glyph} direction="row" justify="center" align="center">
                  <Text {...text} color={look.ink(active() ? theme.colors.foreground : theme.colors.mutedForeground)}>
                    {item.icon ?? item.label.slice(0, 1).toUpperCase()}
                  </Text>
                </Box>
                <Text {...text} alpha={open() ? 1 : 0} color={look.ink(active() ? theme.colors.foreground : theme.colors.mutedForeground)}>
                  {item.label}
                </Text>
              </Focusable>
            );
          }}
        </For>
      </List>
    </Box>
  );
}

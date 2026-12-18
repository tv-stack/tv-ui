import { For, Show, omit, type Element } from "solid-js";
import { isNarrow, sideInset } from "@tv-ui/core";
import { Box, Focusable, List, Text, useTheme, useViewport, type ListProps, type OmitProps } from "@tv-ui/component";
import { lineOf, rowStyle, textOf, useRowFocus } from "../shared/style";
import { navIcon, type NavItem } from "../shared/nav";

export type { NavIcon, NavItem } from "../shared/nav";

export interface TopNavProps extends OmitProps<ListProps, "children" | "orientation" | "selected"> {
  items: readonly NavItem[];
  /** The id of the current section: drawn filled. */
  active?: string;
  /** Enter on a tab (or focus on one, with `activateOnFocus`). */
  onActivate?: (id: string) => void;
  /** Switches section as soon as a tab takes focus, without Enter. Default `false`. */
  activateOnFocus?: boolean;
  /** Drawn at the start of the bar, before the tabs: a wordmark, a title. Not focusable. */
  start?: Element;
  /** Drawn at the end of the bar, after the tabs: put focusables here (a profile button) and they join the row. */
  end?: Element;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
}

/**
 * A horizontal menu bar for the top of a screen: tabs that take focus with the theme's focus fill (`focus.buttons`),
 * the active one filled. Left and Right move between tabs; Down leaves the bar when it sits in
 * a vertical `List` with the screen's content. It keeps the screen's side inset (`sideInset`); on a
 * phone held upright (`isNarrow`) its tabs and its wordmark sit closer together.
 */
export function TopNav(props: TopNavProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const rest = omit(props, "items", "active", "onActivate", "activateOnFocus", "start", "end", "width");
  const text = textOf(theme, "md");
  const tabHeight = lineOf(theme, "md") + 2 * theme.spacing.xs;
  const activeIndex = () => Math.max(0, props.items.findIndex((i) => i.id === props.active));
  // On a phone held upright the bar keeps its tabs closer, so a menu of four or five fits the width.
  const narrow = () => isNarrow(theme, viewport().width);
  return (
    <Box direction="row" align="center" gap={narrow() ? theme.spacing.md : theme.spacing.lg} width={props.width ?? viewport().width} height={tabHeight + 2 * theme.spacing.sm} padding={[0, sideInset(theme, viewport().width)]}>
      <Show when={props.start}>{props.start}</Show>
      <List gap={theme.spacing.xs} height={tabHeight} selected={activeIndex()} {...rest} orientation="horizontal">
        <For each={props.items}>
          {(item) => {
            const active = () => item.id === props.active;
            const look = useRowFocus(theme);
            const ink = () => look.ink(active() ? theme.colors.foreground : theme.colors.mutedForeground);
            const Glyph = navIcon(item);
            return (
              <Focusable
                style={rowStyle(theme, { padding: [0, narrow() ? theme.spacing.sm : theme.spacing.md], height: tabHeight, direction: "row", align: "center", gap: theme.spacing.sm }, active() ? theme.colors.secondary : "#00000000")}
                disabled={item.disabled}
                label={active() ? `${item.label}, current` : item.label}
                onPress={() => props.onActivate?.(item.id)}
                onFocusChange={(focused) => {
                  look.focus(focused);
                  if (focused && props.activateOnFocus) props.onActivate?.(item.id);
                }}
              >
                {Glyph && <Glyph color={ink()} size={text.fontSize!} />}
                <Text {...text} color={ink()}>
                  {item.label}
                </Text>
              </Focusable>
            );
          }}
        </For>
        {props.end}
      </List>
    </Box>
  );
}

import { roundRadius, focusFill, focusFills, focusRing, borderWidth } from "@tv-ui/core";
import { merge, omit, untrack, type Accessor, type Element } from "solid-js";
import {
  Box,
  Tabs as BaseTabs,
  Text,
  useMeasureText,
  type BoxStyleSheet,
  type TabItem,
  type TabState,
  type TabsIndicatorSlot,
  type TabsProps as BaseTabsProps,
  type OmitProps,
} from "@tv-ui/base";
import type { Color } from "@tv-ui/core";
import { useTheme } from "../theme";

export type { TabItem, TabState, TabsActivation, TabWords } from "@tv-ui/base";

export type TabsVariant = "underline" | "pill" | "segmented" | "outline";
export type TabsSize = "sm" | "md" | "lg";

/**
 * What the styled Tabs give a sliding indicator: the base slot plus the bar's variant and measures,
 * from which `tabsIndicator()` of `@tv-ui/component/tabs/indicator` draws the variant's selected look.
 */
export interface StyledTabsIndicatorSlot extends TabsIndicatorSlot {
  variant: Accessor<TabsVariant>;
  /** A tab's padding on each side of its label. */
  padX: Accessor<number>;
  /** The label's line height. */
  lineHeight: Accessor<number>;
}

/** A sliding indicator for the styled Tabs: `tabsIndicator()` from `@tv-ui/component/tabs/indicator`. */
export type StyledTabsIndicatorFeature = (slot: StyledTabsIndicatorSlot) => Element;

export interface TabsProps
  extends OmitProps<BaseTabsProps, "tabStyle" | "fontFamily" | "fontSize" | "textColor" | "selectedTextColor" | "indicator"> {
  /** Default `"underline"`. */
  variant?: TabsVariant;
  /** Default `"md"`. */
  size?: TabsSize;
  /** A tab's widest; a longer label is cut short with an ellipsis. */
  maxTabWidth?: number;
  /**
   * How the focused tab shows focus: `"fill"` takes the theme's focus fill (`colors.focus`, its text
   * `colors.focusForeground`), `"ring"` draws the focus ring outside it. Default: the theme's
   * `focus.buttons`, `"fill"` in the built-in themes.
   */
  focusStyle?: "fill" | "ring";
  /**
   * Slides the selected look (the pill's fill, the segmented tab's raised fill, the underline, the
   * outline) from tab to tab over the theme's motion instead of switching it at once:
   * `tabsIndicator()` from `@tv-ui/component/tabs/indicator`. Read once. Default none.
   */
  indicator?: StyledTabsIndicatorFeature;
}

const CLEAR: Color = "#00000000";

/**
 * A styled tab bar: `underline` (a line under the selected tab, for a page's top navigation),
 * `pill`, `segmented` (a track the selected tab sits raised in) or `outline`. The focused tab takes
 * the theme's focus fill (or its focus ring, with `focusStyle="ring"`); a badge is drawn as a small pill after the label.
 */
export function Tabs(props: TabsProps) {
  const theme = useTheme();
  const measure = useMeasureText();
  const c = theme.colors;
  const variant = () => props.variant ?? "underline";
  const text = () => theme.typography[props.size ?? "md"];
  const padX = () => theme.spacing[props.size === "sm" ? "sm" : props.size === "lg" ? "lg" : "md"];
  const height = () => text().lineHeight + 2 * theme.spacing.xs + (variant() === "underline" ? theme.spacing.xs : 0);
  const motion = () => ({ duration: theme.motion.duration, easing: theme.motion.easing });
  const fills = () => focusFills(theme, props.focusStyle);
  // With a sliding indicator, it draws the selected look (fill, underline, border) and the tabs do not.
  const slides = !!untrack(() => props.indicator);
  const fill = (s: TabState): Color => {
    if (s.focused && fills()) return focusFill(theme).fill;
    if (!slides && variant() === "pill" && s.selected) return c.primary;
    if (!slides && variant() === "segmented" && s.selected) return c.background;
    return s.focused ? c.surface : CLEAR;
  };
  const ink = (s: TabState): Color => {
    if (s.focused && fills()) return focusFill(theme).ink;
    // `covered`: the selected look lies under the label (with a sliding indicator, from when it covers half of it).
    if (variant() === "pill" && s.covered) return c.primaryForeground;
    return s.covered || s.focused ? c.foreground : c.mutedForeground;
  };
  // A badge's pill never takes the fill it sits on: the selected pill's primary, a segmented track's secondary.
  const badge = (s: TabState): { fill: Color; ink: Color } => {
    if (variant() === "pill" && s.covered) return { fill: c.primaryForeground, ink: c.primary };
    if (variant() === "segmented" && !s.covered && !s.focused) return { fill: c.background, ink: c.foreground };
    return { fill: c.secondary, ink: c.secondaryForeground };
  };
  // A row without a width fits what it holds (the padding centers it): the label's column below has
  // the width of its text, which the underline under it takes as well.
  const tabStyle = (s: TabState): BoxStyleSheet => ({
    direction: "row",
    align: "center",
    height: height(),
    padding: [0, padX()],
    color: fill(s),
    radius: variant() === "pill" ? theme.radius.full : theme.radius.md,
    scale: 1,
    alpha: 1,
    border: { width: !slides && variant() === "outline" && s.selected ? borderWidth(theme) : 0, color: variant() === "outline" ? c.border : c.ring },
    $focus: fills() ? { scale: theme.focus.scale } : { scale: theme.focus.scale, border: focusRing(theme) },
    $disabled: { alpha: 0.4 },
  });
  const label = (item: TabItem, s: () => TabState) => {
    const max = () => (props.maxTabWidth === undefined ? undefined : props.maxTabWidth - 2 * padX() - badgeWidth(item));
    const full = () => Math.ceil(measure(item.label, { fontFamily: theme.typography.fontFamily, fontSize: text().fontSize }));
    const width = () => Math.min(full(), max() ?? Infinity);
    // Only a label that does not fit is given a width (and cut short): a wider text box would sit off center.
    const cut = () => (max() !== undefined && full() > max()! ? max() : undefined);
    return (
      <Box direction="column" align="center" gap={variant() === "underline" ? theme.spacing.xs / 2 : 0} width={width() + badgeWidth(item)}>
        <Box direction="row" align="center" gap={theme.spacing.xs}>
          <Text
            fontFamily={theme.typography.fontFamily}
            fontSize={text().fontSize}
            lineHeight={text().lineHeight}
            color={ink(s())}
            width={cut()}
            maxLines={cut() === undefined ? undefined : 1}
          >
            {item.label}
          </Text>
          {item.badge !== undefined && (
            <Box direction="row" align="center" height={theme.typography.sm.lineHeight} padding={[0, theme.spacing.xs]} radius={theme.radius.full} color={badge(s()).fill}>
              <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} color={badge(s()).ink}>
                {String(item.badge)}
              </Text>
            </Box>
          )}
        </Box>
        {variant() === "underline" && (
          <Box width={width() + badgeWidth(item)} height={4} radius={roundRadius(theme, 2)} color={s().selected && !slides ? c.primary : CLEAR} transition={{ color: motion() }} />
        )}
      </Box>
    );
  };
  const badgeWidth = (item: TabItem) =>
    item.badge === undefined
      ? 0
      : theme.spacing.xs + 2 * theme.spacing.xs + measure(String(item.badge), { fontFamily: theme.typography.fontFamily, fontSize: theme.typography.sm.fontSize });
  const rest = omit(props, "variant", "size", "maxTabWidth", "tab", "focusStyle", "indicator");
  const indicator = untrack(() => props.indicator);
  const bar = () =>
    variant() === "segmented"
      ? { color: c.secondary, radius: theme.radius.lg, padding: theme.spacing.xs, gap: theme.spacing.xs }
      : { gap: variant() === "underline" ? theme.spacing.xs : theme.spacing.sm };
  return (
    <BaseTabs
      {...merge(bar(), rest)}
      tabStyle={tabStyle}
      tab={props.tab ?? label}
      tabTransition={{ scale: motion(), color: motion() }}
      indicator={indicator && ((slot) => indicator({ ...slot, variant, padX, lineHeight: () => text().lineHeight }))}
    />
  );
}

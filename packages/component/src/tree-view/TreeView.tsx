import { omit, type Element } from "solid-js";
import { chevronDown, chevronRight } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import { focusFill, focusFills, focusRing, noRing } from "@tv-ui/core";
import {
  TreeView as BaseTreeView,
  type BoxStyleSheet,
  type OmitProps,
  type TreeViewItemState,
  type TreeViewProps as BaseTreeViewProps,
} from "@tv-ui/base";
import { useTheme } from "../theme";

export type { TreeSelectionMode, TreeViewItem, TreeViewItemState, TreeViewWords } from "@tv-ui/base";

export interface TreeViewProps
  extends OmitProps<
    BaseTreeViewProps,
    "itemStyle" | "itemTransition" | "fontFamily" | "fontSize" | "lineHeight" | "textColor" | "selectedTextColor" | "mutedTextColor" | "focusTextColor"
  > {
  /** Row typography and height density from the theme. Default `"md"`. */
  size?: "sm" | "md" | "lg";
  /** Focus look for rows: `"fill"` (default) or `"ring"`. */
  focusStyle?: "fill" | "ring";
}

/**
 * A styled hierarchical tree view for layers, files, and outlines: themed selection highlight,
 * button-like focus fill (no focus scaling), indentation, and optional trailing action slots.
 */
export function TreeView(props: TreeViewProps): Element {
  const theme = useTheme();
  const c = theme.colors;
  const size = () => props.size ?? "md";
  const type = () => theme.typography[size()];
  const rowHeight = () => props.rowHeight ?? type().lineHeight + 2 * theme.spacing.xs;
  const fills = () => focusFills(theme, props.focusStyle);
  const fill = () => focusFill(theme);

  const itemStyle = (state: TreeViewItemState): BoxStyleSheet => ({
    color: state.selected ? c.muted : "#00000000",
    radius: theme.radius.sm,
    scale: 1,
    border: noRing(theme),
    $hover: { color: state.selected ? c.secondary : c.surface },
    $focus: fills()
      ? { color: fill().fill, scale: theme.focus.scale }
      : { color: state.selected ? c.muted : c.surface, border: focusRing(theme), scale: theme.focus.scale },
    $disabled: { alpha: 0.4 },
  });

  const rest = omit(props, "size", "focusStyle", "rowHeight", "indent", "color", "radius");

  return (
    <BaseTreeView
      expandMark={(open, color) => <Icon icon={open ? chevronDown : chevronRight} size={type().fontSize} color={color} strokeWidth={2.5} />}
      color={props.color ?? c.surface}
      radius={props.radius ?? theme.radius.md}
      {...rest}
      rowHeight={rowHeight()}
      indent={props.indent ?? theme.spacing.md}
      fontFamily={theme.typography.fontFamily}
      fontSize={type().fontSize}
      lineHeight={type().lineHeight}
      textColor={c.foreground}
      selectedTextColor={c.foreground}
      mutedTextColor={c.mutedForeground}
      focusTextColor={fills() ? fill().ink : undefined}
      itemStyle={itemStyle}
      itemTransition={{ color: theme.motion, scale: theme.motion }}
    />
  );
}

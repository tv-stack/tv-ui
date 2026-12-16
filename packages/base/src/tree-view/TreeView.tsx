import { For, Show, createMemo, createSignal, omit, onCleanup, untrack, type Accessor, type Element } from "solid-js";
import {
  TREE_WORDS,
  edgeIndex,
  edgeKey,
  flattenTree,
  toggleTreeSelection,
  treeNodeLabel,
  treePath,
  type Color,
  type TreeRow,
  type TreeSelectionMode,
} from "@tv-ui/core";
import {
  Box,
  Focusable,
  HostList,
  Text,
  useFocus,
  useFocusVisible,
  type BoxProps,
  type HostKeyEvent,
  type HostNode,
  type HostPointerEvent,
  type OmitProps,
} from "../host";
import type { ScrollBarFeature } from "../list/List";
import { styleFor, type StyleFor } from "../navigation";

export type { TreeSelectionMode } from "@tv-ui/core";

/** One node in a {@link TreeView}. */
export interface TreeViewItem {
  /** Stable unique identifier. */
  value: string;
  /** Visible text label, also announced. */
  label: string;
  /** Optional glyph shown before the label. */
  icon?: string;
  /** Skipped by navigation and cannot be selected. */
  disabled?: boolean;
  /** Nested child nodes, shown when this node is expanded. */
  items?: readonly TreeViewItem[];
}

/** Reactive state for a rendered tree row. */
export interface TreeViewItemState {
  selected: boolean;
  focused: boolean;
  disabled: boolean;
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

/** Words announced for a tree row's state. */
export interface TreeViewWords {
  selected: string;
  expanded: string;
  collapsed: string;
}

const DEFAULT_WORDS: TreeViewWords = {
  selected: "selected",
  expanded: TREE_WORDS.expanded,
  collapsed: TREE_WORDS.collapsed,
};

export interface TreeViewProps extends OmitProps<BoxProps, "children" | "direction" | "selected"> {
  /** Hierarchical tree data. */
  items: readonly TreeViewItem[];
  /** `"single"` (default), `"multiple"` (Ctrl/Cmd toggle, Shift range), or `"none"`. */
  selectionMode?: TreeSelectionMode;
  /** Controlled selected value in `"single"` mode. */
  value?: string;
  /** Initial selected value in `"single"` mode. */
  defaultValue?: string;
  /** Called when selection changes in `"single"` mode. */
  onValueChange?: (value: string) => void;
  /** Controlled selected values in `"multiple"` mode. */
  selected?: readonly string[];
  /** Initial selected values in `"multiple"` mode. */
  defaultSelected?: readonly string[];
  /** Called when selection changes in `"multiple"` or `"single"` mode. */
  onSelectedChange?: (selected: string[]) => void;
  /** Controlled expanded branch values. */
  expanded?: readonly string[];
  /** Initial expanded branch values. Default: ancestors of initial selection. */
  defaultExpanded?: readonly string[];
  /** Called when branches expand or collapse. */
  onExpandedChange?: (expanded: string[]) => void;
  /** Indentation per nesting level in stage pixels. Default `24`. */
  indent?: number;
  /** Height of each row. Default `fontSize * 1.8`. */
  rowHeight?: number;
  /** Width of the tree list. Default `320`. */
  width?: number;
  /** Width reserved for the trailing action slot (when `trailing` is set). Default `64`. */
  trailingWidth?: number;
  /** Row focusable style sheet or function of row state. */
  itemStyle?: StyleFor<TreeViewItemState>;
  /** Transitions for each row focusable. */
  itemTransition?: BoxProps["transition"];
  /** Draws the mark of a row with children, open or closed, in `color`. Default: a `–` or `+` glyph. */
  expandMark?: (expanded: boolean, color: Color | undefined) => Element;
  /** Custom renderer for the row's main content (left of any `trailing` slot). */
  renderItem?: (item: TreeViewItem, state: Accessor<TreeViewItemState>) => Element;
  /** Optional trailing action buttons (e.g. visibility eye / lock toggles). */
  trailing?: (item: TreeViewItem, state: Accessor<TreeViewItemState>) => Element;
  /** Opt-in scroll bar when a `height` is set (`scrollBar()` from `@tv-ui/base/scroll-bar`). */
  scrollBar?: ScrollBarFeature | null;
  /** Takes focus on mount. */
  autofocus?: boolean;
  /** Words announced for selected, expanded, and collapsed states. */
  words?: TreeViewWords;
  fontFamily?: string;
  /** Default `24`. */
  fontSize?: number;
  lineHeight?: number;
  textColor?: Color;
  selectedTextColor?: Color;
  mutedTextColor?: Color;
  focusTextColor?: Color;
}

/**
 * An unstyled hierarchical tree view built on `flattenTree`: supports expand/collapse, single and
 * multi-selection (with Ctrl/Cmd toggle and Shift range click), depth indentation, and optional
 * trailing action slots (such as eye and lock buttons). Preserves row identity when branches open
 * or items change.
 */
export function TreeView(props: TreeViewProps): Element {
  const focus = useFocus();
  const shown = useFocusVisible();
  const mode = () => props.selectionMode ?? "single";

  const initialSelected = untrack(() => {
    if (props.selected !== undefined) return [...props.selected];
    if (props.defaultSelected !== undefined) return [...props.defaultSelected];
    const single = props.value ?? props.defaultValue;
    return single !== undefined ? [single] : [];
  });
  const [ownSelected, setOwnSelected] = createSignal<readonly string[]>(initialSelected);
  const selected = createMemo<readonly string[]>(() => {
    if (props.selected !== undefined) return props.selected;
    if (props.value !== undefined) return [props.value];
    return ownSelected();
  });

  const [ownExpanded, setOwnExpanded] = createSignal<readonly string[]>(
    untrack(() => {
      if (props.defaultExpanded !== undefined) return [...props.defaultExpanded];
      const first = initialSelected[0];
      return first ? treePath(props.items, first) : [];
    }),
  );
  const expanded = () => props.expanded ?? ownExpanded();
  const setExpanded = (next: string[]) => {
    if (props.expanded === undefined) setOwnExpanded(next);
    props.onExpandedChange?.(next);
  };

  const [focusedValue, setFocusedValue] = createSignal<string | undefined>();
  let anchorValue: string | undefined = initialSelected[0];
  let lastPointerMods: { ctrl: boolean; shift: boolean } | null = null;
  const nodes = new Map<string, HostNode>();
  const [listNode, setListNode] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });

  const rows = createMemo<TreeRow<TreeViewItem>[]>(() => flattenTree(props.items, expanded()));
  const visibleOrder = createMemo(() => rows().filter((r) => !r.item.disabled).map((r) => r.item.value));
  const enabled = (i: number) => !rows()[i]?.item.disabled;

  const toggleExpand = (val: string, open: boolean) => {
    const cur = expanded();
    if (open === cur.includes(val)) return;
    setExpanded(open ? [...cur, val] : cur.filter((x) => x !== val));
  };

  const selectItem = (val: string, mods?: { ctrl?: boolean; shift?: boolean }) => {
    const next = toggleTreeSelection(selected(), val, {
      mode: mode(),
      ctrl: mods?.ctrl,
      shift: mods?.shift,
      anchor: anchorValue,
      visibleOrder: visibleOrder(),
    });
    if (!mods?.shift) anchorValue = val;
    if (props.selected === undefined && props.value === undefined) setOwnSelected(next);
    props.onSelectedChange?.(next);
    if (mode() === "single" && next[0] !== undefined) props.onValueChange?.(next[0]);
  };

  const focusValue = (val: string | undefined) => {
    const n = val === undefined ? undefined : nodes.get(val);
    if (n) queueMicrotask(() => focus(n));
  };

  const onRowKeyDown = (row: TreeRow<TreeViewItem>) => (e: HostKeyEvent): boolean => {
    if (e.key === "Enter") {
      lastPointerMods = null;
      return false;
    }
    const edge = edgeKey(e.key);
    if (edge) {
      const i = edgeIndex(rows().length, edge, enabled);
      if (i !== null) focusValue(rows()[i]!.item.value);
      return true;
    }
    if (e.key === "ArrowRight") {
      if (row.hasChildren && !row.expanded) {
        toggleExpand(row.item.value, true);
        return true;
      }
      if (!props.trailing && row.hasChildren && row.expanded) {
        const firstChild = row.item.items?.find((c) => !c.disabled)?.value;
        if (firstChild) focusValue(firstChild);
        return true;
      }
      return false;
    }
    if (e.key === "ArrowLeft") {
      if (row.hasChildren && row.expanded) {
        toggleExpand(row.item.value, false);
        return true;
      }
      if (row.parent !== undefined) {
        focusValue(row.parent);
        return true;
      }
      return false;
    }
    if (e.key === " " && row.hasChildren) {
      toggleExpand(row.item.value, !row.expanded);
      return true;
    }
    return false;
  };

  const fontSize = () => props.fontSize ?? 24;
  const lineHeight = () => props.lineHeight ?? Math.round((fontSize() * 4) / 3);
  const rowHeight = () => props.rowHeight ?? Math.round(fontSize() * 1.8);
  const width = () => props.width ?? 320;
  const indent = () => props.indent ?? 24;
  const trailingW = () => (props.trailing ? (props.trailingWidth ?? 64) : 0);
  const mainWidth = () => Math.max(0, width() - trailingW());
  const words = () => props.words ?? DEFAULT_WORDS;

  const rest = omit(
    props,
    "items",
    "selectionMode",
    "value",
    "defaultValue",
    "onValueChange",
    "selected",
    "defaultSelected",
    "onSelectedChange",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "indent",
    "rowHeight",
    "width",
    "trailingWidth",
    "itemStyle",
    "itemTransition",
    "renderItem",
    "trailing",
    "scrollBar",
    "autofocus",
    "words",
    "fontFamily",
    "fontSize",
    "lineHeight",
    "textColor",
    "selectedTextColor",
    "mutedTextColor",
    "focusTextColor",
  );

  const renderRowFocusable = (r: Accessor<TreeRow<TreeViewItem>>, item: Accessor<TreeViewItem>, state: Accessor<TreeViewItemState>) => {
    const look = () => styleFor(props.itemStyle, state());
    const ink = () =>
      state().focused && props.focusTextColor
        ? props.focusTextColor
        : state().selected
          ? (props.selectedTextColor ?? props.textColor)
          : props.textColor;
    const markInk = () => (state().focused && props.focusTextColor ? props.focusTextColor : (props.mutedTextColor ?? ink()));
    const padLeft = () => 8 + r().depth * indent();
    const chevronHitW = 24;
    const key = untrack(item).value;
    let node: HostNode | undefined;
    onCleanup(() => {
      if (node && nodes.get(key) === node) nodes.delete(key);
    });

    return (
      <Focusable
        ref={(n: HostNode) => {
          node = n;
          nodes.set(key, n);
        }}
        width={mainWidth()}
        height={rowHeight()}
        direction="row"
        align="center"
        style={look()}
        transition={props.itemTransition}
        states={{ $pressed: state().selected }}
        disabled={state().disabled}
        label={treeNodeLabel(
          item().label,
          { selected: state().selected, hasChildren: r().hasChildren, expanded: r().expanded, depth: r().depth },
          words(),
        )}
        onPointerDown={(e: HostPointerEvent) => {
          // Clicking directly on the chevron region toggles expand without altering selection or leaving stale modifiers.
          if (r().hasChildren && e.x >= padLeft() - 4 && e.x <= padLeft() + chevronHitW) {
            lastPointerMods = null;
            toggleExpand(item().value, !r().expanded);
            return true;
          }
          lastPointerMods = { ctrl: !!(e.ctrl || e.meta), shift: !!e.shift };
          return false;
        }}
        onPress={() => {
          const mods = lastPointerMods ?? undefined;
          lastPointerMods = null;
          selectItem(item().value, mods);
        }}
        onKeyDown={(e) => onRowKeyDown(r())(e)}
        onFocusChange={(on) => setFocusedValue((f) => (on ? item().value : f === item().value ? undefined : f))}
      >
        {props.renderItem ? (
          props.renderItem(item(), state)
        ) : (
          <Box direction="row" align="center" gap={8} padding={[0, 8, 0, padLeft()]}>
            <Box width={16} direction="row" justify="center" align="center">
              <Show when={r().hasChildren}>
                {props.expandMark ? (
                  props.expandMark(r().expanded, markInk())
                ) : (
                  <Text fontFamily={props.fontFamily} fontSize={fontSize()} lineHeight={lineHeight()} color={markInk()}>
                    {r().expanded ? "–" : "+"}
                  </Text>
                )}
              </Show>
            </Box>
            <Show when={item().icon}>
              <Text fontFamily={props.fontFamily} fontSize={fontSize()} lineHeight={lineHeight()} color={ink()}>
                {item().icon}
              </Text>
            </Show>
            <Text fontFamily={props.fontFamily} fontSize={fontSize()} lineHeight={lineHeight()} color={ink()}>
              {item().label}
            </Text>
          </Box>
        )}
      </Focusable>
    );
  };

  const list = (
    <HostList
      ref={(n: HostNode) => setListNode(() => n)}
      orientation="vertical"
      width={width()}
      height={props.height}
      scroll="edge"
      autofocus={props.autofocus}
    >
      <For each={rows()} keyed={(r) => r.item.value}>
        {(row) => {
          // Memoize the item reference so expanding branches or appending siblings does not remount
          // `renderItem` or `trailing` action buttons (preserving focus, owner rule 10).
          const item = createMemo(() => row().item);
          const state = createMemo<TreeViewItemState>(() => ({
            selected: selected().includes(item().value),
            focused: shown() && focusedValue() === item().value,
            disabled: !!item().disabled,
            depth: row().depth,
            hasChildren: row().hasChildren,
            expanded: row().expanded,
          }));
          return props.trailing ? (
            <HostList orientation="horizontal" width={width()} height={rowHeight()} align="center" scroll="none">
              {renderRowFocusable(row, item, state)}
              <HostList orientation="horizontal" align="center" justify="end" scroll="none" width={trailingW()} height={rowHeight()}>
                {props.trailing!(item(), state)}
              </HostList>
            </HostList>
          ) : (
            renderRowFocusable(row, item, state)
          );
        }}
      </For>
    </HostList>
  );

  return (
    <Box width={width()} height={props.height} clip={props.height !== undefined} {...rest}>
      {list}
      {props.scrollBar && props.height !== undefined
        ? props.scrollBar({ target: listNode, orientation: "vertical", x: 0, y: 0, width: width(), height: props.height })
        : null}
    </Box>
  );
}

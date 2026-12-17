import { For, Match, Show, Switch, createEffect, createMemo, createSignal, omit, untrack, type Accessor, type Element } from "solid-js";
import { TREE_WORDS, edgeIndex, edgeKey, flattenTree, treeItemLabel, treePath, type Color, type TreeRow, type TreeWords, microtask } from "@tv-ui/core";
import { Box, Focusable, HostList, Text, useFocus, type BoxProps, type HostKeyEvent, type HostNode, type OmitProps, useFocusVisible } from "../host";
import { Inert, createFocusWithin, FIT, styleFor, type StyleFor } from "../navigation";

export type { TreeWords } from "@tv-ui/core";

/** One destination of a sidebar, with sub-items of its own. */
export interface SidebarItem {
  value: string;
  label: string;
  /** A glyph drawn before the label, and alone while the sidebar is collapsed (an icon font's character, an emoji). Default: the label's first letter. */
  icon?: string;
  /** A count or a short note after the label, announced after it. */
  badge?: string | number;
  disabled?: boolean;
  /** Sub-items, shown under it while it is expanded. */
  items?: readonly SidebarItem[];
}

/** A group of items under a heading. */
export interface SidebarGroup {
  /** The heading, not a focus stop. */
  label?: string;
  items: readonly SidebarItem[];
}

/** What a sidebar's header and footer get. */
export interface SidebarSlotContext {
  collapsed: Accessor<boolean>;
  /** Hand it every focus change of a focus stop in the slot. */
  onFocusChange: (focused: boolean) => void;
}

/** What an item's look and content can follow. */
export interface SidebarItemState {
  /** It is the current page (`value`). */
  active: boolean;
  focused: boolean;
  disabled: boolean;
  /** 0 for a top-level item. */
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
  /** The sidebar shows icons only. */
  collapsed: boolean;
}

export interface SidebarProps extends OmitProps<BoxProps, "children" | "direction" | "width"> {
  /** The items, in one group without a heading. */
  items?: readonly SidebarItem[];
  /** Or groups of items, each under a heading. */
  groups?: readonly SidebarGroup[];
  /** Controlled current page: the active item's `value`. */
  value?: string;
  /** Initial current page when uncontrolled. */
  defaultValue?: string;
  /** Called with the item OK or a click chose. */
  onValueChange?: (value: string) => void;
  /**
   * `false` (default): always open. `true`: icons only. `"auto"`: icons only until focus comes in,
   * then open, as a TV's side navigation does.
   */
  collapsed?: boolean | "auto";
  /** Called when an `"auto"` sidebar opens (`false`) or closes (`true`). */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Controlled open branches: the values of the expanded items. */
  expanded?: readonly string[];
  /** Initial open branches. Default: the branches above the current page. */
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  /** The open width. Default 360. */
  width?: number;
  /** The width with icons only. Default 96. */
  collapsedWidth?: number;
  /** The edge of the screen it sits on: Right opens a branch on the left, Left on the right. Default `"left"`. */
  side?: "left" | "right";
  /**
   * Above the items (a profile, a search button): part of the sidebar's column, so Up from the
   * first item reaches its focus stops. Give them the context's `onFocusChange`, so an `"auto"`
   * sidebar stays open while they have focus. Content with no focus stop (a logo) goes in an
   * {@link Inert}, so the arrows pass over it on every adapter.
   */
  header?: (context: SidebarSlotContext) => Element;
  /** Below the items (settings, sign out), like `header`. */
  footer?: (context: SidebarSlotContext) => Element;
  /** Takes focus when it mounts, on the current page. */
  autofocus?: boolean;
  /** Each item's box: a style sheet (`$pressed` is the current page), or one per state. */
  itemStyle?: StyleFor<SidebarItemState>;
  /** Each item's transitions. */
  itemTransition?: BoxProps["transition"];
  /** Draws the mark of an item with children, open or closed, in `color`. Default: a `–` or `+` glyph. */
  expandMark?: (expanded: boolean, color: Color | undefined) => Element;
  /** Draws an item's content. Default: icon, label, badge and a branch mark. */
  item?: (item: SidebarItem, state: Accessor<SidebarItemState>) => Element;
  /** The words an item is announced with. Default: English. */
  words?: TreeWords;
  fontFamily?: string;
  /** Default 30. */
  fontSize?: number;
  textColor?: Color;
  /** The current page's text. Default `textColor`. */
  activeTextColor?: Color;
  /** Headings and badges. Default `textColor`. */
  mutedTextColor?: Color;
  /** The focused item's text, while the focus look shows (a focus fill under it). Default: as when not focused. */
  focusTextColor?: Color;
  /** An item's height. Default `fontSize * 2`. */
  itemHeight?: number;
  /** The width of an item's icon column: what shows while collapsed. Default `collapsedWidth`. */
  iconWidth?: number;
  /** How far a sub-item is set in. Default 32. */
  indent?: number;
  /** Milliseconds the labels take to fade in and out. Default 200. */
  duration?: number;
}

type Row = { kind: "group"; label: string } | ({ kind: "item" } & TreeRow<SidebarItem>);

/**
 * An unstyled side navigation: groups of items, the current page marked, branches that open in
 * place. Up and Down move through the items across groups (headings are not stops), Home and End
 * jump to the ends, OK goes to an item or opens a branch, Right opens a branch or steps into it and
 * Left closes it or goes to its parent; Right on a plain item leaves the sidebar, to the content.
 * Focus comes in on the current page. With `collapsed="auto"` it shows icons only until focus comes
 * in. Layout and look come from the props you pass.
 */
export function Sidebar(props: SidebarProps) {
  const focus = useFocus();
  const all = () => props.groups ?? [{ items: props.items ?? [] }];
  const flatItems = () => ([] as SidebarItem[]).concat(...all().map((g) => g.items));
  const [ownValue, setOwnValue] = createSignal(untrack(() => props.defaultValue));
  const value = () => props.value ?? ownValue();
  const [ownExpanded, setOwnExpanded] = createSignal<readonly string[]>(
    untrack(() => props.defaultExpanded ?? (props.value ?? props.defaultValue ? treePath(flatItems(), (props.value ?? props.defaultValue)!) : [])),
  );
  const expanded = () => props.expanded ?? ownExpanded();
  const setExpanded = (next: string[]) => {
    if (props.expanded === undefined) setOwnExpanded(next);
    props.onExpandedChange?.(next);
  };
  const [within, onWithin] = createFocusWithin();
  const collapsed = createMemo(() => (props.collapsed === "auto" ? !within() : !!props.collapsed));
  createEffect(collapsed, (c, previous) => {
    if (previous !== undefined && props.collapsed === "auto") props.onCollapsedChange?.(c);
  });
  const [focused, setFocused] = createSignal<string | undefined>();
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const nodes = new Map<string, HostNode>();

  const rows = createMemo<Row[]>(() =>
    ([] as Row[]).concat(
      ...all().map((g): Row[] => [
        ...(g.label ? [{ kind: "group" as const, label: g.label }] : []),
        ...flattenTree(g.items, collapsed() ? [] : expanded()).map((r) => ({ kind: "item" as const, ...r })),
      ]),
    ),
  );
  const items = () => rows().filter((r): r is Extract<Row, { kind: "item" }> => r.kind === "item");
  const enabled = (i: number) => !items()[i]?.item.disabled;
  const offset = () => (props.header ? 1 : 0);
  const activeRow = () => {
    const i = rows().findIndex((r) => r.kind === "item" && r.item.value === value());
    return i >= 0 ? i : Math.max(0, rows().findIndex((r) => r.kind === "item" && !r.item.disabled));
  };

  const select = (v: string) => {
    if (v === value()) return;
    if (props.value === undefined) setOwnValue(v);
    props.onValueChange?.(v);
  };
  const toggle = (v: string, open: boolean) => {
    const now = expanded();
    if (open === now.includes(v)) return;
    setExpanded(open ? [...now, v] : now.filter((x) => x !== v));
  };
  const focusValue = (v: string | undefined) => {
    const node = v === undefined ? undefined : nodes.get(v);
    if (node) microtask(() => focus(node));
  };

  const onKeyDown = (row: Extract<Row, { kind: "item" }>) => (e: HostKeyEvent) => {
    const edge = edgeKey(e.key);
    if (edge) {
      const i = edgeIndex(items().length, edge, enabled);
      if (i !== null) focusValue(items()[i]!.item.value);
      return true;
    }
    const inward = props.side === "right" ? "ArrowLeft" : "ArrowRight";
    const outward = props.side === "right" ? "ArrowRight" : "ArrowLeft";
    if (e.key === inward && row.hasChildren && !collapsed()) {
      if (!row.expanded) toggle(row.item.value, true);
      else focusValue(row.item.items!.find((c) => !c.disabled)?.value);
      return true;
    }
    if (e.key === outward && !collapsed()) {
      if (row.expanded) {
        toggle(row.item.value, false);
        return true;
      }
      if (row.parent !== undefined) {
        focusValue(row.parent);
        return true;
      }
    }
    return false;
  };

  const rest = omit(
    props,
    "items",
    "groups",
    "value",
    "defaultValue",
    "onValueChange",
    "collapsed",
    "onCollapsedChange",
    "expanded",
    "defaultExpanded",
    "onExpandedChange",
    "width",
    "collapsedWidth",
    "side",
    "header",
    "footer",
    "autofocus",
    "itemStyle",
    "itemTransition",
    "item",
    "words",
    "fontFamily",
    "fontSize",
    "textColor",
    "activeTextColor",
    "mutedTextColor",
    "focusTextColor",
    "itemHeight",
    "indent",
    "iconWidth",
    "duration",
  );
  const fontSize = () => props.fontSize ?? 30;
  const itemHeight = () => props.itemHeight ?? fontSize() * 2;
  const width = () => (collapsed() ? (props.collapsedWidth ?? 96) : (props.width ?? 360));
  const iconWidth = () => props.iconWidth ?? props.collapsedWidth ?? 96;
  const motion = () => ({ duration: props.duration ?? 200 });
  const text = (content: string, color: Color | undefined, size = fontSize()) => (
    <Text fontFamily={props.fontFamily} fontSize={size} color={color}>
      {content}
    </Text>
  );

  return (
    <Box {...rest} width={width()} clip>
      <HostList
        orientation="vertical"
        width={props.width ?? 360}
        height={props.height ?? props.style?.height}
        gap={0}
        scroll="edge"
        selected={activeRow() + offset()}
        autofocus={props.autofocus}
      >
        {props.header && <Box style={FIT}>{props.header({ collapsed, onFocusChange: onWithin })}</Box>}
        <For each={rows()} keyed={(r) => (r.kind === "group" ? `#${r.label}` : r.item.value)}>
          {(row) => (
            <Switch>
              <Match when={row().kind === "group"}>
                <Inert height={Math.round(fontSize() * 1.4)} direction="row" align="center" padding={[0, Math.round((iconWidth() - fontSize()) / 2)]}>
                  <Box direction="row" alpha={collapsed() ? 0 : 1} transition={{ alpha: motion() }}>
                    {text((row() as { label: string }).label, props.mutedTextColor ?? props.textColor, Math.round(fontSize() * 0.8))}
                  </Box>
                </Inert>
              </Match>
              <Match when={row().kind === "item"}>
                {(() => {
                  const r = () => row() as Extract<Row, { kind: "item" }>;
                  const state = createMemo<SidebarItemState>(() => ({
                    active: r().item.value === value(),
                    focused: shown() && focused() === r().item.value,
                    disabled: !!r().item.disabled,
                    depth: r().depth,
                    hasChildren: r().hasChildren,
                    expanded: r().expanded,
                    collapsed: collapsed(),
                  }));
                  const look = () => styleFor(props.itemStyle, state());
                  const color = () =>
                    state().focused && props.focusTextColor ? props.focusTextColor : state().active ? (props.activeTextColor ?? props.textColor) : props.textColor;
                  return (
                    <Focusable
                      ref={(node: HostNode) => void nodes.set(untrack(r).item.value, node)}
                      height={itemHeight()}
                      // A width the sheet gives (open or collapsed) is also set directly: a sheet's
                      // change does not reach a key while a state (the focus) is on.
                      width={look()?.width}
                      direction="row"
                      align="center"
                      style={look()}
                      transition={props.itemTransition}
                      states={{ $pressed: state().active }}
                      disabled={state().disabled}
                      label={treeItemLabel(
                        r().item.label,
                        { active: state().active, hasChildren: r().hasChildren, expanded: r().expanded, badge: r().item.badge },
                        props.words ?? TREE_WORDS,
                      )}
                      onPress={() => (r().hasChildren ? toggle(r().item.value, !r().expanded) : select(r().item.value))}
                      onKeyDown={(e) => onKeyDown(r())(e)}
                      onFocusChange={(on) => {
                        onWithin(on);
                        setFocused((f) => (on ? r().item.value : f === r().item.value ? undefined : f));
                      }}
                    >
                      {props.item ? (
                        props.item(r().item, state)
                      ) : (
                        <>
                          <Box width={iconWidth() + (collapsed() ? 0 : r().depth * (props.indent ?? 32))} direction="row" justify="center">
                            {text(r().item.icon ?? [...r().item.label][0] ?? "", color())}
                          </Box>
                          <Box direction="row" align="center" gap={16} alpha={collapsed() ? 0 : 1} transition={{ alpha: motion() }}>
                            {text(r().item.label, color())}
                            <Show when={r().item.badge !== undefined}>{text(String(r().item.badge), state().focused && props.focusTextColor ? props.focusTextColor : (props.mutedTextColor ?? props.textColor), Math.round(fontSize() * 0.8))}</Show>
                            <Show when={r().hasChildren}>{props.expandMark ? props.expandMark(r().expanded, color()) : text(r().expanded ? "–" : "+", color())}</Show>
                          </Box>
                        </>
                      )}
                    </Focusable>
                  );
                })()}
              </Match>
            </Switch>
          )}
        </For>
        {props.footer && <Box style={FIT}>{props.footer({ collapsed, onFocusChange: onWithin })}</Box>}
      </HostList>
    </Box>
  );
}

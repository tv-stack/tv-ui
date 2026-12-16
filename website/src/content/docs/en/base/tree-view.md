---
title: Tree View
description: An unstyled hierarchical tree with expand/collapse, single and multi-select, indentation, and trailing action slots.
group: Base
order: 52
---

`TreeView` renders a hierarchical tree built on `flattenTree` from `@tv-ui/core`. It supports branch expansion and collapse, single and multi-selection (including Ctrl/Cmd toggle and Shift range selection), depth indentation, optional trailing action buttons (such as visibility and lock toggles), and optional scroll bars while preserving row identity when items change.

## Import

```tsx
import { TreeView } from "@tv-ui/base";
// or opt-in subpath:
import { TreeView } from "@tv-ui/base/tree-view";
```

## Usage

<tv-preview name="base/tree-view/usage"></tv-preview>

```tsx
const [selected, setSelected] = createSignal("title");
<TreeView
  width={380}
  items={layers}
  value={selected()}
  onValueChange={setSelected}
  defaultExpanded={["scene"]}
  autofocus
/>;
```

### Trailing action slots

Pass `trailing` to render focusable action controls at the right end of each row (reachable with **Right** / **Left** or direct click):

<tv-preview name="base/tree-view/trailing"></tv-preview>

```tsx
<TreeView
  width={420}
  items={layers}
  defaultValue="bg"
  defaultExpanded={["scene"]}
  trailingWidth={72}
  autofocus
  trailing={(item) => (
    <Button label={`Toggle ${item.label}`} onPress={() => toggle(item.value)} />
  )}
/>;
```

## Props

Every [Box](/base/host#box) prop except `children`, `direction`, and `selected`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TreeViewItem[]` | — | Tree data (`value`, `label`, optional `icon`, `disabled`, `items`). |
| `selectionMode` | `"single" \| "multiple" \| "none"` | `"single"` | Selection behavior. |
| `value` | `string` | — | Controlled selected value in `"single"` mode. |
| `defaultValue` | `string` | — | Initial selected value in `"single"` mode. |
| `onValueChange` | `(value: string) => void` | — | Called when single selection changes. |
| `selected` | `readonly string[]` | — | Controlled selected values in `"multiple"` mode. |
| `defaultSelected` | `readonly string[]` | — | Initial selected values in `"multiple"` mode. |
| `onSelectedChange` | `(selected: string[]) => void` | — | Called with the next selected values array. |
| `expanded` | `readonly string[]` | — | Controlled expanded branch values. |
| `defaultExpanded` | `readonly string[]` | ancestors of initial selection | Initial expanded branch values. |
| `onExpandedChange` | `(expanded: string[]) => void` | — | Called when branches expand or collapse. |
| `indent` | `number` | `24` | Pixels indented per nesting level. |
| `rowHeight` | `number` | `fontSize * 1.8` | Height of each tree row. |
| `width` | `number` | `320` | Total width of the tree list. |
| `trailingWidth` | `number` | `64` | Width reserved for the `trailing` slot. |
| `itemStyle` | `StyleFor<TreeViewItemState>` | — | Style sheet or state function for each row. |
| `expandMark` | `(expanded: boolean, color) => Element` | a `+` or `–` glyph | Draws the mark of a row with children, open or closed. The styled Tree View draws a chevron icon. |
| `renderItem` | `(item: TreeViewItem, state: Accessor<TreeViewItemState>) => Element` | — | Custom row content renderer. |
| `trailing` | `(item: TreeViewItem, state: Accessor<TreeViewItemState>) => Element` | — | Optional trailing action controls per row. |
| `scrollBar` | `ScrollBarFeature \| null` | — | Opt-in scroll bar when `height` is set. |
| `autofocus` | `boolean` | `false` | Focuses the tree on mount. |

## States

| State | Look |
| --- | --- |
| Idle | Base keys of `itemStyle`. |
| `$focus` | Applied on the focused row. |
| `$pressed` | Applied on selected rows. |
| `$disabled` | Applied on disabled items. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | Move between visible rows. |
| **Right** | Expand a collapsed branch; move to its first child (or into `trailing` actions when present). |
| **Left** | Collapse an expanded branch, or jump to its parent row. |
| **OK** / Enter | Select the focused row. |
| **Space** | Toggle expand/collapse on a branch row. |
| **Home** / **End** | Jump to the first or last enabled row. |

## Mouse and pointer

With [`usePointer`](/base/pointer), clicking the disclosure glyph toggles expansion without changing selection; clicking the row selects it (`Ctrl`/`Cmd` toggles in `"multiple"` mode, `Shift` selects a range).

## Accessibility

Each row announces its label, nesting level, branch state, and selection state (e.g. `"Intro Scene, level 1, expanded, selected"`).

## Adapters

Works on every adapter. Pass `scrollBar()` with the adapter's `scroll` extension when scrolling a fixed `height`.

## Theme tokens

None. The styled [Tree View](/components/tree-view) reads the theme.

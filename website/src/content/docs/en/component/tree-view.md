---
title: Tree View
description: A themed hierarchical tree for layers, outlines, and files with multi-selection and trailing action slots.
group: Component
order: 72
---

`TreeView` draws a hierarchical outline of layers, tracks, or files with theme surface and selection fills, button-like focus fill (no scaling), indentation, and optional trailing action buttons. It is built on the base [Tree View](/base/tree-view).

## Import

```tsx
import { TreeView } from "@tv-ui/component";
// or opt-in subpath:
import { TreeView } from "@tv-ui/component/tree-view";
```

## Usage

<tv-preview name="component/tree-view/usage"></tv-preview>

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

### Multi-selection and trailing actions

Use `selectionMode="multiple"` with `trailing` for editor layer trees with lock or visibility toggles:

<tv-preview name="component/tree-view/multiAndTrailing"></tv-preview>

```tsx
<TreeView
  width={420}
  size="sm"
  items={layers}
  selectionMode="multiple"
  selected={selected()}
  onSelectedChange={setSelected}
  defaultExpanded={["scene"]}
  trailingWidth={84}
  autofocus
  trailing={(item) => (
    <Button size="sm" variant="ghost" onPress={() => toggleLock(item.value)}>
      {locked().includes(item.value) ? "Locked" : "Lock"}
    </Button>
  )}
/>;
```

## Props

Every [base Tree View](/base/tree-view) prop except the low-level row style and text color props, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Row typography and height density. |
| `focusStyle` | `"fill" \| "ring"` | `theme.focus.buttons` | Focus look for rows (`"fill"` by default). |

## States

| State | Look |
| --- | --- |
| Idle | Transparent row (or `colors.muted` when selected) inside `colors.surface` container. |
| `$hover` | Fill `colors.surface` (or `colors.secondary` when selected). |
| `$focus` | Fill `colors.focus` with `colors.focusForeground` text (`"fill"`), or outer `focusRing(theme)` (`"ring"`), `scale: focus.scale` (1). |
| `$disabled` | `alpha: 0.4`. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Up** / **Down** | Move between visible rows. |
| **Right** | Expand a branch, step into its first child, or move into `trailing` buttons. |
| **Left** | Collapse an expanded branch or return to its parent row. |
| **OK** / Enter | Select the focused row. |
| **Space** | Toggle expand/collapse on a branch. |
| **Home** / **End** | Jump to the first or last enabled row. |

## Mouse and pointer

With [`usePointer`](/base/pointer), click the disclosure mark to expand/collapse, click rows to select (`Ctrl`/`Cmd` toggles, `Shift` selects a range in `"multiple"` mode), and click trailing buttons directly.

## Accessibility

Announces `"<label>, level <N>, expanded/collapsed, selected"`.

## Adapters

Works on every adapter.

## Theme tokens

`colors.surface`, `colors.muted`, `colors.secondary`, `colors.foreground`, `colors.mutedForeground`, `colors.focus`, `colors.focusForeground`, `colors.ring`, `radius.sm`, `radius.md`, `spacing.xs`, `spacing.md`, `typography.sm`, `typography.md`, `typography.lg`, `focus.scale`, `focus.buttons`, `focus.ringWidth`, `focus.ringOffset`, `motion.duration`, `motion.easing`.

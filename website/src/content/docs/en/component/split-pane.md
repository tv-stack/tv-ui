---
title: Split Pane
description: A themed two-pane resizable split container with a grip divider and resize cursors.
group: Component
order: 69
---

`SplitPane` arranges two panels side by side or top to bottom with a themed divider and centered grip bar. Dragging with a mouse shows `col-resize` or `row-resize`; focusing the divider resizes with the arrow keys. It is built on the base [Split Pane](/base/split-pane).

## Import

```tsx
import { SplitPane } from "@tv-ui/component";
// or opt-in subpath:
import { SplitPane } from "@tv-ui/component/split-pane";
```

## Usage

<tv-preview name="component/split-pane/usage"></tv-preview>

```tsx
const [size, setSize] = createSignal(280);
<SplitPane
  width={760}
  height={260}
  size={size()}
  onSizeChange={setSize}
  minSize={140}
  maxSize={560}
  autofocus
  first={
    <Box width={760} height={260} padding={20} color={theme.colors.surface}>
      <Text>{`Layers (${size()}px)`}</Text>
    </Box>
  }
  second={
    <Box width={760} height={260} padding={20} color={theme.colors.muted}>
      <Text>Stage</Text>
    </Box>
  }
/>;
```

### Vertical split

Set `orientation="vertical"` to divide a workspace vertically (for example, a preview stage above a timeline):

<tv-preview name="component/split-pane/vertical"></tv-preview>

```tsx
<SplitPane
  orientation="vertical"
  width={720}
  height={320}
  defaultSize={170}
  minSize={90}
  minSecondSize={90}
  autofocus
  first={
    <Box width={720} height={320} padding={20} color={theme.colors.surface} />
  }
  second={
    <Box width={720} height={320} padding={20} color={theme.colors.muted} />
  }
/>;
```

## Props

Every [base Split Pane](/base/split-pane) prop except `handleStyle` and `handle`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `handleColor` | `Color` | `colors.border` | Divider fill at rest. |

## States

| State | Look |
| --- | --- |
| Idle | Fill `handleColor` (`colors.border`), grip in `colors.mutedForeground`. |
| `$hover` | Fill `colors.mutedForeground`. |
| `$focus` | Fill `colors.focus`, grip `colors.focusForeground`, `scale: focus.scale` (1). |
| `$pressed` | Fill `colors.ring`, grip `colors.focusForeground`. |
| `$disabled` | `alpha: 0.4`. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Left** / **Right** | Resize horizontal panes by `step` (`16` px). |
| **Up** / **Down** | Resize vertical panes by `step` (`16` px). |
| **Shift** + arrow, **Page Up** / **Page Down** | Resize by `largeStep` (`64` px). |
| **Home** / **End** | Jump to the minimum or maximum allowed size. |

## Mouse and pointer

With [`usePointer`](/base/pointer), hovering shows `col-resize` or `row-resize`, and dragging locks the resize cursor across the canvas until pointer release (with the adapter's `desktop` extension).

## Accessibility

Announces `"<label>, <N>%"` on focus and after each keyboard step.

## Adapters

Works on every adapter.

## Theme tokens

`colors.border`, `colors.mutedForeground`, `colors.focus`, `colors.focusForeground`, `colors.ring`, `spacing.xs`, `focus.scale`.

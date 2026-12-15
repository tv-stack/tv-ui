---
title: Split Pane
description: An unstyled two-pane resizable split container for pointer dragging and arrow-key resizing.
group: Base
order: 49
---

`SplitPane` divides a box into two clipped panes separated by a focusable divider. Dragging the divider with a pointer shows a `col-resize` or `row-resize` cursor and resizes both panes smoothly; focusing the divider resizes it with the arrow keys, Shift+arrows, Page Up / Page Down, Home, and End.

## Import

```tsx
import { SplitPane } from "@tv-ui/base";
// or opt-in subpath:
import { SplitPane } from "@tv-ui/base/split-pane";
```

## Usage

<tv-preview name="base/split-pane/usage"></tv-preview>

```tsx
const [size, setSize] = createSignal(260);
<SplitPane
  width={760}
  height={260}
  size={size()}
  onSizeChange={setSize}
  minSize={140}
  maxSize={560}
  handleSize={10}
  autofocus
  handleStyle={{
    color: "#3f3f46ff",
    $focus: { color: "#3b82f6ff" },
    $pressed: { color: "#3b82f6ff" },
  }}
  first={
    <Box width={760} height={260} padding={20}>
      <Text>{`Left pane (${size()}px)`}</Text>
    </Box>
  }
  second={
    <Box width={760} height={260} padding={20}>
      <Text>Right pane</Text>
    </Box>
  }
/>;
```

### Vertical split

Set `orientation="vertical"` to stack the panes top-to-bottom with a `row-resize` divider:

<tv-preview name="base/split-pane/vertical"></tv-preview>

```tsx
<SplitPane
  orientation="vertical"
  width={720}
  height={320}
  defaultSize={160}
  minSize={80}
  minSecondSize={80}
  handleSize={10}
  autofocus
  first={<Box width={720} height={320} />}
  second={<Box width={720} height={320} />}
/>;
```

## Props

Every [Box](/base/host#box) prop except `children` and `direction`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Pane axis (`col-resize` vs `row-resize`). Read once. |
| `size` | `number` | — | Controlled size of the first pane, in stage pixels. |
| `defaultSize` | `number` | half | Initial size of the first pane when uncontrolled. |
| `onSizeChange` | `(size: number) => void` | — | Called as the divider is dragged or stepped. |
| `minSize` | `number` | `0` | Minimum size of the first pane. |
| `maxSize` | `number` | `Infinity` | Maximum size of the first pane. |
| `minSecondSize` | `number` | `0` | Minimum size kept for the second pane. |
| `handleSize` | `number` | `8` | Thickness of the divider, in stage pixels. |
| `step` | `number` | `16` | Pixels moved per arrow key press. |
| `largeStep` | `number` | `64` | Pixels moved per Shift+arrow or Page Up / Page Down. |
| `disabled` | `boolean` | `false` | Disables resizing and dims the divider. |
| `label` | `string` | `"Resize pane"` | Accessible label prefix for the divider. |
| `first` | `Element` | — | Content of the first (left or top) pane. |
| `second` | `Element` | — | Content of the second (right or bottom) pane. |
| `handleStyle` | `BoxStyleSheet` | — | Style sheet for the divider focusable. |
| `handle` | `(state: SplitPaneHandleState) => Element` | — | Custom visual rendered inside the divider. |
| `autofocus` | `boolean` | `false` | Focuses the divider on mount. |

## States

| State | Look |
| --- | --- |
| Idle | Base keys of `handleStyle`. |
| `$hover` | Applied while the pointer hovers the divider. |
| `$focus` | Applied while the divider holds focus. |
| `$pressed` | Applied while the divider is being dragged. |
| `$disabled` | Applied when `disabled` is true. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **Left** / **Right** | Shrink or grow the first pane by `step` (`orientation="horizontal"`). |
| **Up** / **Down** | Shrink or grow the first pane by `step` (`orientation="vertical"`). |
| **Shift** + arrow, **Page Up** / **Page Down** | Resize by `largeStep`. |
| **Home** / **End** | Jump to `minSize` or the largest allowed size. |

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering the divider shows `col-resize` (horizontal) or `row-resize` (vertical). Pressing and dragging holds that cursor through `useCursor()` until release, with the adapter's `desktop` extension.

## Accessibility

The divider announces its label and percentage of the total size (e.g. `"Inspector splitter, 30%"`), and announces updated percentages on keyboard steps.

## Adapters

Works on every adapter. Uses optional `bounds` (from the `overlay` extension) when available to compute exact stage coordinates during fast pointer drags, falling back to local deltas without it.

## Theme tokens

None. The styled [Split Pane](/components/split-pane) reads the theme.

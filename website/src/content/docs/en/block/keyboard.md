---
title: OnScreenKeyboard
description: A grid of keys for typing with the remote.
group: Block
order: 50
---

`OnScreenKeyboard` is a grid of character keys with Space, Delete and Clear, for typing a search or a short name with the remote's arrows and Enter. It does not hold the text: it reports each key, and the app keeps the value. A hardware keyboard (or a remote with letter keys) types too while a key has focus.

## Import

```tsx
import { OnScreenKeyboard } from "@tv-ui/block/keyboard";
```

## Usage

<tv-preview name="block/keyboard/usage"></tv-preview>

```tsx
const [text, setText] = createSignal("");

<OnScreenKeyboard
  autofocus
  onInput={(c) => setText((t) => t + c)}
  onDelete={() => setText((t) => t.slice(0, -1))}
  onClear={() => setText("")}
/>;
```

For a search screen with results, use [SearchPanel](/blocks/search), which is built on it.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onInput` | `(char: string) => void` | required | A character key, or `" "` for Space. |
| `onDelete` | `() => void` | | The Delete key, and Backspace on a hardware keyboard. |
| `onClear` | `() => void` | | The Clear key. |
| `onBack` | `() => void` | | Back or Escape on any key. |
| `keys` | `string` | `a`–`z`, `0`–`9` | The characters, in order. |
| `columns` | `number` | `6` | Keys per row. |
| `keySize` | `number` | `72` | Size of a character key. |
| `hardwareTyping` | `boolean` | `true` | Typing on a hardware keyboard types too. |
| `autofocus` | `boolean` | `false` | |

## Focus and remote keys

- **Arrows** move in two dimensions; Up and Down keep the column.
- **Enter** types the focused key.
- On a hardware keyboard, a printable key types its character (lower case) and **Backspace** deletes.
- **Back / Escape** call `onBack`.
- New `keys` (another layout, upper case) relabel the keys in their places, so the focused key keeps the focus.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a key shows its hover look and a click focuses it and types it. Typing on a hardware keyboard works whatever has the pointer.

## Accessibility

Each key announces its character ("a"), or its name ("Space", "Delete", "Clear"). The value is the app's to announce, if it should be.

## Theme tokens

`colors.secondary` (keys), `surface`, `ring` (focus), `foreground`; `typography.md`; `spacing.xs`; `radius.sm`; `focus.ringWidth`.

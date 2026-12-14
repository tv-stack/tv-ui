---
title: Label
description: An unstyled text label with a required mark, secondary text, highlighted matches, masking and wrapping.
group: Base
order: 45
---

`Label` draws a short text: the name of a field with its required mark and a hint (`(optional)`), a title with the part a search matched highlighted, a balance hidden behind dots, or a description wrapped to a width and cut after a few lines.

## Import

```tsx
import { Label } from "@tv-ui/base";
```

## Usage

<tv-preview name="base/label/usage"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Label
    textColor="#fafafaff"
    secondaryColor="#a3a3a3ff"
    requiredColor="#ef4444ff"
    required
    secondary="(work or personal)"
  >
    Email
  </Label>
  <Label textColor="#fafafaff" highlight="exp" highlightBackground="#3b82f688">
    The Expanse: Expedition
  </Label>
  <Label textColor="#a3a3a3ff" width={600} maxLines={2} fontSize={26}>
    A marine biologist and her daughter follow a pod of humpback whales across
    the Pacific, over one long year at sea.
  </Label>
</Box>;
```

`highlight` marks every match, upper and lower case alike, as a search for `exp` shows here; with `highlightPrefix`, only a match at the very start of the text counts. `masked` replaces the text with `maskChar`, keeping its spaces.

## Props

Every [Box](/base/host#box) prop except `children`, `direction`, `justify` and `align`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | | The text. |
| `secondary` | `string` | | Text after it, in `secondaryColor`. |
| `required` | `boolean` | `false` | Adds `requiredMark` after the text. |
| `requiredMark` | `string` | `"*"` | The mark. |
| `highlight` | `string` | | Highlights every match of this. |
| `highlightPrefix` | `boolean` | `false` | Only a match at the start of the text counts. |
| `caseSensitive` | `boolean` | `false` | Matches case exactly. |
| `masked` | `boolean` | `false` | Hides the text behind `maskChar`. |
| `maskChar` | `string` | `"•"` | The mask's character. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Lines' alignment inside `width`. |
| `width` | `number` | | Wraps at this width. Without it, one line per `\n`. |
| `maxLines` | `number` | | With `width`, at most this many lines, the last cut short with `…` after every character that fits (never inside one). |
| `fontFamily` | `string` | | The font. |
| `fontSize` | `number` | `30` | The size. |
| `lineHeight` | `number` | `fontSize * 4 / 3` | Space from one line to the next. |
| `textColor` | `Color` | | The text's color. |
| `secondaryColor` | `Color` | | The secondary text's color. |
| `requiredColor` | `Color` | | The mark's color. |
| `highlightColor` | `Color` | `textColor` | The highlighted text's color. |
| `highlightBackground` | `Color` | | A fill behind highlighted text. |

`highlightRuns(text, query, options)` and `maskText(text, char)` from `@tv-ui/core` give the same pieces for a text of your own.

## Focus and remote keys

None: a label is not focusable.

## Mouse and pointer

None of its own.

## Accessibility

A label is drawn, not announced. Give the control it names the same words in its `label`, and add `", required"` for a required field. Never put a masked value in a label.

## Adapters

Built from boxes and text, measured with `useMeasureText()`: it works under every adapter.

## Theme tokens

None. The styled [Label](/components/label) reads the theme.

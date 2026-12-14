---
title: Label
description: Text for forms, captions and lists, with secondary text, highlights, masking and wrapping.
group: Component
order: 65
---

`Label` is text in the theme's type: a form field's name with `(optional)` or a required `*`, a caption, a search result with what matched highlighted, a balance hidden behind dots, a synopsis cut to two lines. It is built on the base [Label](/base/label).

A label is text, not a control: it takes no focus and is not announced. A control's own `label` prop is what the announcer reads.

## Import

```tsx
import { Label } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/label/usage"></tv-preview>

```tsx
<Label>This is a label</Label>;
```

### Secondary text and required fields

`secondary` adds a note after the text in `colors.mutedForeground`; `required` adds a `*` in `colors.destructive` (`requiredMark` changes it):

<tv-preview name="component/label/secondary"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Label secondary="(optional)">Company address</Label>
  <Label required>Email address</Label>
  <Label required secondary="(minimum 8 characters)">
    Password
  </Label>
</Box>;
```

### Sizes and muted text

`size` picks the theme's `sm`, `md` (the default) or `lg` type; `muted` draws the text in `colors.mutedForeground`:

<tv-preview name="component/label/sizes"></tv-preview>

```tsx
<Box direction="column" gap={16}>
  <Label size="lg">Large: a screen title</Label>
  <Label>Medium: the default</Label>
  <Label size="sm">Small: a caption</Label>
  <Label size="sm" muted>
    Small and muted: a hint
  </Label>
</Box>;
```

`textColor`, `secondaryColor` and `requiredColor` set any colors.

### Alignment

With a `width`, `align` places each line at the start, the center or the end:

<tv-preview name="component/label/align"></tv-preview>

```tsx
<Box direction="column" gap={8} width={752} padding={16}>
  <Label width={720}>Aligned to the start</Label>
  <Label width={720} align="center">
    Centered
  </Label>
  <Label width={720} align="end">
    Aligned to the end
  </Label>
</Box>;
```

### Wrapping and a line limit

With a `width`, the text wraps at spaces. `maxLines` keeps that many lines and ends the last one with `…`, after every character that fits, so no gap is left before it: a synopsis on a card:

<tv-preview name="component/label/wrap"></tv-preview>

```tsx
<Box direction="row" gap={64}>
  <Label width={560}>{synopsis}</Label>
  <Label width={560} maxLines={2} muted>
    {synopsis}
  </Label>
</Box>;
```

Without a `width`, a label is one line per `\n`.

### Search highlights

`highlight` marks every match of a query, upper or lower case alike, on a tint of the ring color: the results of a search show what matched. Type in the field:

<tv-preview name="component/label/highlight"></tv-preview>

```tsx
const [query, setQuery] = createSignal("exp");

<Box direction="column" gap={32}>
  <Input label="Search" value={query()} onValueChange={setQuery} width={560} />
  <Box direction="column" gap={12}>
    <For each={results}>{(r) => <Label highlight={query()}>{r}</Label>}</For>
  </Box>
</Box>;
```

`highlightPrefix` only marks a match at the very start; `caseSensitive` matches case exactly:

<tv-preview name="component/label/prefix"></tv-preview>

```tsx
<Box direction="column" gap={12}>
  <Label highlight="Space" highlightPrefix>
    Space Explorers
  </Label>
  <Label highlight="Space" highlightPrefix>
    Lost in Space
  </Label>
</Box>;
```

### Masked

`masked` hides the text behind dots (`maskChar` changes them), keeping its spaces and the secondary text, for a balance or an account number on a shared screen:

<tv-preview name="component/label/masked"></tv-preview>

```tsx
const [hidden, setHidden] = createSignal(true);

<Box direction="row" gap={32} align="center">
  <Box direction="column" gap={8} width={360}>
    <Label size="sm" muted>
      Gift card balance
    </Label>
    <Label size="lg" masked={hidden()} secondary="USD">
      9,182.50
    </Label>
  </Box>
  <Focusable
    label={hidden() ? "Show balance" : "Hide balance"}
    onPress={() => setHidden(!hidden())}
    style={iconButton}
  >
    <Icon icon={hidden() ? eye : eyeOff} />
  </Focusable>
</Box>;
```

### Status text

A label in a status color says how something went:

<tv-preview name="component/label/status"></tv-preview>

```tsx
<Box direction="column" gap={12}>
  <Label textColor="#16a34aff">Connected to Wi-Fi</Label>
  <Label textColor="#f59e0bff">Update available</Label>
  <Label textColor={theme.colors.destructive}>Sign-in failed</Label>
</Box>;
```

Labels take any language the app's font has: highlights and wrapping work by character, so Vietnamese (`Phim hành động`), Chinese or emoji are matched and cut whole.

## Props

Every [base Label](/base/label) prop, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string` | required | The text. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | The theme's type size. |
| `muted` | `boolean` | `false` | The text in `colors.mutedForeground`. |
| `secondary` | `string` | | A note after the text, in `colors.mutedForeground`. |
| `required` | `boolean` | `false` | A mark after the text, in `colors.destructive`. |
| `requiredMark` | `string` | `"*"` | The required mark. |
| `highlight` | `string` | | Marks every match of it. |
| `highlightPrefix` | `boolean` | `false` | Only a match at the start. |
| `caseSensitive` | `boolean` | `false` | Matches case exactly. |
| `masked` | `boolean` | `false` | Hides the text behind `maskChar`. |
| `maskChar` | `string` | `"•"` | What hides each character. |
| `width` | `number` | | Wraps at this width; `align` places lines in it. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Each line's place in `width`. |
| `maxLines` | `number` | | With `width`: the last line kept ends with `…`. |
| `textColor`, `secondaryColor`, `requiredColor` | `Color` | from the theme | Any colors. |
| `highlightColor`, `highlightBackground` | `Color` | foreground, ring at 45% | The highlighted text and the fill behind it. |

## Focus and remote keys

A label takes no focus and handles no keys.

## Mouse and pointer

A label takes no pointer input.

## Accessibility

A label is drawn, not announced: on a TV the announcer reads the focused control. Give each control a `label` with the same words as the text beside it (the styled [Input](/components/input) draws and announces its own label). Never put a masked value in a control's label: announce `"Balance hidden"` instead.

## Adapters

Works on every adapter: text, boxes and the adapter's measurement of text, which decides where lines wrap.

## Theme tokens

`colors.foreground`, `mutedForeground`, `destructive`, `ring` (highlight, at 45%); `typography.fontFamily`, `sm`, `md`, `lg`.

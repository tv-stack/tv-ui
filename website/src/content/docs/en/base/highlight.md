---
title: Highlight
description: Unstyled text annotations in seven styles — highlight, circle, box, bracket, crossed-off, strike-through and underline.
group: Base
order: 54
---

`Highlight` draws an unstyled annotation around or over plain text or any element, in seven styles: `"highlight"`, `"circle"`, `"box"`, `"bracket"`, `"crossed-off"`, `"strike-through"` and `"underline"`. Plain text is measured with the adapter's `measureText` (wrapping when `width` is set); element children are measured from `onLayout`. Draw-in animation runs on the shared frame clock, unsubscribes once finished, and skips immediately when `animated={false}` or reduced motion is active.

## Import

```tsx
import { Highlight } from "@tv-ui/base";
```

## Usage

<tv-preview name="base/highlight/usage"></tv-preview>

```tsx
<Highlight
  type="highlight"
  color="#3b82f655"
  textColor="#fafafaff"
  radius={6}
>
  Highlight
</Highlight>
<Highlight type="circle" color="#f59e0bff" textColor="#fafafaff">
  Circle
</Highlight>
<Highlight type="box" color="#3b82f6ff" textColor="#fafafaff" radius={6}>
  Box
</Highlight>
<Highlight type="bracket" color="#16a34aff" textColor="#fafafaff">
  Bracket
</Highlight>
<Highlight type="crossed-off" color="#dc2626ff" textColor="#fafafaff">
  Crossed-off
</Highlight>
<Highlight type="strike-through" color="#dc2626ff" textColor="#fafafaff">
  Strike-through
</Highlight>
<Highlight type="underline" color="#3b82f6ff" textColor="#fafafaff">
  Underline
</Highlight>
```

### Custom padding, strokes and elements

`children` can also be any element: `Highlight` measures its laid-out box through `onLayout` and draws the annotation around it.

<tv-preview name="base/highlight/options"></tv-preview>

```tsx
<Highlight
  type="bracket"
  brackets="left"
  color="#3b82f6ff"
  strokeWidth={4}
  padding={[6, 14]}
  animated={false}
>
  Left bracket
</Highlight>
<Highlight
  type="underline"
  color="#f59e0bff"
  strokeWidth={5}
  animated={false}
>
  Thick underline
</Highlight>
<Highlight
  type="box"
  color="#3b82f6ff"
  radius={8}
  padding={[6, 12]}
  animated={false}
>
  <Box direction="row" align="center" gap={8}>
    <Box width={12} height={12} radius={6} color="#16a34aff" />
    <Text fontSize={30} lineHeight={40}>
      Custom child
    </Text>
  </Box>
</Highlight>
```

## Props

Every [Box](/base/host#box) prop except `children`, `color`, `padding`, `radius`, `direction`, `justify` and `align`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `children` | `string \| Element` | required | Plain text or a custom element to annotate. |
| `type` | `"highlight" \| "circle" \| "box" \| "bracket" \| "crossed-off" \| "strike-through" \| "underline"` | `"highlight"` | Which annotation to draw. |
| `brackets` | `"left" \| "right" \| "both"` | `"both"` | Sides drawn when `type="bracket"`. |
| `color` | `Color` | `"#ffffff44"` for `"highlight"`, else `"#ffffffff"` | Marker fill or stroke color. |
| `strokeWidth` | `number` | `3` | Stroke thickness in stage pixels for stroke types. |
| `padding` | `number \| [v, h] \| [t, r, b, l]` | by `type` | Space around the annotated content. |
| `radius` | `number` | `0` | Corner radius for `"highlight"` fill and `"box"` outline. |
| `active` | `boolean` | `true` | Shows or hides the annotation. |
| `animated` | `boolean` | `true` | Animates draw-in on activation; `false` draws at once. |
| `duration` | `number` | `400` | Draw-in duration, in milliseconds. |
| `delay` | `number` | `0` | Wait before draw-in starts, in milliseconds. |
| `easing` | `Easing` | `"ease-out"` | Easing curve for the draw-in. |
| `textColor` | `Color` | the adapter's | Text color when `children` is plain text. |
| `fontFamily`, `fontSize`, `lineHeight` | `string`, `number`, `number` | `30`, `Math.round(fontSize * 4 / 3)` | Font settings when `children` is plain text. |
| `maxLines` | `number` | | With `width` and plain text, caps wrapped lines. |

## States

| State | Look |
| --- | --- |
| `active` | Draws the annotation from progress 0 to 1 over `duration` after `delay`, then holds still. |
| `active={false}` | Renders only the content with no annotation and no frame listener. |
| reduced motion, `animated={false}` | Draws the complete annotation immediately with no frame listener. |

## Focus and remote keys

A highlight takes no focus and handles no keys.

## Mouse and pointer

No pointer handling: hover and clicks pass through.

## Accessibility

- Do not rely on color or mark shape alone to convey meaning; keep the text itself clear.
- Respects reduced motion (through the adapter's `reducedMotion` or the theme's `motion.reduced`).

## Adapters

Works on every adapter: boxes, text, clips, `measureText`, `onLayout`, and the shared loop clock. `"circle"` and `"crossed-off"` use `HostImage` with `svg` (the adapter's `image` extension) for crisp DPR-aware strokes, and fall back to plain boxes when the adapter has no images.

## Theme tokens

None. The [styled Highlight](/components/highlight) reads colors, typography, radius and motion from the theme.

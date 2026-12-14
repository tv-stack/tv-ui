---
title: Skeleton
description: Styled loading placeholders for text, posters, avatars and rows that load.
group: Component
order: 28
---

`Skeleton` is a styled loading placeholder in the theme's secondary color: a block, a circle or a line of text that pulses (or shimmers) until the content arrives. `SkeletonText` is a paragraph of lines. Both are built on the base [Skeleton](/base/skeleton).

The color is `skeletonColor(theme)` (from `@tv-ui/component`): every loading placeholder in the kit uses it, so an [Image](/components/image) and a [Card](/blocks/card#loading) show the same color while their pictures load, and the [loading state](/blocks/states) draws its rows in it. Use it for a placeholder of your own.

## Import

```tsx
import { Skeleton, SkeletonText } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/skeleton/usage"></tv-preview>

```tsx
<Skeleton width={480} height={270} />;
```

### Shapes

`rect` (default) has the theme's corners; `circle` is an avatar whose `width` is its diameter; `text` is one line as tall as the type `size` it stands for:

<tv-preview name="component/skeleton/shapes"></tv-preview>

```tsx
<Skeleton shape="circle" width={120} />
<Skeleton width={320} height={180} />
<Skeleton shape="text" width={360} />
```

### Text

`SkeletonText` spaces its lines like the type size, the last one at 60% of the width:

<tv-preview name="component/skeleton/text"></tv-preview>

```tsx
<SkeletonText lines={4} width={800} />;
```

### A card

On a surface, `variant="subtle"` halves the fill:

<tv-preview name="component/skeleton/card"></tv-preview>

```tsx
<Box
  direction="row"
  gap={32}
  align="center"
  padding={32}
  radius={20}
  color="#171717ff"
>
  <Skeleton shape="circle" width={120} variant="subtle" />
  <Box direction="column" gap={16}>
    <Skeleton shape="text" size="lg" width={420} variant="subtle" />
    <SkeletonText lines={2} size="sm" width={520} variant="subtle" />
  </Box>
</Box>;
```

### Shimmer

<tv-preview name="component/skeleton/shimmer"></tv-preview>

```tsx
<Skeleton animation="shimmer" width={320} height={180} />;
```

### A rail the remote can move along

`focusable` placeholders take focus with the theme's ring, so the user can move along the row before the posters load. The poster that replaces the focused placeholder takes the focus over:

<tv-preview name="component/skeleton/rail"></tv-preview>

```tsx
<List gap={32}>
  <For each={titles}>
    {(title, i) => (
      <Show
        when={loaded()}
        fallback={
          <Skeleton
            focusable
            label={`Loading ${title}`}
            width={240}
            height={135}
            onFocusChange={(on) => on && setFocused(i())}
          />
        }
      >
        <Button autofocus={focused() === i()} variant="secondary" width={240}>
          {title}
        </Button>
      </Show>
    )}
  </For>
</List>;
```

### From placeholder to content

Give the placeholder the size of the content, so nothing moves when it arrives:

<tv-preview name="component/skeleton/loaded"></tv-preview>

```tsx
<Show when={synopsis()} fallback={<SkeletonText lines={3} width={800} />}>
  <Text fontSize={30} lineHeight={40} width={800}>
    {synopsis()}
  </Text>
</Show>;
```

## Props

### `Skeleton`

Every [base Skeleton](/base/skeleton#props) prop except `color`, `highlight` and `style`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `shape` | `"rect" \| "circle" \| "text"` | `"rect"` | A block with `radius.md` corners, a circle (height = `width`), or a line `typography[size].fontSize` tall with `radius.sm` corners. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | The type size a `text` line stands for. |
| `variant` | `"default" \| "subtle"` | `"default"` | `subtle` fills at half strength, for a surface. |
| `animation` | `"pulse" \| "shimmer" \| "none"` | `"pulse"` | See the [base Skeleton](/base/skeleton#animations). |
| `focusable` | `boolean` | `false` | Takes focus, with the ring. |
| `label` | `string` | `"Loading"` | With `focusable`, what is announced. |
| `width`, `height` | `number` | | The placeholder's size. |

### `SkeletonText`

Every `Skeleton` prop except `shape`, `height`, `children` and `focusable`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `lines` | `number` | `3` | How many lines. |
| `width` | `number` | `640` | Width of every line. |
| `lastLine` | `number` | `0.6` | Width of the last line, as a share of `width`. |

## States

| State | Look |
| --- | --- |
| pulse | `colors.secondary`, opacity from 100% to 50% and back every 2 seconds. |
| shimmer | A band of `colors.foreground` at 8% crosses the block. |
| `$focus` (with `focusable`) | A `focus.ringWidth` ring in `colors.ring`. No scale: the size stays the same, so nothing around it moves. A theme with `focus.scale` above 1 makes it grow ([Theme](/components/theme)). |
| reduced motion | A shimmer pulses instead. |

## Focus and remote keys

- Placeholders take no focus unless `focusable`. Then they are focus targets in their [List](/components/list): the arrows move along them; Enter does nothing unless you pass `onPress`.
- When the content arrives, give the item in the focused placeholder's place `autofocus`.

## Mouse and pointer

With [`usePointer`](/base/pointer), hovering a focusable placeholder shows the hover look; a click focuses it. Other placeholders ignore the pointer.

## Accessibility

A focusable placeholder is announced as its `label`: name the item (`"Loading Dune"`). Announce that a whole screen has loaded with `useAnnounce()` rather than per placeholder. The pulse is kept while motion is reduced; the shimmer becomes a pulse.

## Adapters

Works on every adapter. Under `@tv-ui/adapter-solidtv`, the rounded corners and the focus ring draw through @solidtv/solid's default shaders (`registerDefaultShaders`).

## Theme tokens

`colors.secondary`, `foreground` (the shimmer band), `ring`; `radius.sm`, `md`, `full`; `typography.sm`, `md`, `lg` (the `text` shape and `SkeletonText` spacing); `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`, `motion.reduced`.

---
title: ContentRail
description: A titled horizontal row of cards that scrolls with the focus.
group: Block
order: 41
---

`ContentRail` is the row of posters or thumbnails under a heading that makes up most OTT home screens: "Trending now", "New episodes", "Because you watched…". Left and Right move between cards and the row scrolls to keep the focused card in view; rails stacked in a vertical `List` move with Up and Down.

## Import

```tsx
import { ContentRail } from "@tv-ui/block/rail";
```

## Usage

<tv-preview name="block/rail/usage"></tv-preview>

```tsx
<List orientation="vertical" autofocus gap={40}>
  <ContentRail
    title="Trending now"
    items={trending}
    onSelect={(item) => navigate(`/title/${item.id}`)}
  />
  <ContentRail
    title="New episodes"
    variant="landscape"
    cardWidth={320}
    items={episodes}
  />
</List>;
```

Use `onFocusItem` to follow the focus, for example to show the focused title in a [HeroBanner](/blocks/hero) above the rails:

```tsx
<ContentRail items={items} onFocusItem={(item) => setFeatured(item)} />;
```

## Props

`ContentRail` takes the [List](/components/list) props except `children`, `orientation` and `height` (`autofocus`, `selected`, `wrap`, `scroll`, `gap`, `onSelectedChange`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly T[]` (`T extends CardItem`) | required | The cards. |
| `title` | `string` | | Heading above the row. |
| `variant` | `"poster" \| "landscape"` | `"poster"` | Card shape. |
| `cardWidth` | `number` | the variant's | Artwork width of each card. |
| `showText` | `boolean` | the variant's | Titles under the cards. |
| `onSelect` | `(item: T, index: number) => void` | | Enter on a card. |
| `onFocusItem` | `(item: T, index: number) => void` | | A card received focus. |
| `renderItem` | `(item: T, index: Accessor<number>) => Element` | | Draws each item instead of a `Card`; set `height` with it. Called once per `id`: an item that comes back with the same `id` keeps what it drew. |
| `height` | `number` | the card's height | Height of the row of cards. |
| `width` | `number` | | Width of the block. The row itself has no width: it scrolls against the screen's edge, or a clipping parent's. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | Pixel scrolling for the pointer, from [`@tv-ui/component/scroll-bar`](/components/scroll-bar): `scrollBar()` takes the wheel and draws no bar; `scrollBar({ horizontal: true })` also draws one under the cards, as wide as `width`. Without it, the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar); without that, none. |

## Variants

`variant="poster"` (2:3 artwork, title on the placeholder) and `variant="landscape"` (16:9 artwork, title and subtitle below); see [Card](/blocks/card).

## Focus and remote keys

- **Left / Right** move between cards; disabled cards are skipped. With `wrap`, the ends wrap around.
- **Up / Down** leave the rail for the next one when the rails sit in a vertical `List`. Each rail remembers its own selected card.
- **Enter** calls `onSelect` with the focused card.
- **New items keep the focus.** The rail keeps one card per item `id`: when `items` changes (a next page appended, the list fetched again as new objects, items put in front), the cards whose `id` is still there stay, so the focused card keeps the focus.
- The row scrolls (`scroll="auto"`) to keep the focused card in view. At its end, the last card keeps as much space before the screen's right edge as the rail keeps at its left: a rail at `x={64}` ends 64 pixels before the edge, by keys, the wheel, a drag or the bar alike (see [List](/base/list)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a card shows its hover look and a click focuses it and calls `onSelect`; the arrows go on from the focused card. The vertical wheel steps between rails as Up and Down would; the horizontal wheel (a trackpad swipe) scrolls the row as Left and Right. The rail adds no pointer code of its own.

With a `scrollBar`, a sideways swipe (or Shift with the wheel) scrolls the row by pixels instead of card by card. A row draws no bar by default; with `scrollBar({ horizontal: true })`, a bar under the cards shows while the pointer is in use: drag its thumb or click its track to scroll the row. An arrow after that moves on from the focused card even when the row scrolled it away, and the card it lands on scrolls into view; **OK** on a card out of view brings it back into view first.

```tsx
import { scrollBar } from "@tv-ui/component/scroll-bar";

<ContentRail
  title="Trending now"
  width={1856}
  items={items}
  scrollBar={scrollBar({ horizontal: true })}
/>;
```

## Accessibility

The heading is drawn text; each card announces its own label ([Card](/blocks/card#accessibility)).

## Theme tokens

`typography.md` (heading), `spacing.xs` (heading gap), `spacing.md` (gap between cards, from the styled List), and the [Card](/blocks/card#theme-tokens) tokens.

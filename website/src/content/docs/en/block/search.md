---
title: SearchPanel
description: "A search screen: query, on-screen keyboard and a grid of results."
group: Block
order: 51
---

`SearchPanel` is a whole search screen: the query in a field above an [OnScreenKeyboard](/blocks/keyboard), and the results in a [CardGrid](/blocks/grid) beside it. The app owns the query and the results, so it can search locally or call a service, and debounce as it likes.

## Import

```tsx
import { SearchPanel } from "@tv-ui/block/search";
```

## Usage

<tv-preview name="block/search/usage"></tv-preview>

```tsx
const [query, setQuery] = createSignal("");
const results = createMemo(() =>
  catalog.filter((t) => t.title.toLowerCase().includes(query())),
);

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

Without a query, show something useful in `results` (popular titles): the heading then reads "Popular".

## Keyboard layouts

By default the keyboard is a to z and 0 to 9, six to a row, with Space, Delete and Clear. To type with the [Keyboard](/components/keyboard)'s layouts instead, give `keyboard` a `searchKeyboard(layouts)` from `@tv-ui/block/search/keyboard`: the first layout shows, and its layout keys (`?123`, `ABC`) switch between them. An app in Vietnamese passes `vietnameseLayout`: type a word, then its tone (`v`, `i`, `ê`, `t`, then the nặng key gives `việt`).

```tsx
import { symbolsLayout, symbolsMoreLayout } from "@tv-ui/component";
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
import { SearchPanel } from "@tv-ui/block/search";
import { searchKeyboard } from "@tv-ui/block/search/keyboard";

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  keyboard={searchKeyboard([
    vietnameseLayout,
    symbolsLayout,
    symbolsMoreLayout,
  ])}
/>;
```

Both are opt-in: an app that keeps the default keyboard ships neither the Keyboard nor any layout. The keyboard is as wide as the layouts' widest row, with the default's key size, and the results take the rest of the width. Back calls `onBack` and a hardware keyboard types, as on the default keyboard.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `query` | `string` | required | The text typed so far. |
| `onQueryChange` | `(query: string) => void` | required | The keyboard changed the query. |
| `results` | `readonly T[]` (`T extends CardItem`) | required | |
| `onSelect` | `(item: T, index: number) => void` | | Enter on a result. |
| `placeholder` | `string` | `"Search titles"` | Shown while the query is empty. |
| `resultsTitle` | `string` | `Results for "…"` or `"Popular"` | Heading over the results. |
| `empty` | `Element` | a "No results" line | Shown when there are no results. |
| `keyboard` | `SearchKeyboard` | a to z, 0 to 9 | Another keyboard: `searchKeyboard(layouts)` from `@tv-ui/block/search/keyboard`, which types with the [Keyboard](/components/keyboard)'s layouts. Read once. |
| `onBack` | `() => void` | | Back or Escape on the keyboard. |
| `variant` | `"poster" \| "landscape"` | `"poster"` | Result card shape. |
| `columns` | `number` | `4` | Results per row. |
| `cardWidth` | `number` | `200` or `320` | |
| `showText` | `boolean` | `true` | Titles under the result cards. |
| `titleMarquee` | `TitleMarquee` | none | Moves a result's title too long for its card sideways while the card is focused or hovered: `titleMarquee()` from `@tv-ui/block/card/marquee`, see [Card](/blocks/card#title-marquee). |
| `autofocus` | `boolean` | `true` | The keyboard takes focus on mount. |
| `width` | `number` | the stage's width less 128 | `useViewport()` less the theme's `spacing.xl` on each side: 1792 on a TV. |
| `height` | `number` | `952` | |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | A scroll bar along the results' right edge, for the pointer and the finger: `scrollBar()` from [`@tv-ui/component/scroll-bar`](/components/scroll-bar). Without it, the default bar of the nearest [`ScrollBarProvider`](/components/scroll-bar); without that, none. |

## States

- **Empty query**: the placeholder in `colors.mutedForeground`.
- **Typing**: the query with a caret.
- **No results**: `empty`, or "No results for "…"".

## Focus and remote keys

- The keyboard starts with the focus ([keys](/blocks/keyboard#focus-and-remote-keys)).
- **Right** from the keyboard's last column goes to the results; **Left** from their first column comes back.
- In the results, the [grid's keys](/blocks/grid#focus-and-remote-keys) apply; **Enter** calls `onSelect`.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, the keys and the result cards take the pointer: hover marks one, a click focuses it and types or calls `onSelect`. With a scroll bar (its own or the app's default), the results scroll by the wheel, the bar, a drag and a swipe without moving the focus. The results fill their width: the space after the last column is the gap the grid keeps before it.

## Accessibility

Keys and results announce themselves. Announce the result count after a search with [`useAnnounce`](/base/host) when it helps.

## Theme tokens

`colors.surface` and `border` (field), `foreground`, `mutedForeground`; `typography.lg` (query), `md`; `spacing.sm`, `md`, `xl`; `radius.md`; and the [keyboard](/blocks/keyboard#theme-tokens) and [grid](/blocks/grid#theme-tokens) tokens.

---
title: NavLayout
description: A screen's frame with its menu at the top or on the left.
group: Block
order: 46.5
---

`NavLayout` is the frame of a screen with a menu: the page's rows with a [TopNav](/blocks/top-nav) above them, or a [SideNav](/blocks/side-nav) beside them. One prop, `position`, moves the menu, so an app can let its users choose (a setting kept in the browser's storage) and every screen follows.

## Import

```tsx
import { NavLayout, navPageWidth } from "@tv-ui/block/nav-layout";
```

## Usage

<tv-preview name="block/nav-layout/usage"></tv-preview>

```tsx
<NavLayout
  position={position()}
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
    { id: "search", label: "Search" },
  ]}
  active="home"
  onActivate={showSection}
  start={<Wordmark />}
  end={<Button label="Settings">Settings</Button>}
>
  <HeroBanner autofocus {...hero} />
  <ContentRail title="Popular" items={popular} x={64} />
</NavLayout>;
```

At the top, the bar is the page's first row and scrolls away with it. On the left, the menu stays and the page scrolls in its own column, `navPageWidth("left", stage.width)` wide (the stage's width less the collapsed menu, 112). Give the page's rows that width:

```tsx
const width = navPageWidth(position(), stage.width);
<HeroBanner width={width} {...hero} />;
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `position` | `"top" \| "left"` | `"top"` | Where the menu sits. |
| `items` | `readonly NavItem[]` | required | `{ id, label, icon?, disabled? }` per item. A `NavIcon` `icon` (`(p) => <Icon icon={search} color={p.color} size={p.size} />`) draws a vector icon before the label at the top and in the glyph's place on the left, on every device whatever its fonts. |
| `active` | `string` | | The current section. |
| `onActivate` | `(id: string) => void` | | Enter on an item. |
| `start` | `Element` | | A wordmark: before the tabs at the top, above the items on the left. |
| `end` | `Element` | | Focusables after the items (a settings button): at the end of the bar, or apart under the items. |
| `navRef` | `(node: HostNode) => void` | | The menu's list, to tell whether the focus is in the menu. |
| `gap` | `number` | `spacing.md` | Space between the page's rows. |
| `scrollBar` | `ScrollBarFeature` | the app's default bar | The page's scroll bar, for the pointer. |
| `scrollMargin` | `number \| { start?: number; end?: number }` | | The room the page keeps above (`start`) and below (`end`) the focused row as the remote scrolls it: a peek of the next row, room for a rail's title. Needs the adapter's `scrollMargin` extension. See [Scroll margins](/base/list#scroll-margins). |
| `children` | `Element` | | The page's rows. |
| `first` | `(bar: Element \| undefined) => Element` | | The page's first row, handed the bar to draw over itself: a [HeroBanner](/blocks/hero)'s `header`, so its picture runs up under the menu. On the left the menu is not in the page, and it is handed `undefined`. |

`navPageWidth(position, width)` returns the page's width beside a menu at `position` on a stage `width` wide.

## Focus and remote keys

- **Top**: Up from the first row goes to the bar, Down from the bar comes back; Left and Right move along the tabs and on to `end`.
- **Left**: Left from the content's first column opens the menu (it widens to show the labels and pushes the page aside), Right goes back to the content; Up and Down move along the items and on to `end`, which keeps the menu open.
- The page scrolls with the focus and ends with the screen's side inset (`spacing.xl`) below its last row. With `scrollMargin` the focused row stops that far from the screen's top and bottom: `scrollMargin={{ start: 96, end: 160 }}` keeps the row above's last line and a peek of the row below in view.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, the menu's items and the page's rows take hover and clicks as they do alone; the wheel and the app's default scroll bar scroll the page.

## Accessibility

The menu's items announce their label, and the current one adds "current", in both positions.

## Theme tokens

Those of [TopNav](/blocks/top-nav) and [SideNav](/blocks/side-nav), plus `spacing.md` and `spacing.xl`.

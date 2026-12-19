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
| `rail` | `NavRailFeature` | | On the left, a rail that opens over the page: `navRail()`. See [Rail over the page](#rail-over-the-page). |
| `children` | `Element` | | The page's rows. |
| `first` | `(bar: Element \| undefined) => Element` | | The page's first row, handed the bar to draw over itself: a [HeroBanner](/blocks/hero)'s `header`, so its picture runs up under the menu. On the left the menu is not in the page, and it is handed `undefined`. |

`navPageWidth(position, width)` returns the page's width beside a menu at `position` on a stage `width` wide.

## Rail over the page

`rail={navRail()}` (from `@tv-ui/block/nav-layout/rail`, opt-in: a layout without it carries none of its code) draws the menu on the left as a rail that opens over the page instead of pushing it aside.

<tv-preview name="block/nav-layout/railUsage"></tv-preview>

```tsx
import { NavRailButton, navRail } from "@tv-ui/block/nav-layout/rail";

const rail = navRail({
  expandLabel: "Expand menu",
  collapseLabel: "Collapse menu",
});

<NavLayout
  position="left"
  rail={rail}
  items={[
    { id: "home", label: "Home", icon: HomeIcon },
    { id: "search", label: "Search", icon: SearchIcon },
  ]}
  active="home"
  onActivate={showSection}
  start={<LogoMark />}
  end={
    <NavRailButton
      icon={SettingsIcon}
      label="Settings"
      onPress={openSettings}
    />
  }
>
  <ContentRail autofocus title="Popular" items={popular} x={64} />
</NavLayout>;
```

- **Collapsed** (the default): a column `SIDE_NAV_WIDTH` (112) wide in `colors.surface` with the items' icons (give every item an `icon`; without one its label's first letter shows), `start` (a logo mark) centered above them, the block of both centered top to bottom, and a toggle (a chevron) at the bottom. The page sits beside it, `navPageWidth("left", width)` wide, as without a rail.
- **Open**: the rail grows to `openWidth` (360) over the page, which does not move, and shows each item's label beside its icon; a scrim (`colors.overlay`) dims the page. Its width, the labels and the scrim follow `motion` (at once under reduced motion).
- It is open while the focus is in it. Left from the page's first column, or a click or a tap on the toggle, opens it on the current section's item. Right, Back (Escape), OK on the toggle, or a click or a tap on the scrim give the focus back to the page where it was, and close it; the press on the scrim presses nothing behind it. Choosing an item closes it: the current section gives the focus back to the page, another leaves it for the screen that section shows (its own `autofocus`).
- The items are button-like rows: the current one in `colors.secondary`, the focused one in the theme's focus fill (no ring, no scale), the hover tint and the press fade under the pointer. `NavRailButton` draws a row of the same look for `end` (a settings button); it follows the rail it is in.
- Needs the adapter's `focusScope` extension (`@tv-ui/app`'s starts turn it on): the page and the rail are each a `FocusScope`, which hear the keys their content does not take.
- **Frosted**: `navRail({ backdrop: Backdrop })`, with [Backdrop](/components/backdrop) from `@tv-ui/component/backdrop` and the adapter's `backdrop` extension, draws the rail as a blur of the page behind it with the theme's tint (`backdrop.tint`, else `surface` at 65%) instead of a solid `surface`; while the blur is drawn, the scrim keeps `backdrop.scrim` (half) of its strength. Where the GPU cannot blur, or is too slow, the rail is solid and the scrim full, as without it. Leave it out on a TV. A rail without it carries none of the Backdrop's code.

<tv-preview name="block/nav-layout/railFrosted"></tv-preview>

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `openWidth` | `number` | `360` | The rail's width while open. |
| `expandLabel` | `string` | `"Expand menu"` | The toggle's label while collapsed (shown when open, spoken). A getter follows a language switch. |
| `collapseLabel` | `string` | `"Collapse menu"` | The toggle's label while open, and the scrim's. |
| `backdrop` | `(props) => Element` | | `Backdrop`: a frosted rail (above). |

## Focus and remote keys

- **Top**: Up from the first row goes to the bar, Down from the bar comes back; Left and Right move along the tabs and on to `end`.
- **Left**: Left from the content's first column opens the menu (it widens to show the labels and pushes the page aside), Right goes back to the content; Up and Down move along the items and on to `end`, which keeps the menu open.
- **Left, with `rail`**: Left from the content's first column opens the rail over the page on the current item; Up and Down move along the items, on to `end` and to the toggle; Right, Back or the toggle close it and give the focus back to the page.
- The page scrolls with the focus and ends with the screen's side inset (`sideInset` from `@tv-ui/core`: `spacing.xl` at 1920 wide, `lg` on a tablet, `spacing.narrow`, 16 CSS px, on a phone) below its last row. With `scrollMargin` the focused row stops that far from the screen's top and bottom: `scrollMargin={{ start: 96, end: 160 }}` keeps the row above's last line and a peek of the row below in view.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, the menu's items and the page's rows take hover and clicks as they do alone; the wheel and the app's default scroll bar scroll the page. With `rail`, the toggle opens and closes the rail, the scrim over the page closes it (and presses nothing behind), and its rows show the hover tint, the press fade and the pointer cursor.

## Accessibility

The menu's items announce their label, and the current one adds "current", in both positions.

## Theme tokens

Those of [TopNav](/blocks/top-nav) and [SideNav](/blocks/side-nav), plus `spacing.md` and `spacing.xl`.

---
title: Sidebar
description: A styled side navigation that can collapse to icons.
group: Component
order: 52
---

`Sidebar` is the [base Sidebar](/base/sidebar) in the theme's look: a `surface` panel, the current page on a `secondary` fill with `foreground` text, the focused item in the theme's focus fill (or ringed, with `focusStyle="ring"`). On a TV it usually sits on the left edge with icons only (`collapsed="auto"`) and opens when focus comes in from the content.

## Import

```tsx
import { Sidebar, type SidebarGroup, type SidebarItem } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/sidebar/usage"></tv-preview>

```tsx
const groups: SidebarGroup[] = [
  {
    items: [
      { value: "home", label: "Home" },
      { value: "search", label: "Search" },
      { value: "live", label: "Live TV" },
    ],
  },
  {
    label: "Library",
    items: [
      { value: "list", label: "My list" },
      { value: "downloads", label: "Downloads", badge: 3 },
      { value: "kids", label: "Kids", disabled: true },
    ],
  },
];

<Sidebar
  autofocus
  groups={groups}
  defaultValue="home"
  height={840}
  onValueChange={(page) => navigate(page)}
/>;
```

Give items an `icon` from your icon font; without one, the icon column shows the label's first letter.

### Icons only until focus comes in

<tv-preview name="component/sidebar/autoCollapse"></tv-preview>

```tsx
const [page, setPage] = createSignal("home");

<List gap={48} height={840}>
  <Sidebar
    groups={groups}
    value={page()}
    onValueChange={setPage}
    collapsed="auto"
    height={840}
  />
  <Content page={page()} />
</List>;
```

Left from the content opens the sidebar on the current page; Right goes back and it closes to its icons; the content beside it moves aside while it is open.

### Header, footer and nested items

<tv-preview name="component/sidebar/headerFooter"></tv-preview>

```tsx
<Sidebar
  autofocus
  defaultValue="drama"
  width={420}
  height={840}
  header={({ collapsed }) => (
    <Inert height={96} direction="row" align="center" padding={[0, 24]}>
      <Text fontSize={36}>{collapsed() ? "C" : "Cinema"}</Text>
    </Inert>
  )}
  footer={({ onFocusChange }) => (
    <Button variant="ghost" width={404} onFocusChange={onFocusChange}>
      Settings
    </Button>
  )}
  items={[
    { value: "home", label: "Home" },
    {
      value: "movies",
      label: "Movies",
      items: [
        { value: "action", label: "Action" },
        { value: "drama", label: "Drama" },
        { value: "comedy", label: "Comedy" },
      ],
    },
    {
      value: "shows",
      label: "Shows",
      items: [{ value: "new", label: "New episodes" }],
    },
  ]}
/>;
```

A branch opens with Right or OK and closes with Left; a right chevron shows a closed branch and a down chevron an open one, drawn as vector icons so they sit centered in the row.

### Always collapsed

<tv-preview name="component/sidebar/collapsed"></tv-preview>

```tsx
<Sidebar
  autofocus
  collapsed
  groups={groups}
  defaultValue="search"
  height={840}
/>;
```

### On the right edge

`side="right"` mirrors the branch keys, for a panel of options beside a player:

<tv-preview name="component/sidebar/right"></tv-preview>

```tsx
<List gap={48} height={840}>
  <Player />
  <Sidebar
    side="right"
    width={420}
    height={840}
    defaultValue="audio"
    items={[
      {
        value: "audio",
        label: "Audio",
        items: [
          { value: "en", label: "English" },
          { value: "es", label: "Spanish" },
        ],
      },
      { value: "subs", label: "Subtitles" },
      { value: "episodes", label: "Episodes", badge: 10 },
    ]}
  />
</List>;
```

## Props

Every [base Sidebar](/base/sidebar#props) prop except `itemStyle`, `itemTransition`, `fontFamily`, `fontSize`, `textColor`, `activeTextColor`, `mutedTextColor`, `focusTextColor` and `duration` is accepted, plus `focusStyle` (`"fill"` or `"ring"`, default the theme's `focus.buttons`): `items` or `groups`, `value`, `defaultValue`, `onValueChange`, `collapsed`, `onCollapsedChange`, `expanded`, `defaultExpanded`, `onExpandedChange`, `width` (360), `collapsedWidth` (96), `side`, `header`, `footer`, `autofocus`, `item`, `itemHeight`, `indent`, `words`, and Box props such as `height`, `color` and `padding`.

## States

| State | Look |
| --- | --- |
| idle | Text in `colors.mutedForeground` on the `colors.surface` panel. |
| current page (`$pressed`) | `colors.secondary` fill, text in `colors.foreground`. |
| `$focus` | `colors.focus` fill, text in `colors.focusForeground`; with `focusStyle="ring"`, a `colors.muted` fill (`secondary` on the current page) and the `focus.ringWidth` ring in `colors.ring` outside the item. |
| `$disabled` | 40% opacity. |
| collapsed | The width shrinks to `collapsedWidth` and the labels fade out over `motion.duration`. |

## Focus and remote keys

| Key | Does |
| --- | --- |
| **Up** / **Down** | Moves through the items across groups. |
| **Home** / **End** | The first or last item. |
| **OK** | Goes to the page, or opens or closes a branch. |
| **Right** | Opens a branch or steps into it; on a plain item, back to the content. |
| **Left** | Closes a branch or goes to its parent. |

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused row's look is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running: **hover** marks an item, a **click** focuses it (which opens an `"auto"` sidebar) and goes to the page or toggles a branch, and the **wheel** moves through the items.

## Touch

A **tap** works as a click.

## Accessibility

Items announce `"Drama, current page"`, `"Movies, expanded"`, `"Downloads, 3"`. `words` translates the announcement.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) and theme tokens. Under `@tv-ui/adapter-solidtv`, rounded corners draw through @solidtv/solid's default shaders (`registerDefaultShaders`).

## Theme tokens

`colors.surface`, `secondary`, `muted`, `foreground`, `mutedForeground`, `ring`; `typography.fontFamily`, `md`; `spacing.xs`, `md`; `radius.md`; `focus.ringWidth`; `motion.duration`, `motion.easing`.

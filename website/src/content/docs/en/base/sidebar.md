---
title: Sidebar
description: An unstyled side navigation with groups, nested items and an icons-only mode.
group: Base
order: 32
---

`Sidebar` is an unstyled side navigation: the app's sections in groups under headings, the current page marked, and branches that open in place to show their sub-items. On a TV it usually sits on the left edge, narrow with icons only while the user browses the content, and opens when focus comes in (`collapsed="auto"`). Up and Down move through the items across groups, Right opens a branch or leaves the sidebar for the content, and focus comes in on the current page. You give it its look; [Sidebar](/components/sidebar) in `@tv-ui/component` is the same navigation in the theme's look.

Flattening the tree of open branches (`flattenTree`, `treePath`) and the announcement (`treeItemLabel`) are plain functions in `@tv-ui/core`.

## Import

```tsx
import {
  Sidebar,
  type SidebarGroup,
  type SidebarItem,
  type SidebarItemState,
  type SidebarProps,
} from "@tv-ui/base";
```

## Usage

<tv-preview name="base/sidebar/usage"></tv-preview>

```tsx
const groups: SidebarGroup[] = [
  {
    items: [
      { value: "home", label: "Home" },
      { value: "search", label: "Search" },
    ],
  },
  {
    label: "Library",
    items: [
      { value: "list", label: "My list" },
      { value: "downloads", label: "Downloads", badge: 3 },
    ],
  },
];

<Sidebar
  autofocus
  groups={groups}
  defaultValue="home"
  width={360}
  height={840}
  color="#171717ff"
  itemStyle={{
    width: 320,
    direction: "row",
    align: "center",
    radius: 12,
    color: "#00000000",
    border: { width: 0, color: "#3b82f6ff" },
    $pressed: { color: "#262626ff" },
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
  textColor="#a3a3a3ff"
  activeTextColor="#fafafaff"
  mutedTextColor="#737373ff"
/>;
```

Pass `items` for a single list without headings, or `groups` for several under headings. OK or a click on an item makes it the current page and calls `onValueChange`; the sidebar does not navigate by itself. An item without an `icon` shows its label's first letter in the icon column.

### Icons only until focus comes in

With `collapsed="auto"`, the sidebar shows its icon column alone (`collapsedWidth`) and opens to `width` when focus comes in, its labels fading in over `duration`. The content beside it moves aside. Left from the content enters it on the current page; Right from a plain item goes back to the content and closes it.

<tv-preview name="base/sidebar/autoCollapse"></tv-preview>

```tsx
const [page, setPage] = createSignal("home");

<List gap={48} height={840}>
  <Sidebar
    groups={groups}
    value={page()}
    onValueChange={setPage}
    collapsed="auto"
    width={360}
    collapsedWidth={96}
    height={840}
    itemStyle={(s) => ({ ...item, width: s.collapsed ? 96 : 340 })}
  />
  <Content page={page()} />
</List>;
```

`collapsed={true}` keeps the icons-only mode; `onCollapsedChange` tells an `"auto"` sidebar's changes, to dim the content while it is open, for example.

### Nested items, header and footer

An item with `items` is a branch: Right or OK opens it in place, Left closes it or goes back to its parent. The branches above the current page start open (`defaultExpanded`). `header` and `footer` add content above and below the items, in the same column: Up from the first item reaches a focus stop in the header.

<tv-preview name="base/sidebar/nested"></tv-preview>

```tsx
<Sidebar
  autofocus
  defaultValue="drama"
  width={420}
  height={840}
  itemStyle={{ ...item, width: 400 }}
  header={() => (
    <Inert height={96} direction="row" align="center" padding={[0, 28]}>
      <Text fontSize={36}>Cinema</Text>
    </Inert>
  )}
  footer={({ onFocusChange }) => (
    <Button label="Settings" onFocusChange={onFocusChange}>
      <Text fontSize={30}>Settings</Text>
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

Content with no focus stop (a logo, a title) goes in an `Inert`, so the arrows pass over it on every adapter. Hand a header's or footer's focus stops the context's `onFocusChange`, so an `"auto"` sidebar stays open while they have focus.

### On the right edge

`side="right"` mirrors the branch keys: Left opens a branch, Right closes it, and Left from a plain item goes back to the content.

## Props

Box props except `children`, `direction` and `width` are accepted (position, `height`, `color`, `padding`, `radius`), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `SidebarItem[]` | | The items, in one group without a heading. |
| `groups` | `SidebarGroup[]` | | Or groups of items, each under an optional `label`. |
| `value` | `string` | | Controlled current page: the active item's `value`. |
| `defaultValue` | `string` | | Initial current page when uncontrolled. |
| `onValueChange` | `(value: string) => void` | | Called with the item OK or a click chose. |
| `collapsed` | `boolean \| "auto"` | `false` | Icons only: never, always, or until focus comes in. |
| `onCollapsedChange` | `(collapsed: boolean) => void` | | Called when an `"auto"` sidebar opens or closes. |
| `expanded` | `string[]` | | Controlled open branches. |
| `defaultExpanded` | `string[]` | the branches above the current page | Initial open branches. |
| `onExpandedChange` | `(expanded: string[]) => void` | | Called when a branch opens or closes. |
| `width` | `number` | `360` | The open width. |
| `collapsedWidth` | `number` | `96` | The width with icons only. |
| `side` | `"left" \| "right"` | `"left"` | The screen edge it sits on. |
| `header`, `footer` | `(context: SidebarSlotContext) => Element` | | Above and below the items; the context has `collapsed()` and `onFocusChange`. |
| `autofocus` | `boolean` | `false` | Takes focus when it mounts, on the current page. |
| `itemStyle` | `BoxStyleSheet \| (state: SidebarItemState) => BoxStyleSheet` | | Each item's box; `$pressed` is the current page. |
| `itemTransition` | `BoxProps["transition"]` | | Each item's transitions. |
| `expandMark` | `(expanded: boolean, color) => Element` | a `+` or `–` glyph | Draws the mark of an item with children, open or closed. The styled Sidebar draws a chevron icon. |
| `item` | `(item, state: Accessor<SidebarItemState>) => Element` | icon, label, badge, branch mark | Draws an item's content. |
| `words` | `TreeWords` | English | The words an item is announced with. |
| `fontFamily`, `fontSize`, `textColor`, `activeTextColor`, `mutedTextColor` | | `fontSize` 30 | The default content's text; `mutedTextColor` for headings and badges. |
| `focusTextColor` | `Color` | as when not focused | The focused item's text while the focus look shows: the text on a focus fill. |
| `itemHeight` | `number` | `fontSize * 2` | An item's height. |
| `iconWidth` | `number` | `collapsedWidth` | The icon column: what shows while collapsed. |
| `indent` | `number` | `32` | How far a sub-item is set in. |
| `duration` | `number` | `200` | Milliseconds the labels take to fade in and out. |

`SidebarItem`: `value`, `label`, `icon` (a glyph; default the label's first letter), `badge`, `disabled`, `items` (sub-items).

`SidebarItemState`: `active`, `focused`, `disabled`, `depth`, `hasChildren`, `expanded`, `collapsed`.

## States

| State | When |
| --- | --- |
| `$pressed` | The current page's item. |
| `$focus` | The focused item. |
| `$disabled` | A disabled item: skipped by the arrows. |

While collapsed, the labels fade out and branches show closed; the current page keeps its mark.

## Focus and remote keys

| Key | Does |
| --- | --- |
| **Up** / **Down** | The previous or next enabled item, across groups; headings are passed over. |
| **Home** / **End** | The first or last enabled item. |
| **OK** / **Enter** | A plain item becomes the current page; a branch opens or closes. |
| **Right** | A closed branch opens; an open one moves to its first sub-item; a plain item leaves the sidebar to the content. |
| **Left** | An open branch closes; a sub-item goes to its parent. |
| **Back** | Left to the app. |

With `side="right"`, Left and Right swap. Focus comes into the sidebar on the current page.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the `focused` state of each row is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** gives an item `$hover`; the focus stays where it is. A click focuses it, which opens an `"auto"` sidebar.
- **Click** on a plain item makes it the current page; on a branch, opens or closes it.
- **Wheel** over the sidebar moves through the items.
- **Disabled:** a disabled item ignores hover and click.

## Touch

A **tap** works as a click. A swipe that starts on the sidebar scrolls the page.

## Accessibility

An item announces its label, then its badge, its branch state and whether it is the current page: `"Movies, collapsed"`, `"Downloads, 3"`, `"Drama, current page"`. Pass `words` (`current`, `expanded`, `collapsed`) for another language.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) (`Box`, `List`, `Focusable`, `Text`) and `useFocus`.

## Theme tokens

None: the look comes from the props.

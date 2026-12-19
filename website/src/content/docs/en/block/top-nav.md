---
title: TopNav
description: A horizontal menu bar for the top of a screen.
group: Block
order: 45
---

`TopNav` is the bar of sections across the top of an OTT app: Home, Movies, Series, Search. Tabs take focus with a surface fill and a ring, and the current section has a `colors.secondary` fill. A wordmark can sit before the tabs and focusable extras (a profile button) after them.

## Import

```tsx
import { TopNav, type NavItem } from "@tv-ui/block/top-nav";
```

## Usage

<tv-preview name="block/top-nav/usage"></tv-preview>

```tsx
const [section, setSection] = createSignal("home");

<TopNav
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
    { id: "series", label: "Series" },
    { id: "kids", label: "Kids", disabled: true },
  ]}
  active={section()}
  onActivate={setSection}
  start={<Text>OTT</Text>}
  end={
    <Button variant="ghost" size="sm">
      Profile
    </Button>
  }
/>;
```

Put it in a vertical `List` with the screen's content so Down leaves the bar and Up comes back to it.

## Props

`TopNav` takes the [List](/components/list) props except `children`, `orientation` and `selected` (`autofocus`, `wrap`, `gap`…), plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly NavItem[]` | required | `{ id, label, icon?, disabled? }` per tab. A `NavIcon` `icon` (`(p) => <Icon icon={search} color={p.color} size={p.size} />`) draws before the label, in its color and at its font size; a text glyph is for the side nav only. |
| `active` | `string` | | The id of the current section: filled, and the tab that takes focus when the bar does. |
| `onActivate` | `(id: string) => void` | | Enter on a tab. |
| `activateOnFocus` | `boolean` | `false` | Switches section as soon as a tab takes focus. |
| `start` | `Element` | | Drawn before the tabs, not focusable: a wordmark. |
| `end` | `Element` | | Drawn after the tabs, in the same row: focusables here join the tabs. |
| `endAt` | `"tabs" \| "edge"` | `"tabs"` | Where `end` sits: right after the tabs, or against the bar's right edge (less its side inset), in a list of its own that Right from the last tab reaches. |
| `onStartPress` | `() => void` | | A click or a tap on `start` (a logo that leads home). `start` sits outside the bar's lists, so the remote never stops on it; the mouse shows the hand over it. Read once. |
| `startLabel` | `string` | `"Home"` | What a screen reader says for `start` when `onStartPress` is set. |
| `barRef` | `(node: HostNode) => void` | | With `endAt="edge"`: the bar's own list (the tabs' and the end's). Focusing it lands on the current tab, or on the end when no tab is current; Left from the end then lands on the last tab. |
| `width` | `number` | the stage's width | `useViewport()`: 1920 on a TV, the window's on a desktop app that grows its stage. |

## Variants

- **Enter to switch** (default): the content changes when the viewer presses Enter on a tab.
- **Switch on focus** (`activateOnFocus`): the content follows the focus, as on many TV platforms; Down then goes straight into the new section.

## States

| State | Look |
| --- | --- |
| Current (`active`) | A `colors.secondary` fill and text in `colors.foreground`. |
| Other tabs | Text in `colors.mutedForeground`. |
| `$focus` | `colors.surface` fill and a `focus.ringWidth` ring in `colors.ring`. |
| `$disabled` | 40% opacity; skipped by navigation. |

## Focus and remote keys

- **Left / Right** move between tabs (and into `end`); disabled tabs are skipped.

`topNavHeight(theme)` is the bar's height: one `md` tab and `spacing.sm` above and below it.
- **Enter** calls `onActivate`.
- Entering the bar from below focuses the current tab.

## Mouse and pointer

With [`usePointer`](/base/pointer) running, hovering a tab shows its hover look and a click focuses it and calls `onSelect`. Items in `start` and `end` handle the pointer themselves.

## Accessibility

Each tab announces its label, and the current one adds "current": "Movies, current".

## Theme tokens

`colors.foreground`, `mutedForeground`, `secondary`, `surface`, `ring`; `typography.md`; `spacing.xs`, `sm`, `md`, `lg`, `xl`; `radius.md`; `focus.ringWidth`.

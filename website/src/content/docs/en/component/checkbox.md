---
title: Checkbox
description: A styled checkbox.
group: Component
order: 23
---

`Checkbox` is a labelled check control: an outlined square that fills with `colors.primary` and shows an inner mark when checked, followed by its label. It is built on the base [`createToggle`](/base/toggle) and [Button](/base/button).

## Import

```tsx
import { Checkbox } from "@tv-ui/component";
```

## Usage

<tv-preview name="component/checkbox/usage"></tv-preview>

```tsx
<Checkbox label="Remember me on this TV" defaultPressed />;
```

Controlled, for example to collect choices:

<tv-preview name="component/checkbox/controlled"></tv-preview>

```tsx
const [genres, setGenres] = createSignal<string[]>([]);
const has = (g: string) => genres().includes(g);
const set = (g: string, on: boolean) =>
  setGenres((list) => (on ? [...list, g] : list.filter((x) => x !== g)));

<List orientation="vertical" autofocus>
  <For each={["Drama", "Comedy", "Documentary"]}>
    {(genre) => (
      <Checkbox
        label={genre}
        pressed={has(genre)}
        onPressedChange={(on) => set(genre, on)}
      />
    )}
  </For>
</List>;
```

## Props

Every [base Button](/base/button) prop except `children`, `onPress` and `label` is accepted, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | Text beside the box, also announced with the state. |
| `pressed` | `boolean` | | Controlled state: checked when true. |
| `defaultPressed` | `boolean` | `false` | Initial state when uncontrolled. |
| `onPressedChange` | `(pressed: boolean) => void` | | Called with the next state on every press. |
| `disabled` | `boolean` | `false` | 40% opacity, ignores Enter, hover and click, skipped by navigation. |

The checked state uses the same names as [Toggle](/base/toggle) (`pressed`), so all toggle controls share one API.

## States

| State | Look |
| --- | --- |
| not checked | Transparent box with a 3 px `colors.border` outline. |
| checked (`$pressed`) | Box and outline `colors.primary`, inner mark `colors.primaryForeground`. |
| `$focus` | The row gets a `colors.surface` background and a `focus.ringWidth` ring in `colors.ring`. |
| `$disabled` | 40% opacity. |

## Focus and remote keys

- **Enter** checks or unchecks and calls `onPressedChange`.
- Use a vertical [List](/components/list) to move between checkboxes with Up and Down.

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** tints only the checkbox square (leaving the label row transparent); the focus stays where it is.
- **Click** checks or unchecks it and calls `onPressedChange`, the same path as Enter.
- **Disabled:** a disabled checkbox ignores hover and click.
- **Turning it off:** the pointer is off until the app calls [`usePointer`](/base/pointer); `usePointer({ enabled: false })` or an `enabled` accessor turns it off app-wide. There is no per-component switch: only a disabled component is out of the pointer's reach.

## Accessibility

On focus the announcer reads the label and the state: `"Remember me, checked"` or `"Remember me, not checked"`.

## Adapters

Works on every adapter: it is built only from [host components](/base/host) and theme tokens. Under `@tv-ui/adapter-solidtv`, the rounded corners and border draw through @solidtv/solid's default shaders, which the app registers at startup (`registerDefaultShaders`).

## Theme tokens

`colors.foreground`, `primary`, `primaryForeground`, `border`, `surface`, `ring`; `typography.fontFamily`, `md` (the box is `md.lineHeight` square); `spacing.xs`, `sm`; `radius.sm`, `md`; `focus.ringWidth`.

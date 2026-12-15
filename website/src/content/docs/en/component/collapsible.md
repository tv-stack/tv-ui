---
title: Collapsible
description: Themed collapsible inspector sections and Accordion panels with focus fill and optional motion.
group: Component
order: 70
---

`Collapsible` and `Accordion` draw inspector sections with a disclosure mark (a plus or minus vector icon, centered in the trigger), an optional trailing slot, button-like focus fill, and optional fade motion from `theme.motion`. They are built on the base [Collapsible](/base/collapsible).

## Import

```tsx
import { Accordion, Collapsible } from "@tv-ui/component";
// or opt-in subpath:
import { Accordion, Collapsible } from "@tv-ui/component/collapsible";
```

## Usage

<tv-preview name="component/collapsible/usage"></tv-preview>

```tsx
<Box direction="column" gap={16}>
  <Collapsible title="Transform" width={480} defaultOpen autofocus>
    <Text>X: 0, Y: 0, Width: 1920, Height: 1080</Text>
  </Collapsible>
  <Collapsible title="Effects" width={480} variant="bordered">
    <Text>Blur and color grading controls.</Text>
  </Collapsible>
</Box>;
```

### Accordion

Group related inspector sections with single-open (default) or `multiple` open behavior:

<tv-preview name="component/collapsible/accordion"></tv-preview>

```tsx
<Accordion
  width={480}
  defaultValue={["transform"]}
  autofocus
  items={[
    {
      value: "transform",
      label: "Transform",
      content: <Text>Position, size and rotation</Text>,
    },
    {
      value: "appearance",
      label: "Appearance",
      content: <Text>Fill, stroke and opacity</Text>,
    },
    {
      value: "audio",
      label: "Audio",
      content: <Text>Volume and fade curves</Text>,
    },
  ]}
/>;
```

## Props

Every [base Collapsible / Accordion](/base/collapsible) prop except the low-level trigger and motion slots, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | — | Header text (`Collapsible` only), also used as `label`. |
| `trailing` | `Element` | — | Optional trailing slot on the header (`Collapsible`). |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Header typography density. |
| `variant` | `"default" \| "ghost" \| "bordered"` | `"default"` | Visual frame style. |
| `focusStyle` | `"fill" \| "ring"` | `theme.focus.buttons` | Focus look for headers (`"fill"` by default). |
| `animated` | `boolean` | `true` | Animates body reveal with `theme.motion`. |

## States

| State | Look |
| --- | --- |
| Idle | Fill `colors.surface` (transparent for `ghost`), `colors.border` border for `bordered`. |
| `$hover` | Fill `colors.muted`. |
| `$focus` | Fill `colors.focus` with `colors.focusForeground` text (`focusStyle="fill"`), or outer `focusRing(theme)` (`"ring"`), `scale: focus.scale` (1). |
| `$disabled` | `alpha: 0.4`. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **OK** / Enter, **Space** | Toggle the focused section. |
| **Up** / **Down** | Move between sections and open controls. |
| **Home** / **End** | Jump to the first or last enabled header in an `Accordion`. |

## Mouse and pointer

With [`usePointer`](/base/pointer), hovering highlights the header and clicking toggles it.

## Accessibility

Announces `"<title>, expanded"` or `"<title>, collapsed"`.

## Adapters

Works on every adapter.

## Theme tokens

`colors.surface`, `colors.background`, `colors.muted`, `colors.border`, `colors.foreground`, `colors.mutedForeground`, `colors.focus`, `colors.focusForeground`, `colors.ring`, `radius.sm`, `spacing.xs`, `spacing.sm`, `typography.sm`, `typography.md`, `typography.lg`, `focus.scale`, `focus.buttons`, `focus.ringWidth`, `focus.ringOffset`, `motion.duration`, `motion.easing`.

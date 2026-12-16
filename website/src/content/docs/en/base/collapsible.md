---
title: Collapsible
description: Unstyled expandable sections and single- or multi-open Accordion panels.
group: Base
order: 50
---

`Collapsible` pairs a focusable header trigger with a body that expands and collapses on OK (Enter), Space, or click. `Accordion` stacks multiple collapsible sections inside a vertical focus list with single-open or multi-open state and Home / End navigation. Hidden bodies unmount by default so remote arrows never land on closed controls.

## Import

```tsx
import { Accordion, Collapsible } from "@tv-ui/base";
// or opt-in subpath:
import { Accordion, Collapsible } from "@tv-ui/base/collapsible";
```

## Usage

<tv-preview name="base/collapsible/usage"></tv-preview>

```tsx
<Collapsible
  width={480}
  defaultOpen
  autofocus
  label="Transform"
  triggerHeight={56}
  trigger={(s) => <Text>{`${s.open ? "–" : "+"}  Transform`}</Text>}
>
  <Text>Position, scale and rotation controls.</Text>
</Collapsible>;
```

### Accordion

`Accordion` manages open section IDs across a vertical list of items. Set `multiple` to keep several sections open at once:

<tv-preview name="base/collapsible/accordion"></tv-preview>

```tsx
<Accordion
  width={480}
  gap={12}
  defaultValue={["transform"]}
  autofocus
  triggerHeight={54}
  renderTrigger={(item, s) => (
    <Text>{`${s.open ? "–" : "+"}  ${item.label}`}</Text>
  )}
  items={[
    {
      value: "transform",
      label: "Transform",
      content: <Text>X: 0, Y: 0, Scale: 100%</Text>,
    },
    {
      value: "effects",
      label: "Effects",
      content: <Text>Blur: 0px, Opacity: 100%</Text>,
    },
    { value: "audio", label: "Audio", content: <Text>Gain: 0 dB</Text> },
  ]}
/>;
```

## Props

### Collapsible

Every [Box](/base/host#box) prop except `children` and `direction`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Controlled open state. |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `onOpenChange` | `(open: boolean) => void` | — | Called when the header toggles. |
| `disabled` | `boolean` | `false` | Prevents toggling and dims the trigger. |
| `label` | `string` | `""` | Accessible label for the header trigger. |
| `words` | `CollapsibleWords` | `{ expanded: "expanded", collapsed: "collapsed" }` | State words appended to `label`. |
| `trigger` | `Element \| ((state: CollapsibleTriggerState) => Element)` | — | Header content or render function. |
| `triggerStyle` | `BoxStyleSheet` | — | Style sheet for the header trigger. |
| `triggerTransition` | `BoxProps["transition"]` | — | Transitions for the header trigger. |
| `triggerHeight` | `number` | — | Height of the header trigger. |
| `contentProps` | `OmitProps<BoxProps, "children">` | — | Extra props for the body wrapper box. |
| `motion` | `Motion` | — | Optional fade transition for the body (honors reduced motion). |
| `unmountOnClose` | `boolean` | `true` | Unmounts hidden body controls when closed. |
| `onTriggerKeyDown` | `(event: HostKeyEvent) => boolean \| void` | — | Key handler run before Space toggle. |
| `autofocus` | `boolean` | `false` | Focuses the header on mount. |

### Accordion

Every [Box](/base/host#box) prop except `children` and `direction`, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly AccordionItem[]` | — | Sections with `value`, `label`, optional `trailing`, `disabled`, and `content`. |
| `value` | `readonly string[]` | — | Controlled open section values. |
| `defaultValue` | `readonly string[]` | `[]` | Initial open section values. |
| `onValueChange` | `(value: string[]) => void` | — | Called when any section toggles. |
| `multiple` | `boolean` | `false` | Allows several sections to stay open at once. |
| `collapsible` | `boolean` | `true` | In single-open mode, allows closing the open section. |
| `renderTrigger` | `(item: AccordionItem, state: CollapsibleTriggerState) => Element` | — | Header renderer for each section. |

## States

| State | Look |
| --- | --- |
| Idle | Base keys of `triggerStyle`. |
| `$focus` | Applied while the header holds focus. |
| `$pressed` | Applied while the section is open. |
| `$disabled` | Applied when `disabled` is true. |

## Focus and remote keys

| Key | Action |
| --- | --- |
| **OK** / Enter, **Space** | Toggle the focused header open or closed. |
| **Up** / **Down** | Move between headers and open section controls in an `Accordion`. |
| **Home** / **End** | Jump to the first or last enabled header in an `Accordion`. |

## Mouse and pointer

With [`usePointer`](/base/pointer), clicking any enabled header focuses and toggles it.

## Accessibility

Each header announces `"<label>, expanded"` or `"<label>, collapsed"` via `collapsibleLabel`.

## Adapters

Works on every adapter. Honors `reducedMotion` when `motion` is set.

## Theme tokens

None. The styled [Collapsible](/components/collapsible) reads the theme.

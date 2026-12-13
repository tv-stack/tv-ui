---
name: tv-ui-new-component
description: Add a new component to tv-ui across its layers (core logic, unstyled base, styled component), with its exports, opt-in subpath when it has one, size app, tests, conformance specs and docs pages. Use when asked to add, create or port a component (a control, display or overlay) to @tv-ui/base and @tv-ui/component.
---

# Add a component

A component in tv-ui is not one file. It is a slice through the layers, and it is not done until
its docs pages are in. The commit `Number Input and OTP Input` on `main` touches every file listed
here; read it (`git log --grep='^Number Input and OTP Input' -p`) before starting.

Read `AGENTS.md` first, then the skills this one points to:
`tv-ui-focus-navigation`, `tv-ui-opt-in-features`, `tv-ui-testing`, `tv-ui-component-docs`.

## 1. Pick the closest existing component

Find the component whose behavior is closest (a two-state chip: `tag`; a value picker: `slider`,
`rating`; a list that opens over the screen: `select`; an overlay: `popover`, `dialog`). Copy its
shape, not its code: the same files, the same prop names, the same comment style.

## 2. Core logic (only when there is pure logic)

Logic that needs neither Solid nor a host goes in `packages/core/src/<topic>.ts`: arithmetic,
parsing, state transitions, labels. Examples: `packages/core/src/number.ts` (Number Input),
`packages/core/src/otp.ts`, `packages/core/src/range.ts` (Slider and Rating).

- Plain exported functions and types; no imports from `solid-js` or any package.
- Test it in `packages/core/src/<topic>.test.ts`.
- Export it from `packages/core/src/index.ts`, unless it belongs only to an opt-in feature: then it
  goes in a subpath folder (`packages/core/src/icons/index.ts`) and a `package.json` export. See
  `tv-ui-opt-in-features`.
- Announcer text goes through the helpers in `packages/core/src/a11y.ts` (`stateLabel`) or a
  `<topic>Label` function next to the logic (`badgeLabel`, `avatarGroupLabel`).

## 3. Base component: behavior, no look

Create `packages/base/src/<name>/`:

```
packages/base/src/<name>/<Name>.tsx       the component
packages/base/src/<name>/<Name>.test.tsx  its tests (adapter-test)
packages/base/src/<name>/index.ts         export * from "./<Name>";
```

Then add `export * from "./<name>";` to `packages/base/src/index.ts`, after the components it builds on.

Rules (see `packages/base/src/tag/Tag.tsx`):

- Draw only with host components from `../host`: `Box`, `Text`, `Focusable`, `HostList`,
  `Overlay`, `FocusScope`, `HostImage`. Never import an adapter or `@solidtv/*`.
- Props extend the host props they pass on: `extends ToggleStateProps, OmitProps<FocusableProps,
"children" | "onPress">`. Use `OmitProps`, never `Omit`.
- No colors, sizes or radii of your own. The look comes from props (`style`, a `look` object, or
  style functions such as `StyleFor<S>` in `packages/base/src/navigation/index.ts`).
- Controlled and uncontrolled state: `value` / `defaultValue` / `onValueChange`, or
  `pressed` / `defaultPressed` / `onPressedChange` through `toggleState` from core.
- Remove handled props with `omit(...)` and spread the rest. Read props that are read once with
  `untrack`, and write "Read once." in their JSDoc.
- Keys go through `onKeyDown`, which returns `true` only for the keys it consumes (see
  `tv-ui-focus-navigation`).
- Write a JSDoc comment on the component and on every prop.

## 4. Styled component: the theme's look

Create `packages/component/src/<name>/` with the same three files, and add
`export * from "./<name>";` to `packages/component/src/index.ts` in the same place as in base.

Rules (see `packages/component/src/tag/Tag.tsx`):

- Import the base component under an alias: `import { Tag as BaseTag, type TagProps as BaseTagProps } from "@tv-ui/base";`.
- `export interface <Name>Props extends OmitProps<Base<Name>Props, ...>` and add only look props:
  `size`, `variant` or `tone`, `outline`, `pill`.
- `const theme = useTheme();` from `../theme`. Every color, size, radius, gap and duration comes
  from a token. Tones go through `toneColors(theme, tone)`.
- One style sheet: base values (`border: noRing(theme)`), then `$focus: { scale: theme.focus.scale,
  border: focusRing(theme) }` (the focus ring is outer by default: outside the control, from
  `@tv-ui/core`), or for a button-like control (a button, a tab, a key, a chip, a nav or menu item,
  a list row) the focus fill: `$focus: { color: focusFill(theme).fill }` with its text in
  `focusFill(theme).ink`, chosen by `focusFills(theme, props.focusStyle)` and a `focusStyle?: "fill" |
  "ring"` prop. Then `$disabled: { alpha: 0.4 }`, and
  `$pressed` when the control has a pressed state. Set a base value for every key that a state sets.
  A focus look drawn from a focus signal instead (a frame's border, a text color, `focused` handed to
  a render prop) reads `const shown = useFocusVisible()` and draws only while `shown()`: the adapter's
  `focusVisible` hides it under the pointer like the ring. Focus and keys never depend on it.
  `focus.scale` is 1 in the kit's themes, so the ring alone must show focus clearly; never write a
  scale literal for focus (an app turns scaling on through the theme).
- `transition` for `scale` and `color` with `theme.motion.duration` and `theme.motion.easing`.
- Pass `label` down (the text, unless the user set one) so the control is announced.

## 5. Opt-in parts and adapter needs

- If the component needs an adapter capability that not every app uses (overlays, images, focus
  scopes), use the optional host component and a `useHas…()` check (`useHasImages`,
  `useHasFocusable`), and draw a fallback when the capability is missing.
- An optional feature of the component (search in a Select, menus on an Input) is its own
  module and subpath export. See `tv-ui-opt-in-features`.

## 6. Size check

- Add `scripts/size/<name>.tsx`: an app that renders the plain styled `Input` plus the new
  component, with the adapter extensions it needs (`createRendererWith([image])`). Copy
  `scripts/size/tag.tsx`. Overlay apps compare against `plain-button` with a first-line comment
  `// vs: plain-button`.
- If the new component is one a plain app must not ship, add its paths to `FEATURE` or `UNUSED`
  in `scripts/size-check.mjs`.
- `pnpm build && pnpm size` must pass, and the plain apps must not grow.

## 7. Tests

See `tv-ui-testing`. At least:

- core: the logic's edge cases.
- base: focus, keys, states, labels with `mount` from `@tv-ui/adapter-test`.
- component: that tokens reach the nodes (`darkTheme.colors.*`, the ring), and that focus does not
  scale with `darkTheme` (`scale` stays 1).
- When the host contract changes (a new host prop or host component), add specs to
  `test/conformance.tsx` so every adapter is tested against them.

## 8. Docs and previews

Follow `tv-ui-component-docs`: four pages
(`website/src/content/docs/{en,vi}/{base,component}/<name>.md`) and two preview files
(`website/src/previews/{base,component}/<name>.tsx`). A component without its docs page is not
finished.

## 9. Check

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm size
```

All four must pass.

## 10. Update the agent guidance

If the component brought something new (a new host capability, a new subpath or adapter
extension, a new size-check pattern, a new prop naming or docs section, a new test helper),
update `AGENTS.md` and every affected `skills/<name>/SKILL.md` in the same PR. If it introduced a
workflow that will be repeated, add a skill for it. Then open the PR as `AGENTS.md` describes.

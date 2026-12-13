---
name: tv-ui-review
description: Review a tv-ui pull request or local change against the repo's rules - layering (core/base/component/adapter), focus and remote keys, theme tokens, opt-in bundle size, tests, docs pages in English and Vietnamese, and PR conventions. Use when asked to review a PR, a branch or uncommitted changes in this repo, or to check work before opening a PR.
---

# Review a change

## Order of the review

Present every review in this order:

1. **Purpose**: what the change is for and what it touches (packages, docs, scripts).
2. **Is the approach right**: is the change in the right layer, does it fit how the kit already
   does this, and is there a simpler shape? Say so even when there is nothing to fix.
3. **Findings**: concrete problems with file and line, most severe first. Mark each one as
   blocking or a nit.
4. **Checks run**: the commands you ran and their results, and what you could not check (for
   example, how the page looks on a real TV).

Start from the diff (`gh pr diff <n>` or `git diff origin/main...`), and read the whole changed
files, not only the hunks.

## Checklist

### Layers

- [ ] `packages/core` stays pure: no `solid-js`, no other package.
- [ ] Base components draw only through host components from `../host`, and import no adapter
      and no `@solidtv/*`. They have no colors, sizes or radii of their own.
- [ ] Styled components wrap the base one (`import { X as BaseX } from "@tv-ui/base"`) and add
      only the look.
- [ ] Adapter-only code is in `packages/adapter-solidtv` or `packages/adapter-tvstack`; a host contract change is in
      `packages/base/src/host/types.ts` with conformance specs in `test/conformance.tsx`.
- [ ] Adapter parity: a feature or extension added to one adapter is in every browser adapter with
      the same API, as the same subpath, with a spec in `test/features.tsx`; an adapter skips only
      specs its renderer cannot draw (each a gap on its docs page), and the adapter comparison table
      has no empty cell. A new adapter passes the full shared suite before it ships.
- [ ] No kit `package.json` (core, base, component, block) gains `@solidtv/*` in its dependencies
      or peers, and no doc or install command says the kit needs it (only the adapter does).

### Focus and keys (see the `tv-ui-focus-navigation` skill)

- [ ] It works with the remote alone: every action reachable with arrows and OK. Hover and
      click are never the only way.
- [ ] `onKeyDown` calls the user's handler first, returns `true` only for keys it consumed, and
      leaves Enter and the arrows to the adapter.
- [ ] Back and Escape both close (`isBackKey` / `isDismissKey`). Overlays trap focus when modal
      and restore it on close.
- [ ] Disabled items stay visible, get `$disabled`, and are skipped.
- [ ] Every focusable has a `label`; two-state controls use `stateLabel`.

### Theme

- [ ] Every color, size, radius, spacing and duration in `packages/component` comes from
      `useTheme()`. Question every new hex literal. The accepted ones are transparent
      `"#00000000"`, the built-in themes in `packages/component/src/theme/Theme.tsx`, and fallbacks
      for optional tokens (`c.success ?? "#22c55eff"` in
      `packages/component/src/notification/Toaster.tsx`, `FALLBACK` in
      `packages/component/src/theme/tone.ts`).
- [ ] No new component-specific token fields in `ThemeTokens` (`packages/core/src/tokens.ts`).
      A new optional token has a fallback.
- [ ] The style sheet gives a base value for every key that `$focus`, `$pressed` or `$disabled`
      sets. Focus reads `focus.scale` from the theme, and the ring is outer by default: `border:
      focusRing(theme)` (never a hand-built `{ width: theme.focus.ringWidth, … }`). A button-like
      control fills instead (`focusFill`, `focusFills(theme, props.focusStyle)`, a `focusStyle` prop).
      A clipping row or grid leaves `ringReach(theme)` of room so the ring is not cut.
- [ ] Focus does not scale by default: no focus scale literal in a component, block, preview or
      app, and the default themes keep `focus.scale` at 1. The ring alone shows focus clearly.

### API and naming

- [ ] Prop names follow the kit: `value`/`defaultValue`/`onValueChange`,
      `pressed`/`defaultPressed`/`onPressedChange`, `onPress`, `disabled`, `label`, `autofocus`,
      `size`, `variant` or `tone`.
- [ ] `OmitProps`, not `Omit`, on host props. No destructured props. Props read once use
      `untrack` and say "Read once." in their JSDoc.
- [ ] Every new export has a JSDoc comment; new folders have `index.ts` and are re-exported from
      `src/index.ts`, in the same place in base and component.

### Bundle size (see `tv-ui-opt-in-features`)

- [ ] An optional feature is its own module behind a subpath export, and the component does not
      import it.
- [ ] A new subpath is in `package.json` `exports`, and a new optional component or feature has
      a `scripts/size/<name>.tsx` app and is matched by `FEATURE` or `UNUSED` in
      `scripts/size-check.mjs`.
- [ ] `pnpm size` passes. If `scripts/size-baseline.json` changed, the PR body says why.

### Tests (see `tv-ui-testing`)

- [ ] Behavior is tested: focus, keys, states, labels, controlled and uncontrolled state;
      tokens in styled components; logic edge cases in core.
- [ ] Expected values come from `darkTheme`, not literals.

### Docs (see `tv-ui-component-docs`)

- [ ] Base and Component pages in `en` and `vi`, with every section, props tables that match the
      code (types and defaults), keys, accessibility and theme tokens.
- [ ] Every `<tv-preview>` has a preview, every preview is used, and the code under each
      preview matches it.
- [ ] `status: coming-soon` is gone from a page that is now real, in both languages.
- [ ] Pages describe tv-ui on its own terms and name no other UI library.

### PR

- [ ] Title and commits are plain sentences with no `feat:`/`fix:` prefix.
- [ ] The body says what was added by package, what was found while testing, and what the size
      check reported.
- [ ] If the change adds or alters a command, script, package, folder, convention, component
      pattern, test setup or docs rule, `AGENTS.md` and every affected `skills/<name>/SKILL.md`
      are updated in the same PR, and a new recurring workflow has a new skill.

## Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm size
```

GitHub runs these four on every pull request (`.github/workflows/ci.yml`); run them too, and
report failures with their output.

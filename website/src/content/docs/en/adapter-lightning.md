---
title: "@lightningjs/renderer adapter"
description: Run tv-ui on @lightningjs/renderer (WebGL and Canvas2D) with @tv-ui/adapter-lightning.
group: Guide
order: 2.6
---

`@tv-ui/adapter-lightning` runs every tv-ui component on [@lightningjs/renderer](https://github.com/lightning-js/renderer) (v3): a retained scene-graph renderer with WebGL and Canvas2D backends, MSDF and Canvas text, native rounded/border shaders (including outer focus rings), rotation, transitions, and image textures with `contain`/`cover`, SVG and tint. The components keep their props and behavior; only the drawing changes. It passes the full shared [conformance suite](/docs/adapters#writing-an-adapter) (`test/conformance.tsx`) and feature suite (`test/features.tsx`) with zero skipped specs.

## Install

The kit needs `solid-js` only, as with any adapter:

```bash
pnpm add @tv-ui/component solid-js
```

Then install the adapter and `@lightningjs/renderer`:

```bash
pnpm add @tv-ui/adapter-lightning @lightningjs/renderer@^3.15.0 @solidjs/universal
```

## Set up

`render` from the adapter creates the adapter for a `RendererMain` instance, registers Lightning's `Rounded`, `Border` and `RoundedWithBorder` shaders (matching the renderer's WebGL or Canvas2D mode), mounts the app under `HostProvider`, and sends document keys (a remote's Back included, as `"Back"`) to the focused component:

```tsx
import { RendererMain } from "@lightningjs/renderer";
import { SdfTextRenderer, WebGlRenderer } from "@lightningjs/renderer/webgl";
import { render } from "@tv-ui/adapter-lightning";
import { Button, darkTheme, usePointer } from "@tv-ui/component";

const renderer = new RendererMain(
  {
    appWidth: 1920,
    appHeight: 1080,
    renderEngine: WebGlRenderer,
    fontEngines: [SdfTextRenderer],
  },
  document.body,
);

await renderer.stage.preloadFont("sdf", {
  fontFamily: darkTheme.typography.fontFamily,
  atlasUrl: "/fonts/Roboto-Regular.png",
  atlasDataUrl: "/fonts/Roboto-Regular.json",
});

function App() {
  usePointer();
  return (
    <Button autofocus onPress={() => console.log("Play")}>
      Play
    </Button>
  );
}

const app = render(() => <App />, renderer);
// app.dispose() removes the app and the key listener.
```

For apps on `@tv-ui/app`'s defaults, `startLightning` from `@tv-ui/app/lightning` handles WebGL with Canvas2D fallback, MSDF/web font preloading, stage sizing, pointer setup, and all default extensions in one call (see [New app](/docs/new-app)).

Compile the app's JSX for the kit, as with any adapter (Solid's universal mode, `@tv-ui/base/jsx-runtime`). The adapter includes its own thin Solid 2 universal renderer layer (`@solidjs/universal`), one-line flex layout, and focus/pointer engine over Lightning's `INode` / `ITextNode` scene graph; the app writes no `<view>` of its own.

`render` takes options as its third argument:

| Option | Default | What it does |
| --- | --- | --- |
| `extensions` | none | The adapter's opt-in extensions, each from its own subpath (below). An app ships only the ones it lists. |
| `fontFamily`, `fontSize` | `sans-serif`, 30 | The font of a `Text` without one, and of `measureText`. |
| `announcer` | `false` | Speaks `announce` messages and focused labels with the browser's speech synthesis. |
| `animate` | `true` | Animates `transition`s and list scrolls through Lightning's `node.animate()`; reduced motion turns it off. |
| `scrollDuration` | 250 | How long a list takes to scroll to its focused child, in milliseconds. |

`lightning(renderer, options)` makes the adapter alone, for `<HostProvider adapter={…}>`; its `handleKey(event)` takes the document's keys.

## Extensions

The optional parts of the contract are extensions, one subpath each, with the same names and behavior as those of `@tv-ui/adapter-solidtv` and `@tv-ui/adapter-tvstack`. Pass the ones the app uses to `render`:

```tsx
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { overlay } from "@tv-ui/adapter-lightning/overlay";
import { focusScope } from "@tv-ui/adapter-lightning/focus-scope";
import { scroll } from "@tv-ui/adapter-lightning/scroll";
import { dragScroll } from "@tv-ui/adapter-lightning/drag-scroll";
import { focusVisible } from "@tv-ui/adapter-lightning/focus-visible";

render(() => <App />, new RendererMain({}, document.body), {
  extensions: [overlay, focusScope, scroll, dragScroll, focusVisible],
});
```

Order them as on the other adapters: `dragScroll`, `touch` and `nearestVisible` after `scroll`.

## Compared with @tv-ui/adapter-solidtv

`@tv-ui/adapter-lightning` passes the whole shared [conformance suite](/docs/adapters#writing-an-adapter) (`test/conformance.tsx`, 51 specs) and feature suite (`test/features.tsx`, 25 specs) with no skip. `@tv-ui/adapter-solidtv` passes the same conformance suite and skips one feature spec (a focused node taken off the stage leaves `activeNode` null).

| Feature | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-lightning` |
| --- | --- | --- |
| Setup | `createRenderer()` / `createRendererWith([...])` | `render(app, renderer, { extensions })` |
| `@tv-ui/app` start | `startSolidTV` (`@tv-ui/app/solidtv`) | `startLightning` (`@tv-ui/app/lightning`) |
| Solid 2 binding | `@solidtv/solid` | Thin `@solidjs/universal` layer inside the adapter |
| Layout | `@solidtv/solid` flex layout | One-line flex layout in the adapter (`row`/`column`, `gap`, `padding`, `justify`, `align`, `grow`) |
| Focus engine | `@solidtv/solid`'s focus manager | The adapter's own, over Lightning's nodes |
| Text | MSDF atlas or Canvas | MSDF (`SdfTextRenderer`) or Canvas (`CanvasTextRenderer`) |
| `Box`, `Text`, `Focusable`, `List` | Built in | Built in |
| `VirtualList` | Built in: only the items near the selection are made | Built in: only the items near the selection are made (windowed with padding) |
| State styles (`$focus`, `$hover`, `$pressed`, `$disabled`) | Built in | Built in |
| Outer focus ring (`border.offset`) and `radius` | Built in (`RoundedWithBorder` / `Border` shader with `align` 1 and `gap`) | Built in (`RoundedWithBorder` / `Border` shader with `align: "outside"` and `gap`) |
| Transitions | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`, `rotation` | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`, `rotation` (native `node.animate()`) |
| `rotation` | Built in | Built in |
| `clip` | Rectangular clip | Rectangular clip (with `clipRadius` on WebGL) |
| `focus(node, { instant })` | Built in | Built in |
| `parentNode`, `childNodes` | Built in | Built in |
| `onLayout` | Built in | Built in, flushed before each frame (`frameTick`) |
| Pointer: hover, click, tap, `onPointerDown`, the cursor | Built in (`usePointer`) | Built in (`usePointer`) |
| The wheel steps focus (no scroll bar) | Built in | Built in |
| `measureText`, `openTextInput` | Built in | Built in |
| `Image` (`fit`, tint, load events, SVG) | `@tv-ui/adapter-solidtv/image` | `@tv-ui/adapter-lightning/image` (native `resizeMode`, `imageType: "svg"`, `color` tint, `loaded`/`failed`) |
| `Overlay`, `bounds`, `viewport` | `@tv-ui/adapter-solidtv/overlay` | `@tv-ui/adapter-lightning/overlay` |
| `FocusScope`, `activeNode`, `hasFocusable` | `@tv-ui/adapter-solidtv/focus-scope` | `@tv-ui/adapter-lightning/focus-scope` |
| `clipboard` | `@tv-ui/adapter-solidtv/clipboard` | `@tv-ui/adapter-lightning/clipboard` |
| Files in a paste | `@tv-ui/adapter-solidtv/paste-files` | `@tv-ui/adapter-lightning/paste-files` |
| `frames`, `reducedMotion` | `@tv-ui/adapter-solidtv/motion` | `@tv-ui/adapter-lightning/motion` |
| `onHover` | `@tv-ui/adapter-solidtv/hover` | `@tv-ui/adapter-lightning/hover` |
| `onContextMenu` | `@tv-ui/adapter-solidtv/right-click` | `@tv-ui/adapter-lightning/right-click` |
| Focus brought into view, `view`, `onScroll` | `@tv-ui/adapter-solidtv/reveal` | `@tv-ui/adapter-lightning/reveal` |
| Scroll bars and the wheel (`scroll`) | `@tv-ui/adapter-solidtv/scroll` | `@tv-ui/adapter-lightning/scroll` |
| Press and drag scrolling | `@tv-ui/adapter-solidtv/drag-scroll` | `@tv-ui/adapter-lightning/drag-scroll` |
| Touch | `@tv-ui/adapter-solidtv/touch` | `@tv-ui/adapter-lightning/touch` |
| `nearestVisible` | `@tv-ui/adapter-solidtv/focus-entry` | `@tv-ui/adapter-lightning/focus-entry` |
| `focusVisible` | `@tv-ui/adapter-solidtv/focus-visible` | `@tv-ui/adapter-lightning/focus-visible` |
| `ref` | An `ElementNode` | An `INode` of `@lightningjs/renderer` |
| Library props on kit boxes | `@solidtv/solid`'s, by declaration merging | None, except `src`, `textureOptions`, `onEvent` and `forwardStates` used by blocks |

## Try it

Run the OTT app on `@tv-ui/adapter-lightning` with:

```bash
pnpm --filter ott dev:lightning
```

It opens at http://localhost:5174 on WebGL (or Canvas2D when WebGL is unavailable). Arrow keys, Enter and Escape navigate every screen, cards draw the outer focus ring with no scale, mouse wheel and drag scroll every list, and Back restores focus in place on the first frame. To build the static Lightning bundle, run `pnpm --filter ott build:lightning`.

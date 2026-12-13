---
title: "@tv-stack/renderer adapter"
description: Run tv-ui on @tv-stack/renderer, a WebGL1 retained-tree renderer for TV apps, with @tv-ui/adapter-tvstack.
group: Guide
order: 2.5
---

`@tv-ui/adapter-tvstack` runs every tv-ui component on [@tv-stack/renderer](https://github.com/tv-stack/stack/tree/main/packages/renderer): a retained tree of nodes drawn with WebGL1, on demand, with rows and columns, Canvas2D text and image atlases. The components keep their props and their behavior; only the drawing changes. It passes the same [conformance suite](/docs/adapters#writing-an-adapter) as `@tv-ui/adapter-solidtv`, except the one spec its renderer cannot draw (rotation).

![The example app on @tv-stack/renderer: a top nav, a hero with its buttons and a rail of posters](/images/adapter-tvstack/1-home.jpg)

## Install

The kit needs `solid-js` only, as with any adapter:

```bash
pnpm add @tv-ui/component solid-js
```

`@tv-stack/renderer` is not on npm yet. In this repository it comes from the [tv-stack/stack](https://github.com/tv-stack/stack) repository as a git submodule (`vendor/stack`, pinned to a commit), whose `renderer` and `focus` packages are workspace packages that `pnpm build` builds with the rest. Clone with `git clone --recurse-submodules`, or run `git submodule update --init` in a clone you have. An app outside this repository links a checkout of tv-stack/stack the same way: add its `packages/renderer` and `packages/focus` to the app's pnpm workspace, then

```bash
pnpm add @tv-ui/adapter-tvstack @tv-stack/renderer@workspace:* @solidjs/universal
```

## Set up

`render` from the adapter makes the adapter for a renderer, mounts the app under `HostProvider`, and sends the document's keys (a remote's Back included, as `"Back"`) to the focused component:

```tsx
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { Button, darkTheme, usePointer } from "@tv-ui/component";

// Canvas2D draws the text: load the theme's font as a web font first.
const font = new FontFace(
  darkTheme.typography.fontFamily,
  "url(/fonts/Roboto-Regular.woff)",
);
document.fonts.add(await font.load());

const renderer = createRenderer({ target: document.body });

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

Compile the app's JSX for the kit, as with any adapter (Solid's universal mode, `@tv-ui/base/jsx-runtime`). The adapter makes the renderer's nodes itself and fills them through `@tv-stack/renderer/solid`; the app writes no `<view>` of its own.

`render` takes options as its third argument:

| Option | Default | What it does |
| --- | --- | --- |
| `fontFamily`, `fontSize` | `sans-serif`, 30 | The font of a `Text` without one, and of `measureText`. |
| `announcer` | `false` | Speaks `announce` messages and focused labels with the browser's speech synthesis. |
| `animate` | `true` | Animates `transition`s and list scrolls with `@tv-stack/renderer/animation`; reduced motion turns it off. |
| `scrollDuration` | 250 | How long a list takes to scroll to its focused child, in milliseconds. |

`tvstack(renderer, options)` makes the adapter alone, for `<HostProvider adapter={…}>`; its `keyDown(event)` takes the keys.

## What it provides

- `Box`, `Text`, `Focusable`, `List`, `VirtualList`, `Image`, `Overlay` and `FocusScope`: every host component of the contract, with the portable vocabulary mapped onto the renderer's node properties. State styles (`$focus`, `$hover`, `$pressed`, `$disabled`) are resolved here, and leaving a state restores the base look.
- Focus as the kit defines it: lists move along their axis, skip disabled children and `wrap`; focus given deep inside a list selects the child that holds it; a focus scope hears the keys left over and keeps the arrows with `trap`; an overlay's content ends the way out. A list scrolls its content (a translate layer, moved on the GPU) to the focused child: `auto` and `always` put it where the first child starts, `edge` moves as little as it takes, `none` never moves; a list whose children end before the stage's end (or its clipping parent's) does not scroll; one that reaches past it, scrolled to its end, leaves after its last child the inset it starts from (none at a clipping parent's end).
- The pointer (`usePointer`), through the canvas's pointer events: hover sets `$hover` and calls `onHover` without moving focus, a click or a tap focuses and presses, `onPointerDown` takes a press and gets its moves and its release, a right click reaches `onContextMenu`, and a press outside an overlay is reported.
- `measureText`, `openTextInput` (a hidden DOM input, as with `@tv-ui/adapter-solidtv`), `viewport`, `activeNode`, `hasFocusable`, `bounds`, `clipboard` (text), `frames` (the renderer's tickers) and `reducedMotion`.

## Differences from @tv-ui/adapter-solidtv

| | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-tvstack` |
| --- | --- | --- |
| Setup | `createRenderer()` / `createRendererWith([...])` | `render(app, createRenderer())` |
| Focus | @solidtv/solid's focus manager | the adapter's own, over the renderer's nodes |
| Text | MSDF atlas or Canvas | Canvas2D, a web font loaded first |
| Optional parts | one module each (`overlay`, `scroll`, `reveal`, …) | built in: overlay, focus scope, clipboard, frames; the others below are missing |
| `ref` | an `ElementNode` | a `Node` of @tv-stack/renderer |
| Library props on kit boxes | @solidtv/solid's, by declaration merging | none, except the few the blocks use (below) |

The blocks pass a few @solidtv/solid props to plain boxes: `src` and `onEvent` (`loaded`, `failed`) for a card's artwork, and `forwardStates` on a card, whose artwork draws the focus ring. The adapter honors these three, so the blocks draw as they do on `@tv-ui/adapter-solidtv`.

## Gaps

What `@tv-stack/renderer` does not have, and what the adapter does about it:

| Gap in the renderer | In the adapter |
| --- | --- |
| No rotation (translate and uniform scale only) | `rotation` is ignored; its conformance spec is skipped. |
| No image load or error events | The browser loads the image once more (from its cache, mostly) to call `onLoad` with its size and `onError`. |
| No SVG (images are decoded as bitmaps) | An SVG, such as an [Icon](/components/icon), is drawn to a bitmap at its box's size. |
| A node's `color` is a fill under its image, never a tint | An image's `color` tints the picture only: the picture is drawn to a bitmap multiplied by the color (once per color), so a tinted [Icon](/components/icon) draws no square. A cross-origin image served without CORS cannot be read back and stays untinted. |
| Images are stretched to their node | `contain` and `cover` are laid out from the image's size: letterboxed, or clipped. |
| Animations of `x`, `y`, `scale` and `alpha` only | A transition of `width`, `height`, `color` or `rotation` jumps. |
| A row or column puts every child at its start across the line | A box keeps its own `x` in a column (and `y` in a row), as the kit's contract says. |
| No layout callback | `onLayout` is checked after each frame. |
| Clips are rectangles | A rounded box clips its children to its square corners. |
| No hit-testing, keys or pointer | All in the adapter: the kit's focus model, and hit-testing over the nodes' boxes. |
| `./virtual` places items by a fixed size | `VirtualList` makes every item. |

What `@tv-ui/adapter-tvstack` does not provide yet: `scroll` (scroll bars and the wheel), `view` and `onScroll` (a long [Card Grid](/blocks/grid) makes every row), drag scrolling, the touch extension's gestures, `nearestVisible`, `focusVisible` (the focus look stays under the pointer) and the mouse cursor, and files in a paste. Components that use them do without, as on any adapter without them.

## Try it

`apps/tvstack` is a small screen of blocks (a top nav, a hero, two rails, a dialog) on this adapter, and a search screen at `#search`:

```bash
pnpm build
pnpm --filter tvstack-example dev
```

It opens at http://localhost:5175 (the search panel at http://localhost:5175/#search). The arrows, Enter and Escape drive it; the mouse hovers and clicks.

![A rail scrolled to its focused card](/images/adapter-tvstack/3-rail-scrolled.jpg)

![A dialog: focus in it, and back on More info when it closes](/images/adapter-tvstack/6-dialog.jpg)

![The search panel: focus on the last result of the first row, which stays in place](/images/adapter-tvstack/9-search.jpg)

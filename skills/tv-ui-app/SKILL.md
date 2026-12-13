---
name: tv-ui-app
description: Build or change an app made with tv-ui under apps/<name> (the OTT app is the example) - project layout, the Vite setup and the base path for GitHub Pages, routes with @solidjs/router for a TV (screen stack, remote Back, deep links, the 404 restore, focus given back on Back), screens made of @tv-ui/block, and adding the app to the gallery and the deploy. Use when asked to start a new app, add or change a screen or a route in apps/ott, or fix navigation, Back or deep links in an app.
---

# Build an app with tv-ui

Read `AGENTS.md` first. `apps/ott` is the working example of everything here, and its
configuration and improvements are the default for every new app (owner rule 2 in `AGENTS.md`).
An app takes them from tv-ui's shared app defaults (a setup function and a Vite preset, being built
as `@tv-ui/app`), never by copying files out of `apps/ott`. Until a part is in the shared defaults,
move it there rather than copy it, and put an improvement every app should get into the shared
defaults, not into one app. The paths below say where each part lives in the OTT app today.
Commands run from the repo root.

## Layout

```
apps/<name>/
  index.html        # the stage's host <div id="app">; picks WebGL or the Canvas2D fallback
  package.json      # private; "name": "<name>"; dev, build, preview, typecheck scripts
  tsconfig.json     # extends tsconfig.base.json, "declaration": false, paths to packages/*/src
  vite.config.js    # base path, the Solid JSX transform, hex colors, aliases to the sources
  public/fonts/     # the MSDF font atlas (and the .woff for the Canvas2D fallback)
  src/
    main.tsx        # renderer, fonts, focus manager, pointer; renders <Router>
    App.tsx         # the router's root layout: theme, the frame (`stage` from desktop.ts), scroll bars, remote Back
    router.tsx      # routes, typed paths, push / showSection / reset / back
    focus-memory.ts # gives the focus back when a screen is shown again
    data.ts state.ts
    screens/<Screen>.tsx
```

- The app depends on `@tv-ui/*` as `workspace:*`, `solid-js`, `@solidtv/solid`,
  `@solidtv/renderer`, `@solidjs/router` and `@solidjs/web` (a peer of the router). The kit
  packages never import the router or a renderer: routing is the app's own business.
- `tsconfig.json` sets `"declaration": false`: an app emits no types, and the router's inferred
  types cannot be named in a declaration.

## Vite and the base path

`apps/ott/vite.config.js` holds what the shared Vite preset gives every app:

- `solidJsx(...)` from `rolldown.shared.js` compiles the app's and the packages' `.tsx` (and
  `@solidtv/solid`'s `.jsx`, which also stays out of `optimizeDeps`).
- `hexColors` turns `"#rrggbbaa"` literals into the renderer's numbers.
- The `resolve.alias` list runs the packages from `src`, so a change to a block shows at once.
- Keep the router lean: alias `@solidjs/web/server-functions` (exact match) to
  `src/no-server-functions.ts`, a no-op stand-in (the one in `apps/ott` today; it belongs in the shared Vite preset). The router's root
  component reaches that module's client (subscribing to flight data at mount, form posts,
  redirect headers), so tree-shaking keeps it: about 13 KB min that only server functions use.
  An app on a static host has none. Do not alias `/server-functions/server` too: the router
  imports it lazily on the server only, and the alias would split the stub into its own eager
  chunk. Import the router only from `@solidjs/router` (its one client entry; nothing lighter
  exists), and use only `createRouter`, `defineRoute`, `useNavigate`, `useLocation` and
  `Router.paths`. Do not use `query`, `action`, `createAsync` against a server, or forms that
  post to `actionBase`: they need the real module.
- `base`: `OTT_BASE` if set; else, when `BASE_PATH` is set (the Pages build), the app's place in
  the site, `<BASE_PATH>/apps/<name>/preview/`; else `"./"`, so the build runs from any folder
  (a TV's local files). An absolute base is what lets a reload at a deep link find the scripts.

## Routes on a TV

The stage is a canvas: there are no `<a>` elements, so the router's link handling never applies.
Screens move with the router's `navigate` only. `@solidjs/router` 2.0.1 is the version for Solid
2 (`@solidtv/solid` lists it as an optional peer). Its parts used here are `createRouter`,
`defineRoute`, `useNavigate`, `useLocation`, `Router.match` and the typed `Router.paths`.

```tsx
// router.tsx (shape; see apps/ott/src/router.tsx)
export const appRoot = import.meta.env.BASE_URL.startsWith("/")
  ? import.meta.env.BASE_URL
  : location.pathname.replace(/[^/]*$/, "");

export const Router = createRouter({
  base: appRoot,
  routes: [
    { path: "/", component: Profiles },
    { path: "/home", component: Home },
    defineRoute({
      path: "/title/:id",
      info: { parent: () => "home" },
      component: (p) => (
        <Show when={p.location.pathname} keyed>
          {(_path) => <TitleScreen id={p.params.id} />}
        </Show>
      ),
    }),
    { path: "*", component: () => (replace(appRoot, 0), undefined) },
  ],
});
```

```tsx
// main.tsx: the root layout is the router's render-prop child
render(() => <Router>{(props) => <App>{props.children}</App>}</Router>);
```

Rules the OTT app follows:

- **One route per screen**, each path under `base: appRoot`. Two screens a section can switch
  between are two routes (`/movies`, `/series`), so each mounts anew and takes the focus.
- **Same route, other params** (another title, another episode): wrap the screen in a keyed
  `<Show>` on `p.location.pathname`, so it mounts again and `autofocus` runs.
- **URLs**: `Router.paths` builds them with the base: `paths.title(id)`. An optional param stops a
  call (`paths.watch(id)(episode)`; `paths.watch(id)(undefined)` writes `undefined`), so give such
  a route a small helper (`watchPath`). The root is `appRoot` (with its slash), not `paths()`.
- **Navigate from handlers**: `useNavigate()` only works during a component's setup. The root
  layout calls `bindNavigation()`, which keeps it for `push`, `showSection`, `reset` and `back`.
  The focus manager calls key handlers under an owner where Solid refuses signal writes: run
  navigation from a key handler with `runWithOwner(null, back)`, as `App.tsx` does (the kit's own
  components already call `onPress` and `onSelect` that way).
- **Screen stack**: `push(to)` opens a screen over this one, as a new history entry with
  `state: { ott: depth + 1 }`; `showSection(name)` and the other replaces keep the depth. The
  depth counts the entries the app added above the one it was opened at, read from
  `history.state.ott`.
- **Remote Back** (`onBack` and `onEscape` on the root frame, reached only when no block took the
  key): with a depth above 0, `history.back()`, so remote Back and the browser's Back are the same
  step. At depth 0 (a deep link), open the route's parent in place: each route names it in
  `info.parent` (typed by augmenting `RouteInfo`), found with `Router.match(location.pathname)`.
  Return `false` on a screen without a parent (Home, the profiles), so the key goes on to the
  platform.
- **Start over** (`reset`, after picking a profile): `history.go(-depth)`, then replace the first
  entry with the target once `popstate` has come, so Back from Home does not walk into the old
  screens.
- **Focus given back**: `focus-memory.ts` keeps, per history entry (depth and path), the way from
  the frame to the focused node (child indexes), from `activeElement`. When an entry that kept
  one is shown again, it focuses that node once it exists (up to two seconds, for a screen whose
  content loads late; a key pressed meanwhile cancels it). Where a long grid has not made the far
  row yet, the way stops at the row's stand-in (a focusable with nothing under it): it focuses that
  once, the grid makes the row, and the next try finds the card. The adapter's focus reveal (the
  `reveal` extension, `@tv-ui/adapter-solidtv/reveal`, first in the app's list) scrolls
  every list around the focus to show it and selects it there, so the page scrolls to a far row and
  the next arrow goes on from it. Owner rule 13 in `AGENTS.md`: on Back the screen is already at
  the right position on its first frame, focused on the item just opened, with no scroll animation
  and no focus transition; only the user's later moves animate. A restore that shows the screen at
  the top and then scrolls or fades the ring to the kept item breaks it. `push` and the replaces forget the target entry's focus, so a screen
  opened anew starts at its `autofocus`.
- **Cursor**: the adapter's pointer sets the canvas's cursor (`pointer` over what a click presses
  and over a scroll bar, `grab` and `grabbing` over a list that drags with `dragScroll`, the page's
  own elsewhere); the app adds nothing for it. To hide the cursor in key mode, use CSS with
  `!important` (`html[data-input="key"] canvas { cursor: none !important; }` in
  `apps/ott/index.html`), since the cursor the pointer sets is inline.
- **No page scroll**: the document never scrolls (`apps/ott/index.html`, `desktop.ts`); every
  scroll is inside the canvas. `createRouter` gets `scrollRestoration: false`, since there is no
  page scroll for the router to keep; the focus memory brings the list scroll back instead.
- **404 restore**: a static host has no file at `/preview/title/x`. GitHub Pages serves the
  site's `404.html`, which goes back to the app with `?route=title/x`
  (`website/src/pages/404.astro`). `router.tsx` puts the URL back with `history.replaceState`
  at module load, before the router reads it. An unknown path falls to the `*` route, which
  replaces it with the root. The 404 page's `location.replace` drops `history.state`, so on Pages
  a reload counts as depth 0: Back then opens the parent, and the kept focus (held in memory) is
  gone. Under `pnpm dev` a reload keeps the state and Back walks the history.

## Screens and blocks

A screen is a few blocks from `@tv-ui/block` (one subpath each, such as
`@tv-ui/block/rail`) and components from `@tv-ui/component` in a `Box` of the stage's size (`stage.width` x
`stage.height`, at least 1920x1080 on a TV or a desktop and 960x540 on a phone; see
`apps/ott/src/desktop.ts`). Give one
control `autofocus`. Put a top bar and the content in one vertical `List` (`screens/Shell.tsx`)
so Up and Down move between them. Read the block's docs page for its props and keys. Call
`push(paths.x(...))` from `onSelect` and `onPress`, and pass `back` to a block's `onBack`.

Layout follows the stage's size, never a fixed 1920x1080: on a desktop the stage grows with a wide
or tall window, and a hard-coded 1920 leaves an empty strip. Full-screen blocks (`HeroBanner`,
`TitleDetail`, `PlayerControls`, `ProfilePicker`, `TopNav`, `SideNav`) already default to the
stage through `useViewport()`; size the rest from `stage.width` and `stage.height` less `inset`
(the theme's `spacing.xl`, 64) on the sides. Backdrops cover the stage (cropped, never stretched);
request them at the stage's size, not the largest one. Rails run to the right edge; grids keep the
card size and add columns (`apps/ott/src/screens/Browse.tsx`); give a grid the width between the
insets (`stage.width - 2 * inset`) and its cards grow so the columns fill it, with the same space on
the left and the right. A screen scrolls as one page: a
grid screen puts its rows into the screen's list with `CardGrid flat`, so the top bar and the
heading scroll away with them under the one page scroll bar; never a grid that scrolls inside a
fixed box under a fixed header. The grid makes only the rows near the view (no prop; it needs the adapter's `reveal` extension), so a
catalog of any length costs the nodes of the rows on screen. Text keeps the theme's sizes.

**Every screen scrolls by default.** The root layout gives the app's bar once:
`<ScrollBarProvider enabled={showScrollBars()} bar={bars}>` (`apps/ott/src/App.tsx`, `bars` from
`apps/ott/src/scrollbars.ts`, undefined on a TV). Every block's list then draws it with no
`scrollBar` prop (a title's page, the search results, a grid or a settings list with a `height`, the
rails and the episodes), and a screen of the app draws it for its page list with `useScrollBar()`
(`screens/Shell.tsx`). Each screen taller than the window scrolls by the wheel, the bar, a drag and
a swipe; the keys still move the focus and the page follows it; a screen that fits never moves.
Give a page list at the top of the stage the screen's side inset (`spacing.xl`, 64) as its end
padding, so at its end the space below the last row is the space on its sides. Check every new
screen at a short window (1280x720), a phone held both ways and a tablet: it must scroll to its end
by every input, or fit.

## Phones and tablets

The OTT app runs on a phone or a tablet too (`isTouch` in `apps/ott/src/desktop.ts`: a coarse
pointer on something that is not a TV). What it does there, and what a new app gets by default (owner rule 2):

- **The stage is sized for the phone** (`stageFor`): 0.5 CSS pixels per stage pixel, so the theme's
  30px body text reads at 15px, and smaller when the window cannot hold 960x540 at that scale. A
  phone held upright (390x844) gets a stage about 960x2077, turned (844x390) 1688x780. At 1920x1080
  stage pixels it would draw 30px text at 6 CSS pixels. Screens must therefore lay out at 960 wide:
  no row wider than `stage.width` less the insets (the blocks shrink their text column, poster and
  avatars on a narrow stage; `Shell` drops the wordmark under 1200 wide).
- **The canvas has a pixel budget** (`pixelRatioFor`): at most 2 device pixels per CSS pixel and
  2560x1440 device pixels, set as `devicePhysicalPixelRatio`. A 3x phone held upright then holds a
  canvas of 780x1688 (1.3 million pixels, about 5 MB a buffer) instead of 1170x2532 (3 million,
  12 MB), and its text still reads sharp.
- **The page never moves**: `index.html` fixes the body (no pan, rubber band or pull to refresh),
  sets `maximum-scale=1, user-scalable=no`, and leaves `viewport-fit` at `auto`, so the browser
  keeps the page out of the notch and the home bar; the body's color fills those strips.
- **Turning the phone starts the app again** at the new size (`setupDesktop`): the renderer fixes
  its size when it starts. Only a new width counts: the browser's bars and the on-screen keyboard
  change the height alone, and the stage stays as it is under them.
- **Back to the remote**: the app adds `nearestVisible` (`@tv-ui/adapter-solidtv/focus-entry`,
  after `scroll`): after the mouse or a finger scrolled a rail, a key that enters that rail lands on
  the card that shows nearest the focus instead of scrolling back to the remembered one, and an
  arrow from a row the pointer scrolled out of view focuses the nearest row that shows in full
  (same column in a grid) without the screen jumping back. It also adds `focusVisible`
  (`@tv-ui/adapter-solidtv/focus-visible`): the focus ring hides while the mouse or a finger is in
  use and comes back at the next key; on a TV, with no pointer, it never runs. Leave
  it out to keep the default (the remembered card, scrolled into place).
- **Touch** comes from the adapter's `touch` extension, after `scroll` and `dragScroll`
  (`apps/ott/src/main.tsx`), and bars with `drag` and `show: "scroll"` (`apps/ott/src/scrollbars.ts`):
  a tap presses with no hover look, a swipe scrolls the list under it along its axis and glides,
  and the canvas takes every gesture. A TV loads neither. Load it on anything with a touch screen,
  told by what the device can do (`hasTouch`: `navigator.maxTouchPoints > 0` or
  `any-pointer: coarse`), never by its user agent or its size: a laptop with a mouse and a touch
  screen gets it too, keeps the desktop's stage and bars, and takes the mouse and the finger one
  after the other without a reload. The stage's size still follows the main pointer (`isTouch`).

Check a change on a phone with Chromium's device emulation (touch on, mobile on, dpr 3) at
390x844, 844x390, tablets at 768x1024, 820x1180, 1024x768, 1180x820 and 800x1280, a touch laptop
(a desktop window with `navigator.maxTouchPoints` above 0: wheel and swipe both scroll), and on a real phone with `pnpm --filter ott dev --host` and the LAN
URL it prints.

Keep the TV path free of resize work. A TV's window never changes, so `stage` is read once at
start and nothing tracks it: no resize listener, `ResizeObserver` or size signal that runs on a TV,
nothing per frame, no extra nodes or larger textures. The only resize handling is the reload in
`setupDesktop` on a desktop or a phone (the renderer fixes its size when it starts). Measure a layout change at
1920x1080 with the CPU throttled (frame times, node count, texture memory) before and after.

## Check it

```bash
pnpm --filter <name> typecheck
pnpm --filter <name> dev          # http://localhost:5174 for ott
BASE_PATH=/tv-ui pnpm --filter "website..." build
```

Then serve `website/dist` under `/tv-ui` with a server that answers a missing file with
`404.html`, as Pages does (`astro preview` does not), and in a browser at
`/tv-ui/apps/<name>/preview/`: open every screen; use the browser's Back and Forward; reload on a
deep link (`.../preview/watch/<id>/<episode>`) and press Escape until Home; go back from a title
to the rail and see the same card focused. `globalThis.__active()` (set in `main.tsx`) returns
the focused node, whose `announce` is its label.

Report the app's bundle size from `pnpm --filter <name> build` when a dependency changes. For
the OTT app with the router, the JS loaded at startup is `index`, `preload-helper` and `main`; a
`server-*.js` chunk is built but never fetched (it holds the router's server-only flash cookie
decoder).

## Gallery and deploy

Follow the `tv-ui-deploy` skill: an entry in `website/src/apps.ts`, the intro pages, the website's
`devDependencies` and the copy hook in `website/astro.config.mjs`, the 404 redirect for the
app's preview path, and the entry in the org's gallery. Give the app a docs page like
`website/src/content/docs/en/block/ott-demo.md` (and its `vi` twin).

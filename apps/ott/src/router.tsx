// The app's routes, on @solidjs/router. Each screen has a URL under the app's root (`appRoot`):
// /title/<id>, /watch/<id>/<episode>, /movies... The screen stack (push, Back, deep links, the 404
// restore, the focus given back on Back) is @tv-ui/app/router's: Back from /watch/<id> opened as a
// deep link leads to the title (`info.parent`), then home.
import { Show } from "solid-js";
import { createRouter, defineRoute } from "@solidjs/router";
import { createNavigation } from "@tv-ui/app/router";
import { Home } from "./screens/Home";
import { Browse } from "./screens/Browse";
import { TitleScreen } from "./screens/TitleScreen";
import { Player } from "./screens/Player";
import { Search } from "./screens/Search";
import { Settings } from "./screens/Settings";
import { Message } from "./screens/Message";
import { Profiles } from "./screens/Profiles";

export type Section = "home" | "movies" | "series" | "search" | "settings";

/** The app's screen stack: `push`, `back`, `reset` and the router's root layout (`nav.Frame`). */
export const nav = createNavigation({ match: (path) => Router.match(path) });

/** The URL the app is served from, ending in "/". */
export const appRoot = nav.root;

const home = () => "home";

export const Router = createRouter({
  base: appRoot,
  // The document never scrolls (@tv-ui/app's page): every scroll is in the canvas, so no page scroll to keep.
  scrollRestoration: false,
  routes: [
    { path: "/", component: Profiles },
    { path: "/home", component: Home },
    { path: "/movies", component: () => <Browse kind="movies" />, info: { parent: home } },
    { path: "/series", component: () => <Browse kind="series" />, info: { parent: home } },
    { path: "/search", component: Search, info: { parent: home } },
    { path: "/settings", component: Settings, info: { parent: home } },
    // Keyed on the path: another title (or episode) is a new screen, which takes the focus again.
    defineRoute({
      path: "/title/:id",
      info: { parent: home },
      component: (p) => (
        <Show when={p.location.pathname} keyed>
          {(_path) => <TitleScreen id={p.params.id} />}
        </Show>
      ),
    }),
    defineRoute({
      path: "/watch/:id/:episode?",
      info: { parent: (p) => `title/${encodeURIComponent(p.id!)}` },
      component: (p) => (
        <Show when={p.location.pathname} keyed>
          {(_path) => <Player id={p.params.id} episodeId={p.params.episode} />}
        </Show>
      ),
    }),
    defineRoute({
      path: "/message/:kind",
      matchFilters: { kind: ["downloads", "offline"] },
      info: { parent: () => "settings" },
      component: (p) => <Message kind={p.params.kind as "downloads" | "offline"} />,
    }),
    // Any other path opens the profiles.
    { path: "*", component: () => (nav.replace(appRoot, 0), undefined) },
  ],
});

/** Typed URLs of the screens, under the root: `paths.title(id)`, `paths.watch(id, episode)`. */
export const paths = Router.paths;

/** The player's URL: `paths.watch(id)`, or with an episode (or "trailer"). */
export const watchPath = (id: string, episode?: string) => (episode === undefined ? paths.watch(id) : paths.watch(id)(episode));

export const { push, reset, back } = nav;

/** Shows a top-bar section in place of the current screen; Back from it leads home. */
export const showSection = (section: Section) => nav.replace(appRoot + section);

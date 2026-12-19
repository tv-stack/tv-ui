---
title: Back
description: How Back works on every platform a tv-ui app runs on - the remote's Back on LG webOS and Samsung Tizen, Escape and Backspace, the browser's Back, the mouse's back button, the desktop's shortcuts, a phone's Back gesture - as one path from @tv-ui/app/router - the open layer closes first, then the screen goes back, and on the first screen a TV's app asks, then exits.
group: Guide
order: 1.55
---

Every platform has its own ways to go back: a remote's Back key, a keyboard's Escape, the browser's Back button, a mouse's back button, a phone's Back gesture. In an app on `@tv-ui/app/router` (`createNavigation` and `nav.Frame`, see [New app](/docs/new-app)) each of them is one Back, and every Back takes the same path:

1. The focused control, which keeps a key it uses: a field that is editing keeps Backspace and closes its keyboard on Back.
2. The open layer: a dialog, a sheet, a menu, a popover, a full-screen viewer or player drawn as a `Layer`. It closes and gives the focus back to what opened it.
3. The screen: `nav.back()` goes to the previous history entry, or to the route's `info.parent` on the entry the app was opened at (a deep link). The focus comes back to the card that opened the screen, on the first frame.
4. On the first screen: a TV's app asks before it exits ([below](#asking-before-it-exits)), then calls `exit`; anywhere else the key is left unhandled.

Nothing to wire: `nav.Frame` does it. Nothing runs per frame, and a TV pays one key test per key.

## Platforms

| Platform | Ways to go back | On the first screen |
| --- | --- | --- |
| LG webOS | The remote's Back (`GoBack`, key code 461; an old engine sends the code alone). | Asks, then `webOS.platformBack()` (`PalmSystem.platformBack()` without webOSTV.js): back to where the app was opened from. |
| Samsung Tizen | The remote's Return (`XF86Back`, key code 10009). It needs no `tizen.tvinputdevice.registerKey`. Exit is the TV's own and closes the app. | Asks, then `tizen.application.getCurrentApplication().exit()`. |
| Android TV, Fire TV, other boxes | Back as the app's shell or browser sends it to the page: Escape (the `tvs` phone shell), `GoBack` or `BrowserBack`. | Left unhandled: the shell closes the app. |
| A browser on a desktop | Escape; Backspace (not while text is typed); the browser's Back button; Alt+Left, and Cmd+[ or Cmd+Left on a Mac (not while text is typed); the mouse's back button. | Nothing: the app stays on its first screen. |
| A browser on a phone or a tablet | Android's Back button or gesture, iOS's swipe from the edge: the browser's Back (`popstate`). | The browser leaves the app's page, as on any site. |
| A desktop app (`tvs build mac`, `windows`, `linux`) | Escape, Backspace, Alt+Left, Cmd+[ and Cmd+Left, the mouse's back button: there is no browser bar, and the app hears them itself. | Nothing. |
| A phone app (`tvs build android`, `ios`) | Android's Back button or gesture, sent to the page as Escape by the app's shell; on iOS a swipe from the left edge, sent the same way. | Android: left unhandled, so the shell closes the app. iOS: nothing (an iOS app does not close itself). |

The browser's own Back (its button, a phone's gesture, its shortcuts) moves the history before the app hears it. The frame then sends Back down the same path: when a layer or a screen takes it, the router steps forward again, so the screen and its URL stay and only the layer closes; when it reaches `nav.back()`, the router shows the entry the browser went to. The mouse's back button and the desktop's shortcuts are taken before the browser acts on them, and a browser that goes back anyway is held for 500 ms, so one press is one step.

### LG webOS: `disableBackHistoryAPI`

Set `"disableBackHistoryAPI": true` in the app's `appinfo.json` (the `tvs` CLI's webOS package does, unless `webos.disableBackHistoryAPI` is `false`). Without it webOS goes back in the page's history on Back by itself, beside the app's own Back: one press would go back twice, and on the first screen webOS would not hand the key to the app.

### Samsung Tizen

The Return key reaches the page without `registerKey` (only the media and color keys need it). Keep `hwkey-event="enable"` in `config.xml` (the `tvs` CLI's Tizen package sets it).

## Asking before it exits

Back on the first screen of a TV's app opens a question before the app leaves: an [Alert Dialog](/components/alert-dialog) as it looks by default, a dark rounded panel with its title and description centered (a long description wraps, each line centered), and two buttons side by side under them, as wide as the panel together: **Cancel** on the left in gray, **Exit** on the right in the theme's text color (white with dark text on the dark theme). There is no drag pill, on a TV, a desktop or a touch screen. The focus is on Cancel, so a Back pressed once too often does not close the app; focus shows as the ring around the button, never a scale:

- OK on Cancel, or Back again, closes the question, and the focus goes back to where it was (the card on the first screen).
- Right moves to Exit; OK on it leaves the app (`exit`).

<tv-preview name="app/back/exitConfirm"></tv-preview>

It shows where the app can exit: on LG webOS and Samsung Tizen with the default `exit` (`canExit()` from `@tv-ui/app/back`), and anywhere with an `exit` of the app's own. In a browser, Back on the first screen goes on to the browser, unasked. It is drawn above the app with the adapter's `overlay` extension, which `startSolidTV` and `startVieStack` turn on; under an adapter without one the app exits at once, as with `confirmExit: false`.

Its texts are English by default. Give them in the app's language, as an object or as a function read each time it opens, so a language switch shows:

```tsx
import { createNavigation } from "@tv-ui/app/router";
import { t } from "./i18n";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  confirmExit: () => ({
    title: t("exit.title"),
    description: t("exit.description"),
    exit: t("exit.exit"),
    cancel: t("exit.cancel"),
  }),
});
```

| Text | Default |
| --- | --- |
| `title` | `Exit` |
| `description` | `Are you sure you want to exit?` |
| `exit` | `Exit` |
| `cancel` | `Cancel` |

The question is `ExitConfirm` from `@tv-ui/app/exit-confirm` (`open`, `onOpenChange`, `onExit`, `text`), for an app that builds its own frame.

## Options

```tsx
import { createNavigation } from "@tv-ui/app/router";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  // Exit at once, without the question.
  confirmExit: false,
  // Leave the mouse's back button and Alt+Left to the browser.
  backButtons: false,
});
```

| Option | What it does | Default |
| --- | --- | --- |
| `exit` | Leaves the app, from Back on the first screen (no entry the app added and no `info.parent`), once the question is answered. Return `true` when it did. `false` leaves the key unhandled everywhere. | `exitApp`: webOS's `platformBack`, Tizen's `exit`, elsewhere nothing (the key goes on) |
| `confirmExit` | The question before `exit`: its texts (an object, or a function read each time it opens). `false` exits at once. | on, in English, where the app can exit |
| `backButtons` | The mouse's back button (`mouse`) and the desktop's Back shortcuts (`shortcuts`), sent down the same path. `false`, or `{ mouse: false }` and `{ shortcuts: false }`, leaves them to the browser. | both on |

`exitApp`, `canExit`, `sendBack` (Back down the focus path as an Escape key, returning whether something took it) and `listenBackButtons` are exported from `@tv-ui/app/back` for an app without the router: `AppFrame`'s `onBack` returns `false` on its first screen, and the app calls `exitApp()` there.

## In a component

A layer closes on Back by itself (`Layer`'s `onBack`, which a Dialog, a Sheet, a Menu, a Popover and a Select use): Back, Escape and Backspace with no modifier, left over inside it, close it. A screen that has a step of its own before it leaves (a search box that clears, a player whose controls hide first) takes the key in its `onKeyDown` and returns `true`; whatever it leaves goes on to the frame. Never call `history.back()` from a screen: `nav.back()` keeps the count of the entries the app added.

## Check it

On every platform: open a card, open a dialog on its screen, press Back once (the dialog closes, the screen stays), press it again (the screen goes back and the card that opened it is focused), and press it on the first screen (a TV's app asks: Back again keeps it open, Exit leaves). In a browser do the same with its Back button and with the mouse's back button. The shared feature suite runs these specs on both adapters (`back:` in `test/features.tsx`).

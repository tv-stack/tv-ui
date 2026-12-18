// Slides for a HeroBanner: dots, a row of thumbnails, swipes and turning on by itself. Opt-in: an app
// that shows one featured title ships none of it.
import { For, Show, createEffect, createSignal, onCleanup, untrack, type Element } from "solid-js";
import { hoverColor, hoverWidth, imageRing, noImageRing, stateLabel, withAlpha } from "@tv-ui/core";
import { Box, Focusable, List, useActiveNode, useFocus, useHost, useTheme, type HostNode, type HostPointerEvent } from "@tv-ui/component";
import { Artwork } from "../../card";
import { tileStyle } from "../../shared/style";
import { HeroPicture } from "../picture";
import { heroThumbSize } from "../../shared/layout";
import type { HeroSlidesContext, HeroSlidesFeature, HeroSlidesParts } from "../HeroBanner";

export type { HeroSlidesContext, HeroSlidesFeature, HeroSlidesParts } from "../HeroBanner";

export interface HeroSlidesOptions {
  /** A finger's swipe (or a mouse's drag) sideways over the banner turns to the next or the previous slide. Default `true`. */
  swipe?: boolean;
  /** One dot per slide under the actions, the current one a long pill in the accent. Default `true`. */
  dots?: boolean;
  /** What a thumbnail announces. Default "Slide 2 of 5". The current one adds ", selected". */
  label?: (index: number, count: number) => string;
  /**
   * How long the backdrop takes to crossfade to the next slide's picture, in milliseconds, on the
   * theme's `motion.easing`, once that picture is in. `0` switches at once. Default twice the theme's
   * `motion.duration` (400 ms). Under reduced motion it always switches at once. Read once.
   */
  crossfade?: number;
}

// A finger moves this far (stage pixels) before a press is a swipe, and this far in all to turn.
const SLOP = 12;
const TURN = 64;

/**
 * Slides for a {@link HeroBanner}: give it as `slides={heroSlides()}` with the banner's `thumbnails`
 * (or `count`), `index` / `onIndexChange` and the app's props for the slide shown. Adds the dots, a
 * row of thumbnails (Down from the actions; OK or a click turns to a slide; the current one ringed in
 * the accent, the focused one in the focus ring alone), swipes, a backdrop that keeps the last picture until the next one is in, and, with the
 * banner's `interval`, turning on by itself while the focus is not in the banner (it needs the
 * adapter's `parentNode` and `activeNode`, from its `focusScope` extension, to tell; `@tv-ui/app`
 * turns it on). Options are read once.
 */
export function heroSlides(options: HeroSlidesOptions = {}): HeroSlidesFeature {
  return (c) => slidesOf(c, options);
}

function slidesOf(c: HeroSlidesContext, options: HeroSlidesOptions): HeroSlidesParts {
  const theme = useTheme();
  const host = useHost();
  const active = useActiveNode();
  const focus = useFocus();
  const props = c.props;
  const [own, setOwn] = createSignal(untrack(() => props.defaultIndex ?? 0));
  const count = () => props.count ?? props.thumbnails?.length ?? 0;
  const index = () => Math.max(0, Math.min(count() - 1, props.index ?? own()));
  const select = (i: number) => {
    if (i === index() || i < 0 || i >= count()) return;
    setOwn(i);
    props.onIndexChange?.(i);
  };
  const step = (by: 1 | -1) => count() > 1 && select((index() + by + count()) % count());

  let root: HostNode | undefined;
  let last: HostNode | undefined;
  // Inside the banner, the header (the menu bar over it) left out: its focus does not stop the slides.
  const within = (node: HostNode | null) => {
    const header = c.header();
    for (let n = node; n; n = host.parentNode?.(n) ?? null) {
      if (n === root) return true;
      if (n === header) return false;
    }
    return false;
  };
  const [pressed, setPressed] = createSignal(false, { ownedWrite: true });
  const focused = () => within(active());
  // The focus last held inside, given back when a press on the swipe surface takes it.
  createEffect(active, (node) => {
    if (node && node !== root && within(node)) last = node;
  });
  // Turns on by itself, from the last turn, while nobody is in the banner.
  createEffect(
    () => (props.interval && count() > 1 && !focused() && !pressed() ? [props.interval, index()] : null),
    (run) => {
      if (!run) return;
      const timer = setTimeout(() => step(1), run[0]);
      return () => clearTimeout(timer);
    },
  );

  const thumb = heroThumbSize(theme);
  const label = (i: number) => stateLabel(options.label?.(i, count()) ?? `Slide ${i + 1} of ${count()}`, i === index(), "selected");
  // One look at a time: the focus ring on the focused thumbnail, else the hover ring under the pointer,
  // else the accent ring on the current slide's. Each is the picture's own ring, tight to it, in one
  // style sheet, so two never show together.
  const sheet = (current: boolean) => ({ ...tileStyle(theme, { border: current ? imageRing(theme, c.accent()) : noImageRing(theme) }), $hover: { border: imageRing(theme, hoverColor(theme), hoverWidth(theme)) } });
  const thumbnails = () => (
    <List align="center" gap={theme.spacing.sm} height={thumb.height} selected={index()}>
      <For each={props.thumbnails}>
        {(src, i) => (
          <Focusable width={thumb.width} height={thumb.height} radius={theme.radius.sm} style={sheet(i() === index())} label={label(i())} onPress={() => select(i())}>
            <Artwork src={src} width={thumb.width} height={thumb.height} radius={theme.radius.sm} />
          </Focusable>
        )}
      </For>
    </List>
  );
  const dot = theme.spacing.xs;
  const dots = () => (
    <Box direction="row" align="center" gap={dot} height={dot}>
      <Show when={options.dots ?? true}>
        <For each={Array.from({ length: count() }, (_, i) => i)}>
          {(i) => <Box width={i === index() ? 3 * dot : dot} height={dot} radius={dot / 2} color={i === index() ? c.accent() : withAlpha(theme.colors.foreground, 0.4)} />}
        </For>
      </Show>
    </Box>
  );
  // The dots at the left, the thumbnails at the right, under the actions: Down goes to the thumbnails.
  const actions = (row: Element): Element => (
    <Show
      when={props.thumbnails?.length}
      fallback={
        <>
          {row}
          {dots()}
        </>
      }
    >
      <List orientation="vertical" gap={theme.spacing.md}>
        {row}
        <Box direction="row" align="center" justify="space-between" width={c.rowWidth()}>
          {dots()}
          {thumbnails()}
        </Box>
      </List>
    </Show>
  );

  // The backdrop: at most two pictures, the one shown and the next above it. The next one waits,
  // drawn at alpha 0, until its picture is in, then fades in over the one shown (a crossfade: the one
  // under stays whole, so no frame shows the fill between them), which then goes. A slide picked while
  // a fade runs waits for it to end; one picked while the next is still loading takes its place.
  // Reduced motion as `useReducedMotion` reads it (the theme's or the platform's), without its module.
  const reduced = () => !!theme.motion.reduced || !!host.reducedMotion?.();
  const crossfade = untrack(() => options.crossfade);
  const fadeTime = () => (reduced() ? 0 : (crossfade ?? 2 * theme.motion.duration));
  interface Picture {
    id: number;
    src: string;
    /** `"wait"` until its picture is in, `"fade"` while it fades in, `"in"` once it shows whole. */
    state: "wait" | "fade" | "in";
    /** Shown at once when it is in: the first picture, or no fade. Fixed when made. */
    instant: boolean;
  }
  const [pictures, setPictures] = createSignal<Picture[]>([], { ownedWrite: true });
  let made = 0;
  let failed: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  const next = (src: string, under: Picture | undefined): Picture => ({ id: ++made, src, state: "wait", instant: !under || fadeTime() <= 0 });
  const advance = () => {
    const src = untrack(() => props.image);
    const list = pictures();
    const top = list[list.length - 1];
    if (!src || src === failed || src === top?.src || top?.state === "fade") return;
    if (!top) setPictures([next(src, undefined)]);
    else if (top.state === "wait") setPictures([...list.slice(0, -1), next(src, list[0] === top ? undefined : list[0])]);
    else setPictures([top, next(src, top)]);
  };
  createEffect(
    () => props.image,
    () => advance(),
  );
  const shown = (picture: Picture, src: string | undefined) => {
    const list = pictures();
    if (list[list.length - 1]?.id !== picture.id) return;
    if (!src) {
      // It failed: the one under stays.
      failed = picture.src;
      setPictures(list.slice(0, -1));
      return;
    }
    failed = undefined;
    if (picture.instant || list.length === 1) {
      setPictures([{ ...picture, state: "in" }]);
      return advance();
    }
    setPictures([list[0]!, { ...picture, state: "fade" }]);
    clearTimeout(timer);
    timer = setTimeout(() => {
      setPictures((now) => (now[now.length - 1]?.id === picture.id ? [{ ...picture, state: "in" }] : now));
      advance();
    }, fadeTime());
  };
  const backdrop = (
    <Box width={c.width()} height={c.backdropHeight()} color={theme.colors.surface}>
      <For each={pictures()} keyed={(p) => p.id}>
        {(picture) => (
          <HeroPicture
            src={picture().src}
            width={c.width()}
            height={c.backdropHeight()}
            position={props.imagePosition}
            alpha={picture().state === "wait" ? 0 : 1}
            transition={picture().instant ? undefined : { duration: fadeTime(), easing: theme.motion.easing }}
            onSize={(w, h) => {
              const list = pictures();
              if (list[list.length - 1]?.id === picture().id) c.onBackdropSize(w, h);
            }}
            onShown={(src) => shown(picture(), src)}
          />
        )}
      </For>
    </Box>
  );

  let press: { x: number; y: number; moved: boolean } | null = null;
  const wrap = (content: Element): Element => (
    <Focusable
      ref={(n: HostNode) => (root = n)}
      width={c.width()}
      height={c.height()}
      // A press on the surface takes the focus on some adapters: it goes back where it was.
      onFocusChange={(on) => {
        if (on) queueFocus();
      }}
      onPointerDown={(e: HostPointerEvent) => {
        if (options.swipe === false) return false;
        press = { x: e.x, y: e.y, moved: false };
        setPressed(true);
        return true;
      }}
      onPointerMove={(e: HostPointerEvent) => {
        if (!press) return false;
        const dx = e.x - press.x;
        const dy = e.y - press.y;
        if (!press.moved) {
          if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return false;
          // Mostly up or down: the page scrolling, not a swipe.
          if (Math.abs(dy) > Math.abs(dx)) {
            press = null;
            setPressed(false);
            return false;
          }
          press.moved = true;
        }
        return true;
      }}
      onPointerUp={(e) => {
        const p = press;
        press = null;
        setPressed(false);
        if (!p || !p.moved || e.canceled) return;
        const dx = e.x - p.x;
        if (Math.abs(dx) >= TURN) step(dx < 0 ? 1 : -1);
      }}
    >
      {content}
    </Focusable>
  );
  const queueFocus = () => {
    const to = last && within(last) ? last : undefined;
    if (to) focus(to, { instant: true });
    else if (root) {
      const inside = host.childNodes?.(root)?.[0];
      if (inside) focus(inside, { instant: true });
    }
  };

  return { backdrop, actions, wrap };
}

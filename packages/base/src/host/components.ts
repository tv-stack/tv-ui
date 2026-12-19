import { createComponent, merge, untrack, type Component, type Element } from "solid-js";
import { HOVER_FILL_TINT, hoverRing, isSheer, pressAlpha, pressFill, type ThemeTokens } from "@tv-ui/core";
import { useProvidedTheme } from "../theme/Theme";
import { useHost } from "./context";
import { isEditingText } from "./dom";
import type {
  AnnounceOptions,
  BoxStyleSheet,
  FocusOptions,
  BoxProps,
  FocusableProps,
  FocusScopeProps,
  HostNode,
  HostAdapter,
  HostAdapterExtension,
  HostClipboard,
  HostLinks,
  HostLayout,
  HostImageProps,
  HostLiveTextureProps,
  HostBackdropProps,
  ListProps,
  OverlayProps,
  PointerOptions,
  TextFont,
  TextInputHandle,
  TextInputSession,
  TextProps,
  VirtualListProps,
} from "./types";

/** A rectangle, drawn by the active adapter. See {@link BoxProps}. */
export function Box(props: BoxProps): Element {
  return createComponent(useHost().Box, props);
}

/** One run of text, drawn by the active adapter. */
export function Text(props: TextProps): Element {
  return createComponent(useHost().Text, props);
}

/** How far a component's own hover tint moves a fill toward the theme's `foreground` or `background` (`hoverTint`): a Menu's items, a Switch's track, a Checkbox's box. */
export const HOVER_TINT = HOVER_FILL_TINT;

// The theme's pointer looks (hover and press), set by the first `usePointer`: an app without a
// pointer (a TV with its remote alone) never shows them, so it carries none of this code.
let pointerLook: ((style: BoxStyleSheet, theme: ThemeTokens, alpha: number | undefined) => BoxStyleSheet) | undefined;

const themeHover = (style: BoxStyleSheet, theme: ThemeTokens): BoxStyleSheet => {
  const own = style.border;
  // A frame drawn inside the edge (a Select's) takes the hover's color at its own width: one border, never two.
  if (own && own.width > 0 && own.offset === undefined) return { ...style, $hover: { border: { width: own.width, color: theme.colors.mutedForeground } } };
  // A theme's own hover look (`focus.hover`, such as core's `hoverFill`) gives a fill and draws no ring.
  const look = theme.focus.hover;
  if (look) {
    const color = look(style.color, theme);
    return color === undefined ? style : { ...style, $hover: { color } };
  }
  // Any other gets the hover ring outside it; its base value takes the ring off again when the pointer leaves.
  const ring = hoverRing(theme);
  return { ...style, border: own ?? { ...ring, width: 0 }, $hover: { border: ring } };
};

const themeLook = (style: BoxStyleSheet, theme: ThemeTokens, alpha: number | undefined): BoxStyleSheet => {
  const hovered = style.$hover ? style : themeHover(style, theme);
  if (style.$active) return hovered;
  // Pressed, the whole control fades a step (its ring and content too), and one with no solid fill of
  // its own takes the press fill, which a focus fill wins over (states order); its base values give them back.
  const base = style.alpha ?? alpha ?? 1;
  const faded = base * pressAlpha(theme);
  return { ...hovered, alpha: base, $active: isSheer(style.color) ? { alpha: faded, color: pressFill(theme) } : { alpha: faded } };
};

/**
 * A box that takes focus and is pressed with Enter or a pointer click. Under a theme, once
 * {@link usePointer} runs, a style sheet without a `$hover` look gets the theme's, which the pointer
 * shows on the focusable under it while it does not hold the focus: the hover ring (core's
 * `hoverRing`), drawn outside the control like the focus ring, thinner and fainter (`colors.hover`), so
 * nothing moves or resizes and hover never looks like focus. A control with its own border drawn inside
 * its edge (a Select's frame) turns that border `mutedForeground` at the same width instead, so no
 * border thickens or doubles. A theme with its own `focus.hover` (core's `hoverFill`: the fill tinted
 * {@link HOVER_TINT} toward `foreground`, a clear one a faint `foreground`) draws no ring: the control
 * takes the fill it gives, or no hover look. The focused control shows its focus look alone.
 *
 * A style sheet without an `$active` look gets the theme's press look too: while the pointer presses
 * the control (a finger down, the mouse's main button held; the adapter's `$active` state), the whole
 * control shows at `focus.pressAlpha` of its alpha (core's `pressAlpha`, 0.72 by default), and one with
 * no solid fill of its own (its `color` clear or translucent: a nav item, a glass button) takes `colors.pressed` (else
 * `secondary`) meanwhile. A focused control keeps its focus fill and still fades, so it shows the press. It goes when the press ends, is
 * cancelled or turns into a drag or a swipe. Nothing scales or moves.
 */
export function Focusable(props: FocusableProps): Element {
  const theme = useProvidedTheme();
  // Whether it has a style sheet is read once.
  if (!theme || !untrack(() => props.style)) return createComponent(useHost().Focusable, props);
  return createComponent(
    useHost().Focusable,
    merge(props, {
      get style() {
        const style = props.style;
        return style && pointerLook && !(style.$hover && style.$active) ? pointerLook(style, theme, props.alpha as number | undefined) : style;
      },
    }),
  );
}

/** The adapter's focus group, laid out in one line. Exported from the kit as `List`. */
export function HostList(props: ListProps): Element {
  return createComponent(useHost().List, props);
}

/** The adapter's virtualised focus group. Exported from the kit as `VirtualList`. */
export function HostVirtualList<T>(props: VirtualListProps<T>): Element {
  return createComponent(useHost().VirtualList as (p: VirtualListProps<T>) => Element, props);
}

/**
 * Speaks `message` through the platform's screen reader, when one is on. Call it during
 * setup (it reads the adapter from context) and keep the function: `const say = useAnnounce()`.
 */
export function useAnnounce(): (message: string, options?: AnnounceOptions) => void {
  const host = useHost();
  return (message, options) => host.announce(message, options);
}

/** Moves focus to a node from a `ref`. Call during setup and keep the function, like {@link useAnnounce}. */
export function useFocus(): (node: HostNode, options?: FocusOptions) => void {
  const host = useHost();
  return (node, options) => host.focus(node, options);
}

/**
 * Turns on mouse and pointer input (an LG Magic Remote, a desktop mouse, touch) for the app:
 * hovering a component gives it the `$hover` state and leaves the focus where it is, a click
 * focuses it and presses it like Enter, and the wheel moves lists like the arrow keys. Call it once, inside the app, under the adapter's focus manager.
 * It also turns on the theme's hover and press looks on every {@link Focusable} rendered after it
 * (the hover ring or its frame's color; the press's fade), so call it before the screens render. Components keep working with the remote
 * alone when it is never called, and carry none of the hover look's code.
 */
export function usePointer(options: PointerOptions = {}): void {
  pointerLook = themeLook;
  useHost().usePointer(options);
}

/**
 * Measures text as the adapter draws it: returns `(text, font) => width`, in stage pixels. Call it
 * during setup and keep the function, like {@link useAnnounce}.
 */
export function useMeasureText(): (text: string, font: TextFont) => number {
  const host = useHost();
  return (text, font) => host.measureText(text, font);
}

/**
 * Opens the platform's text entry (on-screen keyboard, input method, paste) for a field: returns
 * `(session) => handle | null`. Call it during setup and keep the function; call the function from
 * the key or click that starts editing. See {@link HostAdapter.openTextInput}.
 */
export function useTextInput(): (session: TextInputSession) => TextInputHandle | null {
  const host = useHost();
  return (session) => host.openTextInput(session);
}

/**
 * Draws its children above the whole app, at stage coordinates (see {@link OverlayProps}). Nothing
 * when the adapter has no overlay.
 */
export function Overlay(props: OverlayProps): Element {
  const host = useHost();
  return host.Overlay ? createComponent(host.Overlay, props) : null;
}

/**
 * Where a node is on the stage: returns `(node) => layout | null` (null when the adapter cannot
 * tell). Call it during setup and keep the function, like {@link useAnnounce}.
 */
export function useBounds(): (node: HostNode) => HostLayout | null {
  const host = useHost();
  return (node) => host.bounds?.(node) ?? null;
}

/**
 * A box that holds focus for a layer (see {@link FocusScopeProps}). A plain {@link Box} when the
 * adapter has no focus scope: no keys, no trap.
 */
export function FocusScope(props: FocusScopeProps): Element {
  const host = useHost();
  return createComponent((host.FocusScope ?? host.Box) as Component<FocusScopeProps>, props);
}

/** The stage's size: returns `() => { width, height }` (1920x1080 when the adapter cannot tell). Call it during setup. */
export function useViewport(): () => { width: number; height: number } {
  const host = useHost();
  return () => host.viewport?.() ?? { width: 1920, height: 1080 };
}

/** The node that has focus now: returns `() => node | null`. Call it during setup and keep the function. */
export function useActiveNode(): () => HostNode | null {
  const host = useHost();
  return () => host.activeNode?.() ?? null;
}

/**
 * Returns whether the focus look shows: `false` while the pointer is in use under an adapter that
 * hides it then (`focusVisible`), else always `true`. A component that draws a focus look from its
 * own focus state (a border, a text color, a caret) draws it only while this is `true`; focus itself
 * and what the keys do never depend on it. Call it during setup.
 */
export function useFocusVisible(): () => boolean {
  const host = useHost();
  return () => host.focusVisible?.() ?? true;
}

/**
 * Returns `(node) => boolean`: whether giving the node focus lands on something focusable, without
 * moving focus. `true` when the adapter cannot tell. Call it during setup.
 */
export function useHasFocusable(): (node: HostNode) => boolean {
  const host = useHost();
  return (node) => host.hasFocusable?.(node) ?? true;
}

/**
 * Draws an image in a box (see {@link HostImageProps}). Nothing when the adapter has no images: check
 * with {@link useHasImages} to draw a fallback instead.
 */
export function HostImage(props: HostImageProps): Element {
  const host = useHost();
  return host.Image ? createComponent(host.Image, props) : null;
}

/** Whether the adapter draws images. Call it during setup. */
export function useHasImages(): boolean {
  return !!useHost().Image;
}

/**
 * Draws a {@link LiveSource}'s pixels in a box (see {@link HostLiveTextureProps}). Nothing when the
 * adapter has no live textures: check with {@link useHasLiveTexture}.
 */
export function HostLiveTexture(props: HostLiveTextureProps): Element {
  const host = useHost();
  return host.LiveTexture ? createComponent(host.LiveTexture, props) : null;
}

/**
 * Draws a box as a blur of what is behind it (see {@link HostBackdropProps}). Nothing when the adapter
 * has no backdrops: check with {@link useHasBackdrop}.
 */
export function HostBackdrop(props: HostBackdropProps): Element {
  const host = useHost();
  return host.Backdrop ? createComponent(host.Backdrop, props) : null;
}

/** Whether the adapter draws backdrops (its `backdrop` extension). Call it during setup. */
export function useHasBackdrop(): boolean {
  return !!useHost().Backdrop;
}

/** Whether the adapter draws live textures (its `liveTexture` extension). Call it during setup. */
export function useHasLiveTexture(): boolean {
  return !!useHost().LiveTexture;
}

/** The adapter's clipboard, or `null` when it has none. Call it during setup. */
export function useClipboard(): HostClipboard | null {
  return useHost().clipboard ?? null;
}

/** The adapter's links (the `links` extension's), or `null` when it has none. Call it during setup. */
export function useLinks(): HostLinks | null {
  return useHost().links ?? null;
}

/**
 * Holds a CSS cursor on the app's canvas over hover's cursor (e.g. `"ew-resize"` while dragging),
 * or releases it when called with `undefined`. Call it during setup and keep the function.
 */
export function useCursor(): (cursor?: string) => void {
  const host = useHost();
  return (cursor) => host.setCursor?.(cursor);
}

/**
 * Returns `() => boolean`: whether a platform text input (or DOM text field) is actively being
 * edited, so global shortcuts can avoid hijacking typing. Call it during setup.
 */
export function useIsEditingText(): () => boolean {
  const host = useHost();
  return () => (host.isEditingText ? host.isEditingText() : isEditingText());
}

/** `adapter` with `extensions` added, in order: `extendAdapter(solidtv, overlay, clipboard)`. */
export function extendAdapter(adapter: HostAdapter, ...extensions: HostAdapterExtension[]): HostAdapter {
  return extensions.reduce((a, extend) => extend(a), adapter);
}

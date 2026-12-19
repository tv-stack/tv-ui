// A Back button for a screen with no menu bar (a title's page that opens on its full-bleed picture): a
// round button in the stage's top left corner, over the page, for a mouse and a finger. A TV's remote
// has its own Back, so on a TV it draws nothing and the keys never reach it. It goes back a screen in
// the app's history, or to the app's first screen when the page was opened directly (a deep link, a
// reload), never out of the app. Opt-in: an app that does not import it carries none of it.
import { Show, createMemo, createSignal, untrack, type Element } from "solid-js";
import { focusFill, roundRadius, sideInset, type Color, type ThemeTokens } from "@tv-ui/core";
import { arrowLeft } from "@tv-ui/core/icons";
import { Focusable, Icon, useFocusVisible, useTheme, useViewport } from "@tv-ui/component";
import { stage, startsWithPointer } from "./stage";
import type { Navigation } from "./router";

/** The least side of the button in CSS pixels: a finger's target. */
export const BACK_BUTTON_MIN = 44;
/** The button's fill: black at 45%, so the white arrow reads over any picture, in a dark or a light theme. */
export const BACK_BUTTON_FILL: Color = "#00000073";
/** Its fill under the mouse: black at 62%. */
export const BACK_BUTTON_HOVER: Color = "#0000009e";
const INK: Color = "#ffffffff";

/** What {@link backOrHome} needs of the navigation. */
export type BackNavigation = Pick<Navigation, "root" | "depth" | "back" | "replace">;

/**
 * Back a screen while the app has added history entries (the screen it came from shows again, its
 * focus given back); on the entry the app was opened at (a deep link, a reload), the app's first
 * screen in its place (`home`, a path under the root, default the root), so the button never leaves
 * the app.
 */
export function backOrHome(nav: BackNavigation, home = ""): void {
  if (nav.depth() > 0) nav.back();
  else nav.replace(nav.root + home.replace(/^\/+/, ""), 0);
}

/** The side of the button in stage pixels: {@link BACK_BUTTON_MIN} CSS pixels at `ratio`, or a line of `md` text with `spacing.xs` around it when that is more. */
export const backButtonSide = (theme: ThemeTokens, ratio: number = stage.ratio): number =>
  Math.max(Math.round(BACK_BUTTON_MIN / (ratio || 1)), theme.typography.md.lineHeight + 2 * theme.spacing.xs);

/**
 * Where a page's first row starts clear of the button: below it by `spacing.md`, from the stage's
 * top, on a stage `width` wide. Give it to a page whose top left corner holds its content (a title's
 * page on a TV-like layout: TitleDetail's `top`). `undefined` where the button does not show (`show`,
 * default {@link startsWithPointer}), so the page keeps its own default.
 */
export function backButtonRoom(theme: ThemeTokens, width: number, options: { ratio?: number; show?: boolean } = {}): number | undefined {
  if (!(options.show ?? startsWithPointer())) return undefined;
  return sideInset(theme, width) + backButtonSide(theme, options.ratio) + theme.spacing.md;
}

export interface BackButtonProps {
  /** The app's navigation: a press goes {@link backOrHome}. */
  nav?: BackNavigation;
  /** The first screen a press on a page opened directly goes to, a path under the root. Default the root. */
  home?: string;
  /** Called by a click or a tap in place of {@link backOrHome}. */
  onPress?: () => void;
  /** What a screen reader says. Default `"Back"`. */
  label?: string;
  /**
   * Whether it shows. Default: where the app starts with a mouse, a trackpad or a touch screen, and
   * never on a TV ({@link startsWithPointer}). Read where it draws.
   */
  show?: boolean;
  /** CSS pixels per stage pixel, for its least size (44 CSS pixels). Default the stage's ({@link stage}). Read once. */
  ratio?: number;
}

/**
 * A round Back button with the arrow icon, in the stage's top left corner at the screen's side inset
 * (16 CSS pixels on a phone held upright, `sideInset`), over the page: render it after the page, in a
 * box that does not scroll, so it stays where it is while the page scrolls under it. It is at least
 * 44 CSS pixels wide, black at 45% with a white arrow, so it reads over any picture in either theme;
 * the mouse darkens its fill, a press fades it (the kit's press look), and the cursor is a pointer.
 * The remote never stops on it: it is in no list (and `skipFocus` under @solidtv/solid). Shown with a
 * pointer only ({@link BackButtonProps.show}).
 */
export function BackButton(props: BackButtonProps): Element {
  const theme = useTheme();
  const viewport = useViewport();
  const visible = useFocusVisible();
  const ratio = untrack(() => props.ratio ?? stage.ratio);
  const shown = startsWithPointer();
  const [focused, setFocused] = createSignal(false, { ownedWrite: true });
  const side = () => backButtonSide(theme, ratio);
  const inset = () => sideInset(theme, viewport().width);
  // One sheet per theme: a live theme recolors it in place.
  const sheet = createMemo(() => ({
    color: BACK_BUTTON_FILL,
    $hover: { color: BACK_BUTTON_HOVER },
    $focus: { color: focusFill(theme).fill },
  }));
  const press = () => {
    if (props.onPress) props.onPress();
    else if (props.nav) backOrHome(props.nav, props.home);
  };
  // Not a stop for the arrows (`skipFocus` under @solidtv/solid); in no list, so no key reaches it.
  const skip = { skipFocus: true } as object;
  return (
    <Show when={props.show ?? shown}>
      <Focusable
        x={inset()}
        y={inset()}
        width={side()}
        height={side()}
        radius={roundRadius(theme, side() / 2)}
        direction="row"
        justify="center"
        align="center"
        label={props.label ?? "Back"}
        onPress={press}
        onFocusChange={(f: boolean) => setFocused(f)}
        style={sheet()}
        {...skip}
      >
        <Icon icon={arrowLeft} size={Math.round(side() / 2)} color={focused() && visible() ? focusFill(theme).ink : INK} />
      </Focusable>
    </Show>
  );
}


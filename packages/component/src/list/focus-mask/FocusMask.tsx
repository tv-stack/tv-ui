import { createSignal, merge, type Element } from "solid-js";
import { FocusMask as BaseFocusMask, type FocusMaskProps as BaseFocusMaskProps } from "@tv-ui/base/list/focus-mask";
import type { FocusMaskFeature, OmitProps } from "@tv-ui/base";
import { Box } from "@tv-ui/base";
import { focusRing, useTheme, type ThemeTokens } from "../../theme";
import type { FocusPlace } from "@tv-ui/base/list/focus-mask";

export type { FocusPlace } from "@tv-ui/base/list/focus-mask";

export interface FocusMaskProps extends OmitProps<BaseFocusMaskProps, "border"> {}

/**
 * The theme's focus ring as a mask draws it: `focus.ringWidth` in `colors.ring`, right on the item's
 * edge, outside it (no gap: the mask hugs the picture), or inside it when the theme's `focus.ring` is
 * `"inner"`. Its corners follow the mask's `radius` plus the ring's width, so the curves stay concentric.
 */
export const maskRing = (theme: ThemeTokens) => {
  const ring = focusRing(theme);
  return ring.offset === undefined ? ring : { ...ring, offset: 0 };
};

/**
 * The focus look of a List with `fixedFocus` in the theme's look: the theme's focus ring
 * (`focus.ringWidth` in `colors.ring`) drawn right outside the item, with no gap, its corners the
 * item's `radius` (default `radius.md`) plus the ring's width, sliding over the theme's `motion`. It
 * holds still while the list scrolls under the focus and slides only when the focus's place changes
 * (near the list's ends, or as the focus enters it). Nothing scales. Opt-in:
 * `import { FocusMask } from "@tv-ui/component/list/focus-mask"`.
 */
export function FocusMask(props: FocusMaskProps): Element {
  const theme = useTheme();
  const look = {
    get border() {
      return maskRing(theme);
    },
    motion: { duration: theme.motion.duration, easing: theme.motion.easing },
  };
  // A `radius` left undefined (a block that does not know its items' corners) keeps the theme's.
  const radius = {
    get radius() {
      return props.radius ?? theme.radius.md;
    },
  };
  return <BaseFocusMask {...(merge(look, props, radius) as BaseFocusMaskProps)} />;
}

/** Props of the mask a {@link focusMask} feature draws. */
export type FocusMaskOptions = OmitProps<FocusMaskProps, "place" | "x" | "y" | "width" | "height">;

/**
 * A focus mask for a block's List, passed as its `focusMask` prop: `<ContentRail focusMask={focusMask()} />`,
 * `<CardGrid focusMask={focusMask()} />`.
 * The List keeps the focus at its `fixedFocus` place (the first, unless the block was given another)
 * and the block's items draw no focus ring of their own: the mask draws it once, at the focus's place,
 * hugging the item with its corners (the options' `radius`, else the block's items', else `radius.md`), and it
 * holds still while the row scrolls. The List and the mask share a box without a `direction`.
 *
 * When the block's frame clips (a grid or a vertical list that scrolls inside a box), the clip cuts the
 * List only: the mask is drawn above it, in a box `focus.ringWidth` larger than the clip box on every
 * side, so the ring of an item at the clip's edge (the last row, scrolled to the end) shows whole, and
 * it never reaches further out than the ring's width, over a title above the box or a row below it.
 */
export function focusMask(options: FocusMaskOptions = {}): FocusMaskFeature {
  return (slot) => {
    const theme = useTheme();
    const [place, setPlace] = createSignal<FocusPlace | null>(null, { ownedWrite: true });
    const list = () => slot.list({ fixedFocus: true, onFocusPlace: setPlace });
    const mask = (at = 0) => (
      <FocusMask
        {...options}
        radius={options.radius ?? slot.radius}
        place={place()}
        x={(slot.x ?? 0) + at}
        y={(slot.y ?? 0) + at}
        width={slot.width}
        height={slot.height}
      />
    );
    const frame = slot.frame;
    if (!frame?.clip) return <Box {...frame}>{list()}{mask()}</Box>;
    const ring = theme.focus.ringWidth;
    const grown = (size: number | undefined) => (size === undefined ? undefined : size + 2 * ring);
    return (
      <Box x={frame.x} y={frame.y} width={frame.width} height={frame.height}>
        <Box width={frame.width} height={frame.height} clip>
          {list()}
        </Box>
        <Box x={-ring} y={-ring} width={grown(frame.width)} height={grown(frame.height)} clip={frame.width !== undefined && frame.height !== undefined}>
          {mask(ring)}
        </Box>
      </Box>
    );
  };
}

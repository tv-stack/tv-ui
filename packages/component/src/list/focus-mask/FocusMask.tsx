import { createSignal, merge, type Element } from "solid-js";
import { FocusMask as BaseFocusMask, type FocusMaskProps as BaseFocusMaskProps } from "@tv-ui/base/list/focus-mask";
import type { FocusMaskFeature, OmitProps } from "@tv-ui/base";
import { Box } from "@tv-ui/base";
import { focusRing, useTheme } from "../../theme";
import type { FocusPlace } from "@tv-ui/base/list/focus-mask";

export type { FocusPlace } from "@tv-ui/base/list/focus-mask";

export interface FocusMaskProps extends OmitProps<BaseFocusMaskProps, "border"> {}

/**
 * The focus look of a List with `fixedFocus` in the theme's look: the theme's outer focus ring
 * (`focus.ringWidth` in `colors.ring`, `focus.ringOffset` outside the item, following `radius`,
 * default `radius.md`), sliding over the theme's `motion`. It holds still while the list scrolls
 * under the focus and slides only when the focus's place changes (near the list's ends, or as the
 * focus enters it). Nothing scales. Opt-in: `import { FocusMask } from "@tv-ui/component/list/focus-mask"`.
 */
export function FocusMask(props: FocusMaskProps): Element {
  const theme = useTheme();
  const look = {
    get border() {
      return focusRing(theme);
    },
    radius: theme.radius.md,
    motion: { duration: theme.motion.duration, easing: theme.motion.easing },
  };
  return <BaseFocusMask {...(merge(look, props) as BaseFocusMaskProps)} />;
}

/** Props of the mask a {@link focusMask} feature draws. */
export type FocusMaskOptions = OmitProps<FocusMaskProps, "place" | "x" | "y" | "width" | "height">;

/**
 * A focus mask for a block's List, passed as its `focusMask` prop: `<ContentRail focusMask={focusMask()} />`.
 * The List keeps the focus at its `fixedFocus` place (the first, unless the block was given another)
 * and the block's items draw no focus ring of their own: the mask draws it once, at the focus's place,
 * and it holds still while the row scrolls. The List and the mask share a box without a `direction`.
 */
export function focusMask(options: FocusMaskOptions = {}): FocusMaskFeature {
  return (slot) => {
    const [place, setPlace] = createSignal<FocusPlace | null>(null, { ownedWrite: true });
    return (
      <Box>
        {slot.list({ fixedFocus: true, onFocusPlace: setPlace })}
        <FocusMask radius={slot.radius} {...options} place={place()} width={slot.width} height={slot.height} />
      </Box>
    );
  };
}

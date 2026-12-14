import { createMemo, omit } from "solid-js";
import { Box, useFocusVisible, type BoxProps, type FocusPlace, type Motion, type OmitProps } from "../../host";
import { useReducedMotion } from "../../motion";

export type { FocusPlace } from "../../host";

export interface FocusMaskProps extends OmitProps<BoxProps, "width" | "height" | "children" | "transition"> {
  /**
   * Where the focus shows: what the List's `onFocusPlace` reported (keep it in a signal). `null` (the
   * focus is not in the list) hides the mask, which keeps its last place for the next time.
   */
  place: FocusPlace | null;
  /** Where the List rests in the parent the mask shares with it: added to the place. Default 0. */
  x?: number;
  y?: number;
  /** Draws the mask this size instead of the focused child's (the artwork of a card that has a title under it). */
  width?: number;
  height?: number;
  /** How the mask slides to a new place. Default: 200 ms ease-out; none under reduced motion. */
  motion?: Motion;
}

const SAME = (a: FocusPlace | null, b: FocusPlace | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/**
 * The focus look of a List with `fixedFocus`, drawn once for the whole list instead of on each item:
 * a box at the focused child's place, above the list (put it after the List, in a parent without a
 * `direction`, the List at the mask's `x` and `y`). While the list scrolls under the focus, the place
 * does not change and the mask holds still: only the items move under it. When the place changes
 * (near the list's start or end, where it cannot scroll further, or as the focus enters it), the mask
 * slides there with `motion`; focus given back on Back puts it there at once. It hides while the focus
 * is out of the list, and while the pointer is in use (`useFocusVisible`). Its look comes from its
 * props (`border`, `color`, `radius`); the items then draw no focus look of their own.
 */
export function FocusMask(props: FocusMaskProps) {
  const rest = omit(props, "place", "x", "y", "width", "height", "motion");
  const visible = useFocusVisible();
  const reduced = useReducedMotion();
  // The place, kept while the mask hides; a report of the same place changes nothing. The first
  // place, and one given at once (Back), show without a slide.
  const shown = createMemo<{ place: FocusPlace; slide: boolean } | null>(
    (before) => (props.place && !SAME(props.place, before?.place ?? null) ? { place: props.place, slide: !!before && !props.place.instant } : (before ?? null)),
  );
  const transition = () => {
    const motion = !shown()?.slide || reduced() ? { duration: 0 } : (props.motion ?? { duration: 200, easing: "ease-out" as const });
    return { x: motion, y: motion, width: motion, height: motion };
  };
  const place = () => shown()?.place;
  return (
    <Box
      {...rest}
      transition={transition()}
      x={(props.x ?? 0) + (place()?.x ?? 0)}
      y={(props.y ?? 0) + (place()?.y ?? 0)}
      width={props.width ?? place()?.width ?? 0}
      height={props.height ?? place()?.height ?? 0}
      alpha={props.place && visible() ? (props.alpha ?? 1) : 0}
    />
  );
}

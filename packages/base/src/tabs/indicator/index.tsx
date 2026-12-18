// The sliding indicator of a tab bar: one box behind the tabs that moves (its place and width) from the
// tab that was selected to the new one. Opt-in: `indicator={tabsIndicator()}` from
// `@tv-ui/base/tabs/indicator`; a bar without it draws each tab's selected look itself and ships none of this.
import { createEffect, createMemo, createSignal, type Element } from "solid-js";
import { Box, type HostLayout, type Motion } from "../../host";
import { useReducedMotion } from "../../motion";
import type { TabsIndicatorFeature, TabsIndicatorLook, TabsIndicatorSlot } from "../Tabs";

export type { TabsIndicatorFeature, TabsIndicatorLook, TabsIndicatorSlot } from "../Tabs";

/** The look of the indicator; each option given wins over what a styled Tabs asks for. */
export type TabsIndicatorOptions = TabsIndicatorLook;

const SLIDE: Motion = { duration: 200, easing: "ease-out" };

/**
 * A sliding indicator for Tabs' `indicator` prop. The selected tab's look (a fill, an underline, a
 * border) is drawn once, behind the tabs, and slides with its width to the newly selected tab over
 * `motion` (the theme's motion under a styled Tabs), so the eye follows the selection instead of
 * seeing it jump. It moves one box by its place and size, and lays nothing out again around it. The
 * focus look stays the tab's own (its fill or its outer ring), drawn above the indicator. The first
 * place shows at once, and under reduced motion every move does. It follows tabs that all show: a bar
 * that scrolls its tabs leaves it where the selected tab was laid out.
 */
export function tabsIndicator(options: TabsIndicatorOptions = {}): TabsIndicatorFeature {
  return (slot) => <Indicator slot={slot} options={options} />;
}

function Indicator(props: { slot: TabsIndicatorSlot; options: TabsIndicatorOptions }): Element {
  const slot = props.slot;
  const o = props.options;
  const reduced = useReducedMotion();
  // Each tab's place in the list, as the adapter laid it out.
  const [places, setPlaces] = createSignal<Record<string, HostLayout>>({});
  const report = (value: string, layout: HostLayout) => setPlaces((all) => ({ ...all, [value]: layout }));
  const look = () => slot.look?.() ?? {};
  const target = (): HostLayout | undefined => {
    const value = slot.value();
    const tab = value === undefined ? undefined : places()[value];
    if (!tab) return undefined;
    const place = o.place ?? look().place;
    return place ? place(tab) : tab;
  };
  // The place, kept while no tab is selected.
  const shown = createMemo<HostLayout | undefined>((before) => target() ?? before);
  // The first place shows at once; the motion is set a moment later, before any move: a renderer may
  // apply a new place before a new transition, so a motion set with the move would jump.
  const [slides, setSlides] = createSignal(false);
  createEffect(
    () => !!shown(),
    (on) => void (on && setTimeout(() => setSlides(true))),
  );
  const motion = (): Motion => (!slides() || reduced() ? { duration: 0 } : (o.motion ?? look().motion ?? SLIDE));
  const bar = slot.bar;
  return (
    <Box direction="row" x={bar.x} y={bar.y} grow={bar.grow} color={bar.color} radius={bar.radius}>
      {/* A box of no size at the bar's start: the indicator sits at its own place in it, under the list. */}
      <Box width={0} height={0}>
        <Box
          x={shown()?.x ?? 0}
          y={shown()?.y ?? 0}
          width={shown()?.width ?? 0}
          height={shown()?.height ?? 0}
          color={o.color ?? look().color ?? "#00000000"}
          radius={o.radius ?? look().radius}
          border={o.border ?? look().border}
          alpha={target() ? 1 : 0}
          transition={{ x: motion(), y: motion(), width: motion(), height: motion() }}
        />
      </Box>
      {slot.list(report)}
    </Box>
  );
}

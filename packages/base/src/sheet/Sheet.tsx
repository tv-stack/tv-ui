import { createEffect, createSignal, omit, type Element } from "solid-js";
import { sheetRect, type SheetSide } from "@tv-ui/core/overlay";
import { type Motion, type OmitProps, useViewport } from "../host";
import { Layer, OverlayProvider } from "../overlay";
import { DIALOG_OWN, createDialogState, type DialogProps } from "../dialog";

export interface SheetProps extends OmitProps<DialogProps, "x" | "y" | "width" | "height" | "top" | "margin" | "entrance"> {
  /** The edge it slides in from. Default `"right"`. */
  side?: SheetSide;
  /** Its width (left, right) or height (top, bottom). Default 640 across, 400 down. */
  size?: number;
  /**
   * Its exit, when it leaves on another curve or in another time than it came (speeding off its edge
   * after it slowed into place). Set on the panel once it is in. Default: `motion`.
   */
  exitMotion?: Motion;
  /** The scrim's fade, both ways. Default: the panel's own motion. */
  scrimMotion?: Motion;
}

/**
 * An unstyled sheet: a panel along one edge of the stage, the whole of it, over a scrim. Like a
 * {@link Dialog} it takes the focus, keeps the arrows in, and closes on Back or a press outside it;
 * with a `motion` it slides in from its edge and back out (under reduced motion it fades). With
 * `drag={dragToClose()}` on a touch screen or with a mouse it is a bottom sheet with a pill to drag it down.
 */
export function Sheet(props: SheetProps): Element {
  const viewport = useViewport();
  const state = createDialogState(props);
  // With the pill (a touch screen, or a mouse to drag it): a bottom sheet.
  const docked = state.handle;
  const rest = omit(props as SheetProps & DialogProps, ...DIALOG_OWN, "side", "size", "exitMotion", "scrimMotion");
  // Docked: a bottom sheet, its size kept off the stage's top.
  const side = () => (docked ? "bottom" : (props.side ?? "right"));
  const own = () => props.size ?? (side() === "left" || side() === "right" ? 640 : 400);
  const size = () => (docked ? Math.min(own(), viewport().height - 48) : own());
  const rect = () => sheetRect(side(), size(), viewport());
  const slides = () => !!props.motion && !state.reduced();
  // Where it slides from: a drag-dismiss's fall, else its own depth past the edge, inside its area; then down by a drag.
  const offset = () => {
    const d = state.drag();
    if (!state.presence.shown() && d.dismiss) return { x: 0, y: d.y + (rect().height || viewport().height) };
    if (state.presence.shown() || !slides()) return { x: 0, y: d.y };
    const r = rect();
    const s = side();
    return { x: s === "left" ? -r.width : s === "right" ? r.width : 0, y: (s === "top" ? -r.height : s === "bottom" ? r.height : 0) + d.y };
  };
  // In once its enter has run: from then on it is eased by its exit, set before it leaves, so every
  // adapter takes the exit's curve with the move (a transition set in the same flush as the value it
  // eases may be applied after it). Back to its enter as it opens, a frame before it shows.
  const [entered, setEntered] = createSignal(false);
  createEffect(state.disclosure.open, (on) => {
    if (on) setEntered(false);
  });
  createEffect(state.presence.shown, (on) => {
    if (!on || !props.exitMotion) return;
    const timer = setTimeout(() => setEntered(true), props.motion?.duration ?? 0);
    return () => clearTimeout(timer);
  });
  /** The panel's motion now: its enter until it is in, then its exit. */
  const motion = (): Motion => (entered() && props.exitMotion) || props.motion || { duration: 0 };
  const transition = () => {
    const m = motion();
    const own = !props.motion ? undefined : slides() ? { x: m, y: m } : { alpha: m };
    const dragged = state.drag().motion;
    return own || dragged || props.transition ? { ...own, ...(dragged && { y: dragged }), ...props.transition } : undefined;
  };
  const announce = () => [props.title, props.description].filter(Boolean).join(", ") || undefined;
  return (
    <>
      {state.trigger()}
      {state.presence.mounted() && (
        <OverlayProvider control={state.control}>
          <Layer
            direction="column"
            {...rest}
            x={rect().x}
            y={rect().y}
            width={rect().width}
            height={rect().height}
            offset={offset()}
            scrim={props.scrim === false ? "#00000000" : (props.scrim ?? "#000000b3")}
            scrimAlpha={state.presence.shown() ? 1 : 0}
            scrimTransition={state.drag().dismiss && state.drag().motion ? state.drag().motion : (props.motion && props.scrimMotion) || motion()}
            active={state.disclosure.open()}
            returnFocusTo={state.returnFocusTo}
            trap={props.trap ?? true}
            announce={announce()}
            onBack={() => state.close("back")}
            onPressOutside={() => state.close("outside")}
            alpha={!props.motion || slides() || state.presence.shown() ? 1 : 0}
            transition={transition()}
            autofocus={state.autofocus()}
          >
            {state.body(() => rect().width)}
          </Layer>
        </OverlayProvider>
      )}
    </>
  );
}

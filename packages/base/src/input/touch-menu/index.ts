// The edit menu a touch selection shows over the text: after a long press selects a word, a bar of
// Cut, Copy, Paste and Select All (those that apply) above it; after a long press on a space or an
// empty field, Paste and Select All. Opt-in: `extensions={[touchMenu()]}` on an Input, from
// `@tv-ui/base/input/touch-menu`. Needs an adapter with `Overlay` and `bounds` (`overlay` from
// `@tv-ui/adapter-solidtv`).
import { createEffect, createSignal } from "solid-js";
import { caret, selectionRange, type TextSelection, microtask } from "@tv-ui/core";
import { LONG_PRESS, type TextFieldExtension } from "../createTextField";
import { createEditMenu, type EditMenuOptions } from "../edit-menu";

export { EditMenu, type EditMenuContext, type EditMenuItem, type EditMenuLook, type EditMenuOptions, type EditMenuProps } from "../edit-menu";

export type TouchMenuOptions = EditMenuOptions;

const same = (a: TextSelection, b: TextSelection) => a.anchor === b.anchor && a.focus === b.focus;
/** How far a finger may move and still tap. */
const TAP_SLOP = 8;

/**
 * The touch selection menu. It opens when a long press is lifted, steps aside while a finger is down
 * (dragging a handle, scrolling) and comes back where the selection is then. It goes, with the
 * handles, when anything else moves the selection (a key, a tap elsewhere, typing). A tap on the
 * selection brings it back.
 */
export function touchMenu(options: TouchMenuOptions = {}): TextFieldExtension {
  return (field, props, place) => {
    const menu = createEditMenu(field, props, place, options);
    // The selection the menu was opened for; a handle drag moves it along.
    const [shownFor, setShownFor] = createSignal<TextSelection | null>(null);
    const [pressing, setPressing] = createSignal(false);

    /** Opens above the selection (or the caret). */
    function show(): boolean {
      const selection = field.selection();
      const h = field.handles();
      const c = field.caret();
      const at = h ? { x: (h.start.x + h.end.x) / 2, y: Math.min(h.start.y, h.end.y) } : { x: c.x, y: c.y };
      const opened = menu.open(at.x, at.y, "above", selectionRange(selection)[0], !!h);
      setShownFor(opened ? selection : null);
      return opened;
    }

    createEffect(
      () => ({ selection: field.selection(), handles: !!field.handles(), pressing: pressing(), editing: field.editing() }),
      ({ selection, handles, pressing, editing }) => {
        const shown = shownFor();
        if (!shown || !menu.state()) return;
        if (!editing) return menu.close(false);
        if (pressing || same(selection, shown)) return;
        // A selection that changed with its handles still up was dragged by them: follow it.
        if (handles && shown.anchor !== shown.focus) show();
        else {
          setShownFor(null);
          menu.close(false);
        }
      },
    );

    // The touch in progress, as the field took it.
    let press: {
      x: number;
      y: number;
      time: number;
      far: boolean;
      scrolled: boolean;
      long: boolean;
      handles: boolean;
      timer?: ReturnType<typeof setTimeout>;
    } | null = null;

    // Presses the field took, counted.
    let downs = 0;
    const down = field.onPointerDown;
    field.onPointerDown = (event) => {
      downs++;
      clearTimeout(press?.timer);
      press = null;
      const taken = down(event);
      if (!taken || event.pointerType !== "touch") return taken;
      const at = { x: event.x, y: event.y, time: Date.now(), far: false, scrolled: false, long: false, handles: !!field.handles() };
      press = at;
      setPressing(true);
      // After the field's own long press (its timer runs first): on a space, a caret instead of the spaces.
      (at as typeof press).timer = setTimeout(() => {
        if (press !== at || at.far) return;
        at.long = true;
        const [start, end] = selectionRange(field.selection());
        if (start === end || props.masked) return;
        // Past the end of the text the finger is on no word either.
        const s = field.scroll();
        const onWord = field
          .selectionRects()
          .some((r) => at.x + s.x >= r.x && at.x + s.x <= r.x + r.width && at.y + s.y >= r.y && at.y + s.y <= r.y + r.height);
        if (!onWord || !/\S/.test(field.value().slice(start, end))) field.select(caret(field.indexAt(at.x, at.y)));
      }, LONG_PRESS);
      return taken;
    };

    const move = field.onPointerMove;
    field.onPointerMove = (event) => {
      const kept = move(event);
      if (press) {
        if (Math.hypot(event.x - press.x, event.y - press.y) > TAP_SLOP) press.far = true;
        // A move the field leaves to the page: a scroll.
        if (!kept) press.scrolled = true;
      }
      return kept;
    };

    const up = field.onPointerUp;
    field.onPointerUp = (event) => {
      const at = press;
      press = null;
      clearTimeout(at?.timer);
      setPressing(false);
      if (!at || event.canceled) return up(event);
      if (!at.long && !at.far && event.clicks === 1 && at.handles && field.editing()) {
        // A tap on the selection brings the menu back, and keeps the selection.
        const [start, end] = selectionRange(field.selection());
        const index = field.indexAt(at.x, at.y);
        if (start !== end && index >= start && index <= end) {
          up({ ...event, canceled: true });
          show();
          return;
        }
      }
      up(event);
      // A long press lifted: open once editing has started and the handles are drawn.
      if (at.long && !at.scrolled) microtask(show);
    };

    // A press outside the menu closes it, unless it is on the field: the menu steps aside for it.
    // (An adapter may report it just before or just after the field's own press.)
    menu.draw(
      "horizontal",
      false,
      () => !pressing(),
      () => {
        if (press) return;
        const before = downs;
        microtask(() => downs === before && menu.close(false));
      },
    );
  };
}

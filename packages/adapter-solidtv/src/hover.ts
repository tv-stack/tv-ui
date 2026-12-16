// The hover extension: a mouse (or a TV remote's pointer) that moves over a kit Focusable without
// pressing reaches its `onHover`, and `onHover(null)` when it leaves. Opt-in:
// `createRendererWith([hover], options, target)`, from `@tv-ui/adapter-solidtv/hover`.
import { runWithOwner } from "solid-js";
import type { FocusableProps } from "@tv-ui/base";
import { focusableAt, pointerExtension } from "./pointer-extension";
import { modsOf } from "./press";

export const hover = pointerExtension((root, options) => {
  let over: FocusableProps | undefined;
  const leave = () => {
    const left = over;
    over = undefined;
    if (left) runWithOwner(null, () => left.onHover?.(null));
  };
  const onMove = (e: MouseEvent) => {
    if (options.ignoreTarget?.(e.target)) return leave();
    // A held button is a drag: the press layer's.
    if (e.buttons) return;
    const hit = focusableAt(root, e.clientX, e.clientY, options.respectClipping ?? false, "onHover");
    if (hit?.props !== over) leave();
    if (!hit) return;
    over = hit.props;
    runWithOwner(null, () => hit.props.onHover!({ ...hit.event, ...modsOf(e) }));
  };
  const onOut = (e: MouseEvent) => {
    // The pointer left the page.
    if (!e.relatedTarget) leave();
  };
  window.addEventListener("mousemove", onMove as EventListener, { capture: true, passive: true });
  window.addEventListener("mouseout", onOut as EventListener, true);
  return () => {
    // It stops with the app: what was hovered is going too, and hears nothing.
    over = undefined;
    window.removeEventListener("mousemove", onMove as EventListener, true);
    window.removeEventListener("mouseout", onOut as EventListener, true);
  };
});

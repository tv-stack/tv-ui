// The hover extension: a mouse (or a TV remote's pointer) that moves over a kit Focusable without
// pressing reaches its `onHover`, and `onHover(null)` when it leaves. Opt-in:
// `createRendererWith([hover], options, target)`, from `@tv-ui/adapter-solidtv/hover`.
import { runWithOwner } from "solid-js";
import { Config, type ElementNode } from "@solidtv/solid";
import { isExternalTarget, type FocusableProps } from "@tv-ui/base";
import { focusableAt, hoverScopeOf, pointerExtension } from "./pointer-extension";
import { hitPath, pressTarget } from "./press";

const ratio = () => Config.rendererOptions?.deviceLogicalPixelRatio || 1;

export const hover = pointerExtension((root, options) => {
  let over: FocusableProps | undefined;
  let scopes = new Set<ElementNode>();
  const leaveScopes = () => {
    for (const s of scopes) {
      const fn = hoverScopeOf(s);
      if (fn) runWithOwner(null, () => fn(false));
    }
    scopes = new Set();
  };
  const leave = () => {
    const left = over;
    over = undefined;
    if (left) runWithOwner(null, () => left.onHover?.(null));
    leaveScopes();
  };
  const onMove = (e: MouseEvent) => {
    if (isExternalTarget(e.target, options.ignoreTarget)) {
      leave();
      return;
    }
    // A held button is a drag: the press layer's.
    if (e.buttons) return;
    const respectClipping = options.respectClipping ?? false;
    const path = hitPath(root, e.clientX / ratio(), e.clientY / ratio(), respectClipping);
    let targetNode: ElementNode | undefined;
    for (let i = path.length - 1; i >= 0; i--) {
      const n = path[i]!;
      const p = pressTarget(n)?.props;
      if (p) {
        if (!p.disabled) targetNode = n;
        break;
      }
      if (n.onEnter || n.onMouseClick) {
        targetNode = n;
        break;
      }
    }
    const nextScopes = new Set<ElementNode>();
    if (targetNode) {
      for (let n: ElementNode | undefined = targetNode; n; n = n.parent) if (hoverScopeOf(n)) nextScopes.add(n);
    }
    for (const s of scopes) {
      if (!nextScopes.has(s)) {
        const fn = hoverScopeOf(s);
        if (fn) runWithOwner(null, () => fn(false));
      }
    }
    for (const s of nextScopes) {
      if (!scopes.has(s)) {
        const fn = hoverScopeOf(s);
        if (fn) runWithOwner(null, () => fn(true, targetNode));
      }
    }
    scopes = nextScopes;

    const hit = focusableAt(root, e.clientX, e.clientY, respectClipping, "onHover");
    if (hit?.props !== over) {
      const left = over;
      over = undefined;
      if (left) runWithOwner(null, () => left.onHover?.(null));
    }
    if (!hit) return;
    over = hit.props;
    runWithOwner(null, () =>
      hit.props.onHover!({
        ...hit.event,
        shift: !!e.shiftKey,
        ctrl: !!e.ctrlKey,
        alt: !!e.altKey,
        meta: !!e.metaKey,
        buttons: e.buttons ?? 0,
      }),
    );
  };
  const onOut = (e: MouseEvent) => {
    // The pointer left the page.
    if (!e.relatedTarget) leave();
  };
  window.addEventListener("mousemove", onMove as EventListener, { capture: true, passive: true });
  window.addEventListener("mouseout", onOut as EventListener, true);
  return () => {
    over = undefined;
    scopes = new Set();
    window.removeEventListener("mousemove", onMove as EventListener, true);
    window.removeEventListener("mouseout", onOut as EventListener, true);
  };
});

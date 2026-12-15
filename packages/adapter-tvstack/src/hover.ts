// The hover extension: a mouse (or a TV remote's pointer) that moves over a kit Focusable without
// pressing reaches its `onHover`, and `onHover(null)` when it leaves, as under adapter-solidtv.
// Opt-in: `render(app, renderer, { extensions: [hover] })`, from `@tv-ui/adapter-tvstack/hover`.
import type { Node } from "@tv-stack/renderer";
import type { FocusableProps, FocusScopeProps, HostAdapterExtension } from "@tv-ui/base";
import { call, internalOf, metas } from "./kit";

export const hover: HostAdapterExtension = (adapter) => {
  const k = internalOf(adapter);
  let over: Node | undefined;
  let scopes = new Set<Node>();
  const leaveScopes = () => {
    for (const s of scopes) {
      const fn = (metas.get(s)?.props as FocusScopeProps | undefined)?.onHoverWithin;
      if (fn) call(() => fn(false));
    }
    scopes = new Set();
  };
  const leave = () => {
    const left = over;
    over = undefined;
    const props = left && (metas.get(left)?.props as FocusableProps | undefined);
    if (props) call(() => props.onHover?.(null));
    leaveScopes();
  };
  k.addLayer({
    order: 0,
    move(p) {
      // A held button is a drag; a finger does not hover.
      if (p.buttons || p.type !== "mouse") return;
      const node = k.pressableAt(p.x, p.y);
      const nextScopes = new Set<Node>();
      if (node) {
        for (let n: Node | null = node; n; n = n.parent) {
          const m = metas.get(n);
          if (m?.kind === "scope" && (m.props as FocusScopeProps).onHoverWithin) nextScopes.add(n);
        }
      }
      for (const s of scopes) {
        if (!nextScopes.has(s)) {
          const fn = (metas.get(s)?.props as FocusScopeProps | undefined)?.onHoverWithin;
          if (fn) call(() => fn(false));
        }
      }
      for (const s of nextScopes) {
        if (!scopes.has(s)) {
          const fn = (metas.get(s)?.props as FocusScopeProps | undefined)?.onHoverWithin;
          if (fn) call(() => fn(true, node ?? undefined));
        }
      }
      scopes = nextScopes;

      const props = node ? (metas.get(node)?.props as FocusableProps) : undefined;
      const hit = props?.onHover ? node! : undefined;
      if (hit !== over) {
        const left = over;
        over = undefined;
        const leftProps = left && (metas.get(left)?.props as FocusableProps | undefined);
        if (leftProps) call(() => leftProps.onHover?.(null));
      }
      if (!hit) return;
      over = hit;
      call(() =>
        props!.onHover!({
          ...k.local(hit, p.x, p.y),
          clicks: 0,
          shift: p.shift,
          ctrl: !!p.ctrl,
          alt: !!p.alt,
          meta: !!p.meta,
          buttons: p.buttons,
          pointerType: "mouse",
        }),
      );
    },
    leave,
  });
  return adapter;
};

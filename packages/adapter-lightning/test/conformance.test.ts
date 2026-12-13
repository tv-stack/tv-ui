import { vi } from "vitest";
import { flush } from "solid-js";
import type { INode, ITextNode } from "@lightningjs/renderer";
import { numberToColor } from "@tv-ui/core";
import type { HostKeyEvent } from "@tv-ui/base";
import { runConformance, type ProbeNode, type ProbeStyleKey } from "../../../test/conformance";
import { kitChildren, metaOf } from "../src";
import { internalOf } from "../src/kit";
import { mount, type FakeNode, type FakeShader } from "./harness";

const color = (value: unknown) => numberToColor(value as number);

function readBorder(n: INode): unknown {
  const s = n.shader as unknown as FakeShader | null;
  if (!s) return undefined;
  if (s.shaderKey === "Border") {
    const w = s.props.w as number;
    if (!w) return undefined;
    const out: Record<string, unknown> = { width: w, color: color(s.props.color) };
    if (s.props.align === "outside") out.offset = s.props.gap ?? 0;
    return out;
  }
  if (s.shaderKey === "RoundedWithBorder") {
    const w = s.props["border-w"] as number;
    if (!w) return undefined;
    const out: Record<string, unknown> = { width: w, color: color(s.props["border-color"]) };
    if (s.props["border-align"] === "outside") out.offset = s.props["border-gap"] ?? 0;
    return out;
  }
  return undefined;
}

function readRadius(n: INode): number {
  const s = n.shader as unknown as FakeShader | null;
  if (s && (s.shaderKey === "Rounded" || s.shaderKey === "RoundedWithBorder")) return (s.props.radius as number) ?? 0;
  return 0;
}

const read: Record<ProbeStyleKey, (n: INode) => unknown> = {
  x: (n) => n.x,
  y: (n) => n.y,
  width: (n) => metaOf(n)?.w ?? n.w,
  height: (n) => metaOf(n)?.h ?? n.h,
  gap: (n) => {
    const m = metaOf(n);
    return (m?.content ? metaOf(m.content) : m)?.gap ?? 0;
  },
  color: (n) => color(n.color),
  radius: readRadius,
  alpha: (n) => n.alpha,
  scale: (n) => n.scaleX,
  border: readBorder,
  rotation: (n) => n.rotation,
};

const probeNode = (node: INode): ProbeNode & { node: INode } => {
  const meta = () => metaOf(node)!;
  return {
    node,
    children: () => kitChildren(node).filter((c) => metaOf(c)).map(probeNode),
    text: () => (node as unknown as ITextNode).text ?? "",
    style: (key) => read[key](node),
    label: () => meta().props.label,
    has: (state) => {
      const m = meta();
      if (state === "$focus") return m.focused();
      if (state === "$hover") return m.hovered();
      if (state === "$pressed") return !!m.props.states?.$pressed;
      return !!m.props.disabled || !!m.props.states?.$disabled;
    },
    image: () => {
      const m = meta();
      if (m.kind !== "image") return null;
      const fit = (node.textureOptions?.resizeMode?.type as "contain" | "cover" | undefined) ?? "fill";
      return { src: node.src ?? undefined, fit, tint: color(node.color), svg: node.imageType === "svg" };
    },
  };
};

const nodeOf = (p: unknown) => (p as { node: INode }).node;

const KEYS = { enter: "Enter", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" } as const;
const event = (key: string): HostKeyEvent => ({ key, shift: false, ctrl: false, alt: false, meta: false, repeat: false });

// Zero skips: @lightningjs/renderer supports every conformance spec natively, rotation included.
runConformance("lightning", {
  async mount(ui) {
    let clip = "";
    vi.stubGlobal("navigator", { clipboard: { writeText: async (t: string) => void (clip = t), readText: async () => clip } });
    const { adapter, root, stage, options, advance, settle, dispose } = await mount(ui);
    const at = (p: unknown, x: number, y: number) => {
      const b = adapter.bounds!(nodeOf(p));
      return [b.x + x, b.y + y] as const;
    };
    let pressedAt: unknown;
    const step = async (fn: () => unknown) => {
      fn();
      flush();
    };
    return {
      root: probeNode(root),
      focused: () => {
        const active = adapter.activeNode!() as INode | null;
        return active ? metaOf(active)?.props.label : undefined;
      },
      key: (key) => step(() => adapter.keyDown(event(KEYS[key]))),
      keyDown: (name) => step(() => adapter.keyDown(event(name))),
      click: (node, x, y) =>
        step(() => {
          adapter.pointer.down(...at(node, x, y));
          adapter.pointer.up(...at(node, x, y));
        }),
      focus: (node) => step(() => adapter.focus(nodeOf(node))),
      press: (node, x, y, type) => {
        pressedAt = node;
        return step(() => adapter.pointer.down(...at(node, x, y), { pointerType: type ?? "mouse" }));
      },
      drag: (x, y) => step(() => adapter.pointer.move(...at(pressedAt, x, y))),
      release: (x, y) => step(() => adapter.pointer.up(...at(pressedAt, x, y))),
      contextMenu: async (node, x, y) => {
        const taken = adapter.pointer.contextMenu(...at(node, x, y));
        flush();
        return taken;
      },
      hover: (node, x = 0, y = 0) => step(() => (node ? adapter.pointer.hover(...at(node, x, y)) : adapter.pointer.hover(null))),
      pressOutside: () =>
        step(() => {
          adapter.pointer.down(-100, -100);
          adapter.pointer.up(-100, -100);
        }),
      loadImage: (node, width, height) => step(() => (nodeOf(node) as unknown as FakeNode).emit("loaded", { type: "texture", dimensions: { w: width, h: height } })),
      failImage: (node) => step(() => (nodeOf(node) as unknown as FakeNode).emit("failed", { type: "texture", error: new Error("failed") })),
      overlays: () => adapter.overlays().map(probeNode),
      bounds: (node) => adapter.bounds!(nodeOf(node)),
      settle,
      wait: async (ms) => {
        advance(ms);
        await new Promise((resolve) => setTimeout(resolve, ms));
        flush();
      },
      countAnimations: () => {
        options.animate = true;
        Object.assign(stage, { canvas: undefined });
        return () => internalOf(adapter).animations();
      },
      dispose: () => {
        dispose();
        vi.unstubAllGlobals();
      },
    };
  },
});

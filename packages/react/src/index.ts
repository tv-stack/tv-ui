// @tv-ui/react (experimental): React on @tv-stack/renderer.
//
//   const root = createRoot(createRenderer({ target: document.body }));
//   root.render(<List orientation="vertical">…</List>);
//
// The components are host elements: no component function runs for a Box, and a key that only moves the
// focus renders nothing in React.
import type { FC, Key, ReactNode, Ref } from "react";
import { ConcurrentRoot } from "react-reconciler/constants.js";
import type { KeyLike } from "@tv-ui/core";
import { createHost, type Host, type HostOptions, type Stage, type TvNode } from "./host";
import type { BoxProps as HostBoxProps, FocusableProps as HostFocusableProps, ListProps as HostListProps, TextProps as HostTextProps } from "./props";
import { KINDS, discrete, reconciler } from "./reconciler";

export type { Host, HostOptions, Kind, Stage, TvNode } from "./host";
export type { BoxStyle, StyleSheet, TextChild } from "./props";

interface Own {
  key?: Key | null;
  /** The node, once it is on the stage. */
  ref?: Ref<TvNode>;
}
export type BoxProps = HostBoxProps<ReactNode> & Own;
export type FocusableProps = HostFocusableProps<ReactNode> & Own;
export type ListProps = HostListProps<ReactNode> & Own;
export type TextProps = HostTextProps & Own;

const element = <P>(type: keyof typeof KINDS) => type as unknown as FC<P>;

/** A box: a fill, a border, an image, and children placed by hand or in a line. */
export const Box = /* @__PURE__ */ element<BoxProps>("tv-box");
/** Text: strings and numbers only, no elements inside. */
export const Text = /* @__PURE__ */ element<TextProps>("tv-text");
/** A box that takes the focus: OK calls `onPress`. */
export const Focusable = /* @__PURE__ */ element<FocusableProps>("tv-focusable");
/** A row or column whose children the arrows move between; it scrolls to keep the focused one in view. */
export const List = /* @__PURE__ */ element<ListProps>("tv-list");

export interface RootOptions extends HostOptions {
  /** Where the remote's keys are heard. Default the document; `false` listens nowhere (call {@link Root.key}). */
  keys?: EventTarget | false;
}

export interface Root {
  render(ui: ReactNode): void;
  /** Removes the app, its nodes and its key listener. The renderer stays. */
  unmount(): void;
  /** A key, as the page hands it over. Returns whether something took it. */
  key(event: KeyLike): boolean;
  /** Gives `node` the focus; see {@link Host.focus}. */
  focus: Host["focus"];
  /** The focused node. */
  focused: Host["focused"];
  readonly host: Host;
}

/** A React root that draws on `renderer`. */
export function createRoot(renderer: Stage, options: RootOptions = {}): Root {
  const host = createHost(renderer, options);
  const root = reconciler.createContainer(
    host,
    ConcurrentRoot,
    null,
    false,
    null,
    "",
    reconciler.defaultOnUncaughtError,
    reconciler.defaultOnCaughtError,
    reconciler.defaultOnRecoverableError,
    () => {},
    null,
  );
  const key = (event: KeyLike) => discrete(() => host.key(event));
  const keys = options.keys ?? (typeof document === "undefined" ? false : document);
  const onKey = (event: Event) => {
    if (key(event as KeyboardEvent)) event.preventDefault();
  };
  if (keys) keys.addEventListener("keydown", onKey);
  return {
    host,
    key,
    render: (ui) => void reconciler.updateContainer(ui, root, null, null),
    unmount() {
      if (keys) keys.removeEventListener("keydown", onKey);
      reconciler.updateContainerSync(null, root, null, null);
      reconciler.flushSyncWork();
      reconciler.flushPassiveEffects();
      host.destroy();
    },
    focus: (node, opts) => discrete(() => host.focus(node, opts)),
    focused: host.focused,
  };
}

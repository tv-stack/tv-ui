// React on the host: the host config react-reconciler drives (mutation mode), and nothing else. What a
// node is, how it looks and who has the focus is ./host's.
import { createContext } from "react";
import Reconciler from "react-reconciler";
import { DefaultEventPriority, DiscreteEventPriority, NoEventPriority } from "react-reconciler/constants.js";
import type { Host, Kind, TvNode } from "./host";

/** The element types the components stand for. */
export const KINDS = { "tv-box": "box", "tv-text": "text", "tv-focusable": "focusable", "tv-list": "list" } as const satisfies Record<string, Kind>;
type Type = keyof typeof KINDS;

let priority: number = NoEventPriority;

/** Runs `fn` as a key press: what it changes is drawn before the next key or frame. */
export function discrete<T>(fn: () => T): T {
  const before = priority;
  priority = DiscreteEventPriority;
  try {
    return fn();
  } finally {
    priority = before;
  }
}

const noop = () => {};
const NONE = {};
const stray = (): never => {
  throw new Error("@tv-ui/react: a string or a number must be inside a <Text>.");
};

export const reconciler = Reconciler<Type, object, Host, TvNode, never, never, never, never, never, TvNode, object, never, ReturnType<typeof setTimeout>, -1, null, null, null, never, never, never>({
  supportsMutation: true,
  supportsPersistence: false,
  supportsHydration: false,
  isPrimaryRenderer: true,
  noTimeout: -1,
  scheduleTimeout: (fn, ms) => setTimeout(fn, ms),
  cancelTimeout: (id) => clearTimeout(id),
  supportsMicrotasks: true,
  // Not queueMicrotask: the engines of older TVs have no such function.
  scheduleMicrotask: (fn) => void Promise.resolve().then(fn),

  rendererPackageName: "@tv-ui/react",
  rendererVersion: "0.0.0",
  extraDevToolsConfig: null,
  bindToConsole: (method, args) => () => (console as unknown as Record<string, (...args: unknown[]) => void>)[method]!(...args),

  getRootHostContext: () => NONE,
  getChildHostContext: (parent) => parent,
  getPublicInstance: (node) => node,
  createInstance: (type, props, host) => host.createNode(KINDS[type], props),
  createTextInstance: stray,
  // A Text takes its strings as a prop: no node and no fiber for each.
  shouldSetTextContent: (type) => type === "tv-text",
  appendInitialChild: (parent, child) => parent.host.insert(parent, child),
  finalizeInitialChildren: (_node, _type, props) => !!(props as { autofocus?: boolean }).autofocus,
  commitMount: (node) => void node.host.focus(node),
  commitUpdate: (node, _type, _before, props) => node.host.update(node, props),
  appendChild: (parent, child) => parent.host.insert(parent, child),
  insertBefore: (parent, child, before) => parent.host.insert(parent, child, before as TvNode),
  removeChild: (parent, child) => parent.host.remove(parent, child as TvNode),
  appendChildToContainer: (host, child) => host.insert(host.app, child),
  insertInContainerBefore: (host, child, before) => host.insert(host.app, child, before as TvNode),
  removeChildFromContainer: (host, child) => host.remove(host.app, child as TvNode),
  clearContainer: noop,
  hideInstance: (node) => node.host.suspend(node, true),
  unhideInstance: (node) => node.host.suspend(node, false),
  prepareForCommit: () => null,
  resetAfterCommit: (host) => host.commit(),
  preparePortalMount: noop,
  detachDeletedInstance: noop,

  getCurrentUpdatePriority: () => priority,
  setCurrentUpdatePriority: (next) => void (priority = next),
  resolveUpdatePriority: () => priority || DefaultEventPriority,
  resolveEventType: () => null,
  resolveEventTimeStamp: () => -1.1,
  shouldAttemptEagerTransition: () => false,
  trackSchedulerEvent: noop,
  requestPostPaintCallback: noop,
  maySuspendCommit: () => false,
  maySuspendCommitOnUpdate: () => false,
  maySuspendCommitInSyncRender: () => false,
  getSuspendedCommitReason: () => null,
  preloadInstance: () => true,
  startSuspendingCommit: () => null,
  suspendInstance: noop,
  waitForCommitToBeReady: () => null,
  suspendOnActiveViewTransition: noop,
  NotPendingTransition: null,
  HostTransitionContext: createContext(null) as never,
  resetFormInstance: noop,
  getInstanceFromNode: () => null,
  beforeActiveInstanceBlur: noop,
  afterActiveInstanceBlur: noop,
  prepareScopeUpdate: noop,
  getInstanceFromScope: () => null,
});

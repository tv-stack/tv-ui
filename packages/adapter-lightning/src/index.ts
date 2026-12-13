// Public API of @tv-ui/adapter-lightning: tv-ui on @lightningjs/renderer. The opt-in extensions are
// subpaths, with adapter-solidtv's names: `@tv-ui/adapter-lightning/overlay`, `/scroll`, ….
import "./augment";

export { lightning, render, metaOf, kitChildren } from "./adapter";
export type { Stage, StagePointer, LightningAdapter, LightningOptions } from "./adapter";

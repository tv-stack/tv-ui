// Public API of @tv-ui/adapter-tvstack: tv-ui on @tv-stack/renderer. The opt-in extensions are
// subpaths, with adapter-solidtv's names: `@tv-ui/adapter-tvstack/overlay`, `/scroll`, ….
import "./augment";

export { tvstack, render, metaOf, kitChildren } from "./adapter";
export type { Stage, StagePointer, TvStackAdapter, TvStackOptions } from "./adapter";

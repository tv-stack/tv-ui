// The paste-files extension: a paste into a field also hands its files over (an image copied from a
// page, a file from the desktop), as the DOM's File objects in `onPaste`'s second argument. Opt-in:
// `createRendererWith([pasteFiles], options, target)`, from `@tv-ui/adapter-solidtv/paste-files`.
// Without it, `onPaste` gets the text alone. It is the DOM helper every browser adapter shares.
export { pasteFiles } from "@tv-ui/base";

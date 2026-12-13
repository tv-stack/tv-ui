// Declaration merging: with this adapter in the program, a `ref` on a kit component hands over the
// @tv-stack/renderer Node. The kit's props stay as they are: the renderer's own node props are not passed through.
import type { Node } from "@tv-stack/renderer";

declare module "@tv-ui/base" {
  interface HostNodeType {
    node: Node;
  }
}

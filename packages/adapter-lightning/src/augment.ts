// Declaration merging: with this adapter in the program, a `ref` on a kit component hands over the
// @lightningjs/renderer INode. The kit's props stay as they are: the renderer's own node props are not passed through.
import type { INode } from "@lightningjs/renderer";

declare module "@tv-ui/base" {
  interface HostNodeType {
    node: INode;
  }
}

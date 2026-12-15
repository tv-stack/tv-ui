import type { ElementNode } from "@solidtv/solid";
import { Announcer } from "@solidtv/solid/primitives";
import type { HostAdapter } from "@tv-ui/base";
import { Box, Focusable, List, Text, VirtualList } from "./host";
import { setHostCursor } from "./cursor";
import { usePointer } from "./pointer";
import { isEditingText, measureText, openTextInput } from "./text";
import { setViewport, viewport } from "./viewport";

/** tv-ui on @solidtv/solid. Hand it to `<HostProvider adapter={solidtv}>`, or use this package's `createRenderer`. */
export const solidtv: HostAdapter = {
  name: "solidtv",
  Box,
  Text,
  Focusable,
  List,
  VirtualList,
  usePointer,
  announce(message, options) {
    Announcer.speak(message, { append: !options?.interrupt });
  },
  // `instant` comes with the focusScope extension (./focus-scope): without it, focus moves as usual.
  focus(node) {
    (node as ElementNode).setFocus();
  },
  measureText,
  openTextInput,
  viewport,
  setViewport,
  setCursor: setHostCursor,
  isEditingText,
};

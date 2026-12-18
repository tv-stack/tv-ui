// What the overlay and touch extensions tell the pointer (./pointer, ./press), in a module of its own so
// neither pulls the other in: an app without them carries one empty object.
import type { ElementNode } from "@solidtv/solid";

/**
 * `click(clientX, clientY)` is false for a click that presses nothing: it ends a press that went down
 * in another layer (a dialog's scrim, the dialog gone or leaving by the time the click comes).
 */
export const pressHooks: {
  click?: (clientX: number, clientY: number) => boolean;
  /**
   * Set by the touch extension: the node a finger's tap at the stage point (x, y) goes to when it
   * lands on no pressable node, the nearest within reach (./touch).
   */
  reach?: (root: ElementNode, x: number, y: number) => ElementNode | undefined;
} = {};

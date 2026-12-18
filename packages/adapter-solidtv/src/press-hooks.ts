// What the overlay extension tells the pointer (./pointer), in a module of its own so neither pulls
// the other in: an app without overlays carries one empty object.

/**
 * `click(clientX, clientY)` is false for a click that presses nothing: it ends a press that went down
 * in another layer (a dialog's scrim, the dialog gone or leaving by the time the click comes).
 */
export const pressHooks: { click?: (clientX: number, clientY: number) => boolean } = {};

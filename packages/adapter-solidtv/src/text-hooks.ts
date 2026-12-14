// What the host's Text asks an opt-in extension: empty unless one fills it (the `truncate`
// extension, ./truncate). An app with none ships none of that code: a Text checks one field.
import type { TextProps } from "@tv-ui/base";

/** Calls from the host's Text into an extension, set once by the extension that needs them. */
export const textHooks: {
  /** A Text's children as it shows them: with a `width` and `maxLines`, cut to its lines (see ./truncate). */
  cut?(props: TextProps): unknown;
} = {};

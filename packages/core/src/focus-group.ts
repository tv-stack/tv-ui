// Roving focus in a group of items (tabs, menu items, sidebar rows, page buttons): the first and
// last enabled item, the keys that jump to them, and type-ahead. Plain functions, no Solid.

/** The first (or last) index whose item is enabled, or `null` when none is. */
export function edgeIndex(count: number, edge: "first" | "last", enabled: (index: number) => boolean = () => true): number | null {
  for (let n = 0; n < count; n++) {
    const index = edge === "first" ? n : count - 1 - n;
    if (enabled(index)) return index;
  }
  return null;
}

/** `"first"` for Home, `"last"` for End, else `null`: the keys every focus group of the kit honours. */
export function edgeKey(key: string): "first" | "last" | null {
  return key === "Home" ? "first" : key === "End" ? "last" : null;
}

/**
 * Type-ahead: the next enabled item after `from` (wrapping round) whose label starts with `query`,
 * ignoring case and leading spaces, or `null`. A query of one letter typed again cycles through the
 * items that start with it.
 */
export function typeaheadIndex(
  labels: readonly (string | undefined)[],
  from: number,
  query: string,
  enabled: (index: number) => boolean = () => true,
): number | null {
  const q = query.toLocaleLowerCase();
  if (!q.trim()) return null;
  // "aa" from repeated presses of one key cycles like "a".
  const cycle = [...q].every((c) => c === q[0]) ? q[0]! : q;
  const count = labels.length;
  // A longer query keeps the current item when it still matches; one letter moves on.
  const start = cycle === q && q.length > 1 ? from : from + 1;
  for (let n = 0; n < count; n++) {
    const index = (((start + n) % count) + count) % count;
    const label = labels[index]?.replace(/^\s+/, "").toLocaleLowerCase();
    if (label?.startsWith(cycle) && enabled(index)) return index;
  }
  return null;
}

/** A printable character a type-ahead takes: one character, not a space alone. */
export function isTypeaheadKey(key: string): boolean {
  return [...key].length === 1 && key !== " ";
}

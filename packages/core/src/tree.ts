// Navigation trees (a sidebar's items and their sub-items): the rows shown for the open branches,
// the path to an item, and how a row is announced. Plain functions, no Solid.

export interface TreeNode {
  value: string;
  items?: readonly TreeNode[];
}

/** One row of a flattened tree. */
export interface TreeRow<T extends TreeNode> {
  item: T;
  /** 0 for a top-level item. */
  depth: number;
  /** The value of the item it is under, if any. */
  parent?: string;
  hasChildren: boolean;
  expanded: boolean;
}

/** The rows of `items`, depth first, going into an item's sub-items only when it is in `expanded`. */
export function flattenTree<T extends TreeNode>(items: readonly T[], expanded: ReadonlySet<string> | readonly string[]): TreeRow<T>[] {
  const open = expanded instanceof Set ? expanded : new Set(expanded as readonly string[]);
  const rows: TreeRow<T>[] = [];
  const visit = (list: readonly T[], depth: number, parent?: string) => {
    for (const item of list) {
      const hasChildren = !!item.items?.length;
      const isOpen = hasChildren && open.has(item.value);
      rows.push({ item, depth, parent, hasChildren, expanded: isOpen });
      if (isOpen) visit(item.items as readonly T[], depth + 1, item.value);
    }
  };
  visit(items, 0);
  return rows;
}

/** The values of the items above `value`, outermost first; empty when it is at the top or absent. */
export function treePath(items: readonly TreeNode[], value: string): string[] {
  const walk = (list: readonly TreeNode[], path: string[]): string[] | null => {
    for (const item of list) {
      if (item.value === value) return path;
      if (item.items) {
        const found = walk(item.items, [...path, item.value]);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(items, []) ?? [];
}

/** The words a navigation row is announced with. Pass your own to translate them. */
export interface TreeWords {
  current: string;
  expanded: string;
  collapsed: string;
}

export const TREE_WORDS: TreeWords = { current: "current page", expanded: "expanded", collapsed: "collapsed" };

/** `"Movies, current page"`, `"Library, collapsed"`, `"Downloads, 3"`. */
export function treeItemLabel(
  label: string,
  state: { active: boolean; hasChildren: boolean; expanded: boolean; badge?: string | number },
  words: TreeWords = TREE_WORDS,
): string {
  const parts = [label];
  if (state.badge !== undefined && state.badge !== "") parts.push(String(state.badge));
  if (state.hasChildren) parts.push(state.expanded ? words.expanded : words.collapsed);
  if (state.active) parts.push(words.current);
  return parts.join(", ");
}

/** Selection mode for a TreeView. */
export type TreeSelectionMode = "single" | "multiple" | "none";

/** Next selected item values after activating `value` in a TreeView. */
export function toggleTreeSelection(
  selected: readonly string[],
  value: string,
  options: {
    mode: TreeSelectionMode;
    ctrl?: boolean;
    shift?: boolean;
    anchor?: string;
    visibleOrder?: readonly string[];
  },
): string[] {
  if (options.mode === "none") return [];
  if (options.mode === "single") return [value];
  if (options.shift && options.anchor && options.visibleOrder?.length) {
    const a = options.visibleOrder.indexOf(options.anchor);
    const b = options.visibleOrder.indexOf(value);
    if (a >= 0 && b >= 0) {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      const range = options.visibleOrder.slice(lo, hi + 1);
      if (options.ctrl) {
        const set = new Set(selected);
        for (const v of range) set.add(v);
        return [...set];
      }
      return range;
    }
  }
  if (options.ctrl) {
    return selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value];
  }
  return [value];
}

/** Accessible label for a TreeView node: `"Track 1, level 2, expanded, selected"`. */
export function treeNodeLabel(
  label: string,
  state: { selected: boolean; hasChildren: boolean; expanded: boolean; depth: number },
  words: { selected: string; expanded: string; collapsed: string } = {
    selected: "selected",
    expanded: TREE_WORDS.expanded,
    collapsed: TREE_WORDS.collapsed,
  },
): string {
  const parts = [label, `level ${state.depth + 1}`];
  if (state.hasChildren) parts.push(state.expanded ? words.expanded : words.collapsed);
  if (state.selected) parts.push(words.selected);
  return parts.join(", ");
}

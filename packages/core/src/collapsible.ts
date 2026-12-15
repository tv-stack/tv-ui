// Collapsible section and Accordion state logic and accessibility labels. Plain functions, no Solid.

/** Words spoken for a collapsible header's open or closed state. */
export interface CollapsibleWords {
  expanded: string;
  collapsed: string;
}

export const COLLAPSIBLE_WORDS: CollapsibleWords = {
  expanded: "expanded",
  collapsed: "collapsed",
};

/** Accessible label for a collapsible trigger: `"Transform, expanded"` or `"Transform, collapsed"`. */
export function collapsibleLabel(label: string, open: boolean, words: CollapsibleWords = COLLAPSIBLE_WORDS): string {
  const state = open ? words.expanded : words.collapsed;
  return label ? `${label}, ${state}` : state;
}

/** Options controlling how an Accordion toggles open sections. */
export interface AccordionToggleOptions {
  /** Allows several sections to stay open at once. Default `false`. */
  multiple?: boolean;
  /** In single-open mode, allows closing the currently open section. Default `true`. */
  collapsible?: boolean;
}

/** Next open values after toggling `value` in an Accordion. Keeps order stable. */
export function toggleAccordionItem(open: readonly string[], value: string, options: AccordionToggleOptions = {}): string[] {
  const isOpen = open.includes(value);
  if (options.multiple) {
    return isOpen ? open.filter((v) => v !== value) : [...open, value];
  }
  if (isOpen) {
    return options.collapsible === false ? [value] : [];
  }
  return [value];
}

import { For, createMemo, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import { edgeIndex, edgeKey, toggleAccordionItem, type CollapsibleWords } from "@tv-ui/core";
import { Box, HostList, useFocus, type BoxProps, type BoxStyleSheet, type HostKeyEvent, type HostNode, type Motion, type OmitProps } from "../host";
import { Collapsible, type CollapsibleTriggerState } from "./Collapsible";

/** One section of an {@link Accordion}. */
export interface AccordionItem {
  /** Stable identifier for this section. */
  value: string;
  /** Header text, also announced. */
  label: string;
  /** Optional content rendered at the trailing end of the header. */
  trailing?: Element;
  /** Disables toggling this section. */
  disabled?: boolean;
  /** The section's body. */
  content: Element | (() => Element);
}

export interface AccordionProps extends OmitProps<BoxProps, "children" | "direction"> {
  /** Sections to render. */
  items: readonly AccordionItem[];
  /** Controlled open section values. */
  value?: readonly string[];
  /** Initial open section values when uncontrolled. Default `[]`. */
  defaultValue?: readonly string[];
  /** Called with the next open section values when any section toggles. */
  onValueChange?: (value: string[]) => void;
  /** Allow multiple sections to stay open at once. Default `false`. */
  multiple?: boolean;
  /** In single-open mode, allow closing the open section. Default `true`. */
  collapsible?: boolean;
  /** Disables all sections. */
  disabled?: boolean;
  /** Words announced for expanded and collapsed states. */
  words?: CollapsibleWords;
  /** Optional fade transition for each section's body. */
  motion?: Motion;
  /** Style sheet for each header trigger. */
  triggerStyle?: BoxStyleSheet;
  /** Transitions for each header trigger. */
  triggerTransition?: BoxProps["transition"];
  /** Height of each header trigger. */
  triggerHeight?: number;
  /** Extra props for each section's content wrapper box. */
  contentProps?: OmitProps<BoxProps, "children" | "direction">;
  /** Custom header renderer. */
  renderTrigger: (item: AccordionItem, state: CollapsibleTriggerState) => Element;
  /** Takes focus on mount (on the first enabled section). */
  autofocus?: boolean;
}

/**
 * An unstyled accordion: a vertical list of {@link Collapsible} sections with single- or
 * multi-open state. Up and Down move between headers and open section controls; Home and End jump
 * to the first and last enabled header.
 */
export function Accordion(props: AccordionProps): Element {
  const focus = useFocus();
  const items = createMemo(() => props.items);
  const [ownValue, setOwnValue] = createSignal<readonly string[]>(untrack(() => props.defaultValue ?? []));
  const openValues = () => props.value ?? ownValue();
  const nodes = new Map<string, HostNode>();

  const toggle = (itemValue: string) => {
    const next = toggleAccordionItem(openValues(), itemValue, {
      multiple: props.multiple,
      collapsible: props.collapsible,
    });
    if (props.value === undefined) setOwnValue(next);
    props.onValueChange?.(next);
  };

  const onSectionKey = (e: HostKeyEvent): boolean => {
    const edge = edgeKey(e.key);
    if (!edge) return false;
    const list = items();
    const idx = edgeIndex(list.length, edge, (i) => !props.disabled && !list[i]?.disabled);
    if (idx === null) return false;
    const target = nodes.get(list[idx]!.value);
    if (target) focus(target);
    return true;
  };

  const rest = omit(
    props,
    "items",
    "value",
    "defaultValue",
    "onValueChange",
    "multiple",
    "collapsible",
    "disabled",
    "words",
    "motion",
    "triggerStyle",
    "triggerTransition",
    "triggerHeight",
    "contentProps",
    "renderTrigger",
    "autofocus",
  );

  return (
    <HostList orientation="vertical" scroll="edge" autofocus={props.autofocus} {...rest}>
      <For each={items()} keyed={(item) => item.value}>
        {(item) => {
          const isOpen = () => openValues().includes(item().value);
          const isDisabled = () => !!props.disabled || !!item().disabled;
          const key = untrack(item).value;
          let node: HostNode | undefined;
          onCleanup(() => {
            if (node && nodes.get(key) === node) nodes.delete(key);
          });
          return (
            <Box
              direction="column"
              width={props.width}
              ref={(n: HostNode) => {
                node = n;
                nodes.set(key, n);
              }}
              // Hand Home/End on any focused header cleanly.
            >
              <Collapsible
                width={props.width}
                open={isOpen()}
                onOpenChange={() => toggle(item().value)}
                disabled={isDisabled()}
                label={item().label}
                words={props.words}
                motion={props.motion}
                triggerHeight={props.triggerHeight}
                triggerStyle={props.triggerStyle}
                triggerTransition={props.triggerTransition}
                contentProps={props.contentProps}
                trigger={(state) => props.renderTrigger(item(), state)}
                onTriggerKeyDown={onSectionKey}
              >
                {(() => {
                  const c = item().content;
                  return typeof c === "function" ? c() : c;
                })()}
              </Collapsible>
            </Box>
          );
        }}
      </For>
    </HostList>
  );
}

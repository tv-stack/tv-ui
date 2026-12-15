import { Show, createEffect, createSignal, omit, onCleanup, untrack, type Element } from "solid-js";
import { COLLAPSIBLE_WORDS, collapsibleLabel, type CollapsibleWords } from "@tv-ui/core";
import {
  Focusable,
  HostList,
  useFocusVisible,
  type BoxProps,
  type BoxStyleSheet,
  type HostKeyEvent,
  type Motion,
  type OmitProps,
} from "../host";
import { useReducedMotion } from "../motion";

export type { CollapsibleWords } from "@tv-ui/core";

/** State passed to a collapsible trigger render function. */
export interface CollapsibleTriggerState {
  open: boolean;
  focused: boolean;
  disabled: boolean;
}

export interface CollapsibleProps extends OmitProps<BoxProps, "children" | "direction"> {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. Default `false`. */
  defaultOpen?: boolean;
  /** Called when the header toggles open or closed. */
  onOpenChange?: (open: boolean) => void;
  /** Prevents toggling and dims the trigger. */
  disabled?: boolean;
  /** Accessible label for the header trigger. */
  label?: string;
  /** Words announced for expanded and collapsed states. */
  words?: CollapsibleWords;
  /** Header trigger content, or a render function receiving the current state. */
  trigger: Element | ((state: CollapsibleTriggerState) => Element);
  /** Style sheet for the header trigger focusable. */
  triggerStyle?: BoxStyleSheet;
  /** Transitions on the header trigger. */
  triggerTransition?: BoxProps["transition"];
  /** Height of the header trigger. */
  triggerHeight?: number;
  /** Extra props for the content wrapper box. */
  contentProps?: OmitProps<BoxProps, "children" | "direction">;
  /** Optional fade transition for the collapsible body (honors reduced motion). */
  motion?: Motion;
  /** Unmount content when closed so hidden focusables leave navigation. Default `true`. */
  unmountOnClose?: boolean;
  /** Extra key handler on the header trigger; runs before Space toggle. */
  onTriggerKeyDown?: (event: HostKeyEvent) => boolean | void;
  /** Takes focus on mount (on the header trigger). */
  autofocus?: boolean;
  /** The collapsible body content. */
  children?: Element;
}

/**
 * An unstyled collapsible section: a focusable header trigger that expands or collapses its body
 * on OK (Enter), Space, or pointer click. Hidden content is unmounted by default so remote arrows
 * never land inside a closed section.
 */
export function Collapsible(props: CollapsibleProps): Element {
  const reduced = useReducedMotion();
  const shown = useFocusVisible();
  const [ownOpen, setOwnOpen] = createSignal(untrack(() => props.defaultOpen ?? false));
  const open = () => (props.open !== undefined ? props.open : ownOpen());
  const [focused, setFocused] = createSignal(false);

  const duration = () => (reduced() ? 0 : (props.motion?.duration ?? 0));
  const [mounted, setMounted] = createSignal(untrack(open));
  const [visible, setVisible] = createSignal(untrack(open));
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  createEffect(
    () => [open(), duration()] as const,
    ([isOpen, ms]) => {
      clearTimeout(timer);
      if (isOpen) {
        setMounted(true);
        if (ms <= 0) setVisible(true);
        else timer = setTimeout(() => setVisible(true), 0);
      } else {
        setVisible(false);
        if (ms <= 0) setMounted(false);
        else timer = setTimeout(() => setMounted(false), ms);
      }
    },
  );

  const toggle = () => {
    if (props.disabled) return;
    const next = !untrack(open);
    if (untrack(() => props.open) === undefined) setOwnOpen(next);
    props.onOpenChange?.(next);
  };

  const onKeyDown = (e: HostKeyEvent): boolean => {
    if (props.disabled) return false;
    if (props.onTriggerKeyDown?.(e) === true) return true;
    if (e.key === " ") {
      toggle();
      return true;
    }
    return false;
  };

  const rest = omit(
    props,
    "open",
    "defaultOpen",
    "onOpenChange",
    "disabled",
    "label",
    "words",
    "trigger",
    "triggerStyle",
    "triggerTransition",
    "triggerHeight",
    "contentProps",
    "motion",
    "unmountOnClose",
    "onTriggerKeyDown",
    "autofocus",
    "children",
  );

  const triggerState: CollapsibleTriggerState = {
    get open() {
      return open();
    },
    get focused() {
      return shown() && focused();
    },
    get disabled() {
      return !!props.disabled;
    },
  };

  const keepMounted = () => props.unmountOnClose === false;
  const bodyTransition = () => {
    const ms = duration();
    return ms > 0 ? { alpha: { duration: ms, easing: props.motion?.easing }, ...props.contentProps?.transition } : props.contentProps?.transition;
  };

  return (
    <HostList orientation="vertical" scroll="none" {...rest}>
      <Focusable
        width={props.width}
        height={props.triggerHeight}
        direction="row"
        align="center"
        style={props.triggerStyle}
        transition={props.triggerTransition}
        disabled={props.disabled}
        autofocus={props.autofocus}
        states={{ $pressed: open() }}
        label={collapsibleLabel(props.label ?? "", open(), props.words ?? COLLAPSIBLE_WORDS)}
        onPress={toggle}
        onKeyDown={onKeyDown}
        onFocusChange={setFocused}
      >
        {typeof props.trigger === "function" ? props.trigger(triggerState) : props.trigger}
      </Focusable>
      <Show when={keepMounted() || mounted()}>
        <HostList
          orientation="vertical"
          scroll="none"
          width={props.width}
          {...props.contentProps}
          hidden={keepMounted() && !mounted()}
          alpha={duration() > 0 ? (visible() ? 1 : 0) : 1}
          transition={bodyTransition()}
        >
          {props.children}
        </HostList>
      </Show>
    </HostList>
  );
}

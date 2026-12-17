import { For, createMemo, createSignal, flush, omit, untrack, type Accessor, type Element } from "solid-js";
import { PAGINATION_WORDS, clampPage, pageLabel, paginationItems, paginationKey, type Color, type PaginationItem, type PaginationWords, microtask } from "@tv-ui/core";
import { Focusable, HostList, Text, useFocus, type HostKeyEvent, type HostNode, type ListProps, type BoxProps, type OmitProps, useFocusVisible } from "../host";
import { Inert, FIT, styleFor, type StyleFor } from "../navigation";

export type { PaginationItem, PaginationWords } from "@tv-ui/core";

/** The controls around the pages. */
export type PaginationControl = "first" | "previous" | "next" | "last";

/** What a pagination button's look and content can follow. */
export interface PaginationButtonState {
  /** A page button's page; 0 for a control. */
  page: number;
  /** For a control. */
  control?: PaginationControl;
  /** The current page's button. */
  current: boolean;
  focused: boolean;
  disabled: boolean;
}

export interface PaginationStateProps {
  /** How many pages there are. */
  total: number;
  /** Controlled current page, 1-based. */
  page?: number;
  /** Initial page when uncontrolled. Default 1. */
  defaultPage?: number;
  /** Called with the page to show. */
  onPageChange?: (page: number) => void;
}

export interface PaginationState {
  /** The current page, within 1 and `total`. */
  page: Accessor<number>;
  /** Goes to a page (clamped): reports it through `onPageChange`, and keeps it when uncontrolled. */
  go(page: number): void;
}

/** The current page: controlled when `props.page` is set, else held here. */
export function createPagination(props: PaginationStateProps): PaginationState {
  const [own, setOwn] = createSignal(untrack(() => props.defaultPage ?? 1));
  const page = () => clampPage(props.page ?? own(), props.total);
  return {
    page,
    go(next) {
      const target = clampPage(next, props.total);
      if (target === page()) return;
      if (props.page === undefined) setOwn(target);
      props.onPageChange?.(target);
    },
  };
}

export interface PaginationProps extends PaginationStateProps, OmitProps<ListProps, "children" | "selected" | "onSelectedChange" | "wrap"> {
  /** Pages shown on each side of the current one. Default 1. */
  siblings?: number;
  /** Pages always shown at each end. Default 1. */
  boundaries?: number;
  /** `false` hides the page buttons: the controls and `status` only. Default `true`. */
  pages?: boolean;
  /** Shows the Previous and Next buttons. Default `true`. */
  previousNext?: boolean;
  /** Shows the First and Last buttons. Default `false`. */
  firstLast?: boolean;
  /** Every button ignores OK and the pointer, and the arrows skip them all. */
  disabled?: boolean;
  /** Each button's box: a style sheet (`$pressed` is the current page), or one per state. */
  buttonStyle?: StyleFor<PaginationButtonState>;
  /** Each button's transitions. */
  buttonTransition?: BoxProps["transition"];
  /** Draws a page button's content. Default: its number. */
  renderPage?: (page: number, state: Accessor<PaginationButtonState>) => Element;
  /** Draws a control's content. Default: its word (`words.previous`…). */
  renderControl?: (control: PaginationControl, state: Accessor<PaginationButtonState>) => Element;
  /** Draws a gap of hidden pages. Default `"…"`. */
  renderEllipsis?: () => Element;
  /** With `pages={false}`: drawn between the controls. Default `"3 / 10"`. */
  renderStatus?: (page: number, total: number) => Element;
  /** The controls' words and what is announced. Default: English. */
  words?: PaginationWords;
  fontFamily?: string;
  /** Default 30. */
  fontSize?: number;
  textColor?: Color;
  /** The current page's text. Default `textColor`. */
  currentTextColor?: Color;
}

/**
 * An unstyled pagination: Previous, the page buttons (with gaps for hidden pages), Next. The arrows
 * move between the buttons, OK or a click goes to a page, Page Up and Page Down (a remote's Channel
 * keys) go to the previous and next page, Home and End to the first and last. Focus follows the
 * current page, and leaves a control that the page change disables. Layout and look come from the
 * props you pass.
 */
export function Pagination(props: PaginationProps) {
  const state = createPagination(props);
  const focus = useFocus();
  const words = () => props.words ?? PAGINATION_WORDS;
  const [focused, setFocused] = createSignal<string | undefined>();
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  const items = createMemo<PaginationItem[]>(() =>
    props.pages === false ? [] : paginationItems({ page: state.page(), total: props.total, siblings: props.siblings, boundaries: props.boundaries }),
  );
  const slots: HostNode[] = [];
  const controls: Partial<Record<PaginationControl, HostNode>> = {};
  const rest = omit(
    props,
    "total",
    "page",
    "defaultPage",
    "onPageChange",
    "siblings",
    "boundaries",
    "pages",
    "previousNext",
    "firstLast",
    "disabled",
    "buttonStyle",
    "buttonTransition",
    "renderPage",
    "renderControl",
    "renderEllipsis",
    "renderStatus",
    "words",
    "fontFamily",
    "fontSize",
    "textColor",
    "currentTextColor",
  );

  const controlDisabled = (control: PaginationControl) =>
    !!props.disabled || props.total < 1 || (control === "first" || control === "previous" ? state.page() <= 1 : state.page() >= props.total);
  const target = (control: PaginationControl) =>
    control === "first" ? 1 : control === "last" ? props.total : state.page() + (control === "previous" ? -1 : 1);

  /** After a change: focus the current page's button, or `keep` while it can still be pressed. */
  const refocus = (keep?: PaginationControl) =>
    microtask(() => {
      flush();
      if (keep && !controlDisabled(keep) && controls[keep]) return focus(controls[keep]!);
      const slot = items().findIndex((i) => i.type === "page" && i.page === state.page());
      const node = slot >= 0 ? slots[slot] : (["next", "previous", "last", "first"] as const).map((c) => !controlDisabled(c) && controls[c]).find(Boolean);
      if (node) focus(node);
    });

  const go = (page: number, keep?: PaginationControl) => {
    if (clampPage(page, props.total) === state.page()) return;
    state.go(page);
    refocus(keep);
  };

  /** Page Up and Down, Home and End, on any button; a control keeps the focus while it can. */
  const keyDown = (control?: PaginationControl) => (e: HostKeyEvent) => {
    const action = paginationKey(e.key);
    if (!action || props.disabled) return false;
    go(target(action), control);
    return true;
  };

  const text = (content: string, current = false) => (
    <Text
      fontFamily={props.fontFamily}
      fontSize={props.fontSize ?? 30}
      color={current ? (props.currentTextColor ?? props.textColor) : props.textColor}
    >
      {content}
    </Text>
  );

  const Control = (p: { control: PaginationControl }) => {
    const s = createMemo<PaginationButtonState>(() => ({
      page: 0,
      control: p.control,
      current: false,
      focused: shown() && focused() === p.control,
      disabled: controlDisabled(p.control),
    }));
    return (
      <Focusable
        ref={(node: HostNode) => void (controls[p.control] = node)}
        style={styleFor(props.buttonStyle, s()) ?? FIT}
        transition={props.buttonTransition}
        disabled={s().disabled}
        label={words()[p.control]}
        onPress={() => go(target(p.control), p.control)}
        onKeyDown={keyDown(p.control)}
        onFocusChange={(on) => setFocused((f) => (on ? p.control : f === p.control ? undefined : f))}
      >
        {props.renderControl ? props.renderControl(p.control, s) : text(words()[p.control])}
      </Focusable>
    );
  };

  return (
    <HostList {...rest}>
      {props.firstLast && <Control control="first" />}
      {props.previousNext !== false && <Control control="previous" />}
      {props.pages === false ? (
        <Inert>{props.renderStatus ? props.renderStatus(state.page(), props.total) : text(`${state.page()} / ${props.total}`)}</Inert>
      ) : (
        <For each={items()} keyed={false}>
          {(item, slot) => {
            const page = () => {
              const i = item();
              return i.type === "page" ? i.page : 0;
            };
            const s = createMemo<PaginationButtonState>(() => ({
              page: page(),
              current: page() === state.page(),
              focused: shown() && focused() === `slot${slot}`,
              disabled: !!props.disabled || page() === 0,
            }));
            return (
              <Focusable
                ref={(node: HostNode) => void (slots[slot] = node)}
                style={styleFor(props.buttonStyle, s()) ?? FIT}
                transition={props.buttonTransition}
                states={{ $pressed: s().current }}
                disabled={s().disabled}
                label={page() ? pageLabel(page(), props.total, s().current, words()) : undefined}
                onPress={() => go(page())}
                onKeyDown={keyDown()}
                onFocusChange={(on) => setFocused((f) => (on ? `slot${slot}` : f === `slot${slot}` ? undefined : f))}
              >
                {page()
                  ? props.renderPage
                    ? props.renderPage(page(), s)
                    : text(String(page()), s().current)
                  : props.renderEllipsis
                    ? props.renderEllipsis()
                    : text("…")}
              </Focusable>
            );
          }}
        </For>
      )}
      {props.previousNext !== false && <Control control="next" />}
      {props.firstLast && <Control control="last" />}
    </HostList>
  );
}

import { createSignal, omit, untrack, type Element } from "solid-js";
import { otpBackspace, otpChars, otpDelete, otpGroups, otpInsert, otpLabel, otpMove, type Color, type OtpMode, type OtpState } from "@tv-ui/core";
import {
  Box,
  Focusable,
  Text,
  useTextInput,
  type FocusableProps,
  type HostKeyEvent,
  type HostPointerEvent,
  type OmitProps,
  type TextInputHandle,
  useFocusVisible,
} from "../host";

export type { OtpMode, OtpState } from "@tv-ui/core";

/** How the unstyled cells look. The styled kit passes its theme's. */
export interface OtpInputLook {
  /** Default 56. */
  cellWidth?: number;
  /** Default 72. */
  cellHeight?: number;
  /** Between cells. Default 12. */
  gap?: number;
  /** Between groups. Default `gap * 3`. */
  groupGap?: number;
  fontFamily?: string;
  /** Default 36. */
  fontSize?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** A cell's fill. Default `"#262626ff"`. */
  cellColor?: Color;
  /** A cell's border. Default `"#525252ff"`. */
  borderColor?: Color;
  /** The cell with the caret, while the field has focus: its border and the caret. Default `"#3b82f6ff"`. */
  activeColor?: Color;
  /** The border of every cell when `invalid`. Default `"#ef4444ff"`. */
  invalidColor?: Color;
  /** Default 2. */
  borderWidth?: number;
  /** The active cell's border. Default 3. */
  activeBorderWidth?: number;
  /** Default 12. */
  radius?: number;
  /** Drawn between groups, e.g. `"-"`. Default: nothing, only `groupGap`. */
  separator?: string;
  /** What a masked character is drawn as. Default `"•"`. */
  maskChar?: string;
}

/** What `renderCell` gets for each cell. */
export interface OtpCellState {
  index: number;
  /** The cell's character, `""` when empty (the real one, even when masked). */
  char: string;
  /** The caret is in it and the field has focus. */
  active: boolean;
  focused: boolean;
}

export interface OtpInputProps extends OmitProps<FocusableProps, "children" | "onPress" | "onKeyDown" | "onPointerDown"> {
  /** Cells. Default 6. */
  length?: number;
  /** Controlled code. */
  value?: string;
  /** Initial code when uncontrolled. */
  defaultValue?: string;
  /** Called with the code on every change. */
  onValueChange?: (code: string) => void;
  /** Called with the code when its last cell is filled: submit it here. */
  onComplete?: (code: string) => void;
  /** Digits only (default), or letters and digits (letters are upper-cased). */
  mode?: OtpMode;
  /** Draws every character as `maskChar`, and the code is not read out. */
  masked?: boolean;
  /** Cells per group: `3` shows 6 cells as 3 and 3; an array gives each group's size. */
  groups?: number | readonly number[];
  /** Clears the code each time the field gets focus. */
  clearOnFocus?: boolean;
  readOnly?: boolean;
  /** Marks the code as wrong: every cell's border in `invalidColor`. */
  invalid?: boolean;
  look?: OtpInputLook;
  /** Draws a cell's content (inside the cell's box). Default: its character, and the caret in an empty active cell. */
  renderCell?: (state: OtpCellState) => Element;
}

/**
 * An unstyled one-time-code field: a row of cells that takes one character each. Typing fills
 * them and moves on; Backspace goes back; Left and Right move the caret. OK, a click or a tap opens
 * the platform's keyboard (digits for a numeric code), and a paste fills the cells from the caret.
 * `onComplete` hears the code once the last cell is filled.
 */
export function OtpInput(props: OtpInputProps): Element {
  const openTextInput = useTextInput();
  const length = () => Math.max(1, props.length ?? 6);
  const mode = () => props.mode ?? "numeric";
  const look = () => props.look ?? {};
  const cw = () => look().cellWidth ?? 56;
  const ch = () => look().cellHeight ?? 72;
  const gap = () => look().gap ?? 12;
  const groupGap = () => look().groupGap ?? gap() * 3;

  const clean = (code: string) => otpChars(code, mode()).join("").slice(0, length());
  const [own, setOwn] = createSignal(untrack(() => clean(props.defaultValue ?? "")));
  const code = () => clean(props.value ?? own());
  const [at, setAt] = createSignal(0);
  const [focused, setFocused] = createSignal(false);
  // The focus look shows only while the focus is visible (not while the pointer is in use).
  const shown = useFocusVisible();
  // The state as last written: writes show after the next flush, and the next key may come first.
  let latest: OtpState = { code: untrack(code), at: 0 };
  let handle: TextInputHandle | null = null;

  const apply = (next: OtpState) => {
    const before = latest.code;
    latest = next;
    setAt(next.at);
    if (next.code !== before) {
      if (untrack(() => props.value) === undefined) setOwn(next.code);
      props.onValueChange?.(next.code);
      if (next.code.length === length() && before.length < length()) props.onComplete?.(next.code);
    }
    handle?.update(next.code, next.at, next.at, { masked: props.masked });
  };

  const editable = () => !props.disabled && !props.readOnly;

  const openEntry = () => {
    if (handle || !editable()) return;
    handle = openTextInput({
      value: latest.code,
      selectionStart: latest.at,
      selectionEnd: latest.at,
      masked: props.masked,
      inputMode: mode() === "numeric" ? "numeric" : "text",
      onInput(value, start) {
        const next = clean(value);
        apply({ code: next, at: Math.min(start, next.length, length() - 1) });
      },
      onPaste(text) {
        apply(otpInsert(latest, text, length(), mode()));
        return true;
      },
      onClose() {
        handle = null;
      },
    });
  };
  const closeEntry = () => {
    handle?.close();
    handle = null;
  };

  const onKeyDown = (e: HostKeyEvent) => {
    if (props.disabled) return false;
    // Keep `latest` in step with a value set from outside.
    if (latest.code !== untrack(code))
      latest = {
        code: untrack(code),
        at: Math.min(latest.at, untrack(code).length),
      };
    const s = latest;
    switch (e.key) {
      case "Enter":
        openEntry();
        return true;
      case "Escape":
      case "Back":
        if (!handle) return false;
        closeEntry();
        return true;
      case "Backspace":
        if (editable()) apply(otpBackspace(s));
        return true;
      case "Delete":
        if (editable()) apply(otpDelete(s));
        return true;
      case "ArrowLeft":
      case "ArrowRight": {
        const next = otpMove(s, e.key === "ArrowLeft" ? -1 : 1, length());
        // At either end the arrows move focus on.
        if (next.at === s.at) return false;
        apply(next);
        return true;
      }
      case "Home":
        apply({ ...s, at: 0 });
        return true;
      case "End":
        apply(otpMove(s, length(), length()));
        return true;
    }
    if (e.key.length > 2 || e.ctrl || e.meta || e.alt) return false;
    if (editable()) apply(otpInsert(s, e.key, length(), mode()));
    return true;
  };

  // Where each cell starts along the row, for drawing and for a press.
  const groups = () => otpGroups(length(), props.groups);
  const starts = () => {
    const out: number[] = [];
    let x = 0;
    groups().forEach((size, g) => {
      if (g > 0) x += groupGap() - gap();
      for (let i = 0; i < size; i++) {
        out.push(x);
        x += cw() + gap();
      }
    });
    return out;
  };
  const width = () => {
    const s = starts();
    return s.length ? s[s.length - 1]! + cw() : 0;
  };

  const onPointerDown = (e: HostPointerEvent) => {
    if (props.disabled) return false;
    const s = starts();
    let index = s.length - 1;
    for (let i = 0; i < s.length; i++) {
      if (e.x < s[i]! + cw() + gap() / 2) {
        index = i;
        break;
      }
    }
    apply(otpMove({ ...latest, at: 0 }, index, length()));
    openEntry();
    return true;
  };

  const cell = (i: number) => {
    const char = () => code()[i] ?? "";
    const active = () => shown() && focused() && at() === i;
    const border = () => {
      if (active())
        return {
          width: look().activeBorderWidth ?? 3,
          color: look().activeColor ?? "#3b82f6ff",
        };
      return {
        width: look().borderWidth ?? 2,
        color: props.invalid ? (look().invalidColor ?? "#ef4444ff") : (look().borderColor ?? "#525252ff"),
      };
    };
    const fontSize = () => look().fontSize ?? 36;
    const content = () =>
      props.renderCell ? (
        props.renderCell({
          index: i,
          char: char(),
          active: active(),
          focused: shown() && focused(),
        })
      ) : char() ? (
        <Text fontFamily={look().fontFamily} fontSize={fontSize()} color={look().textColor ?? "#fafafaff"}>
          {props.masked ? (look().maskChar ?? "•") : char()}
        </Text>
      ) : active() ? (
        <Box width={3} height={Math.round(fontSize() * 1.1)} color={look().activeColor ?? "#3b82f6ff"} />
      ) : null;
    return (
      <Box
        x={starts()[i]}
        width={cw()}
        height={ch()}
        direction="row"
        justify="center"
        align="center"
        radius={look().radius ?? 12}
        color={look().cellColor ?? "#262626ff"}
        border={border()}
      >
        {content()}
      </Box>
    );
  };
  const separators = () => {
    const sep = look().separator;
    if (!sep) return [];
    const s = starts();
    let i = 0;
    return groups()
      .slice(0, -1)
      .map((size) => {
        i += size;
        const x = s[i - 1]! + cw();
        return (
          <Box x={x} width={s[i]! - x} height={ch()} direction="row" justify="center" align="center">
            <Text fontFamily={look().fontFamily} fontSize={look().fontSize ?? 36} color={look().borderColor ?? "#525252ff"}>
              {sep}
            </Text>
          </Box>
        );
      });
  };

  const rest = omit(
    props,
    "length",
    "value",
    "defaultValue",
    "onValueChange",
    "onComplete",
    "mode",
    "masked",
    "groups",
    "clearOnFocus",
    "readOnly",
    "invalid",
    "look",
    "renderCell",
    "label",
    "onFocusChange",
  );

  return (
    <Focusable
      {...rest}
      width={width()}
      height={ch()}
      label={otpLabel({
        label: props.label,
        code: code(),
        length: length(),
        masked: props.masked,
        disabled: props.disabled,
      })}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onFocusChange={(on) => {
        setFocused(on);
        if (on) {
          if (props.clearOnFocus && editable()) apply({ code: "", at: 0 });
          else apply(otpMove({ code: untrack(code), at: 0 }, length(), length()));
        } else closeEntry();
        props.onFocusChange?.(on);
      }}
    >
      {Array.from({ length: length() }, (_, i) => cell(i))}
      {separators()}
    </Focusable>
  );
}

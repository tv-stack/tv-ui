import { For, createSignal, omit, untrack, type Element } from "solid-js";
import { inputLabel, type Color } from "@tv-ui/core";
import { Box, Focusable, Text, useBounds, useMeasureText, type FocusableProps, type HostLayout, type HostNode, type OmitProps, type Padding } from "../host";
import { createTextField, type TextField, type TextFieldProps } from "./createTextField";

export interface InputLookProps {
  /** Shown before the text, inside the field: an icon, a unit, a label. */
  prefix?: Element;
  /** Shown after the text, inside the field. */
  suffix?: Element;
  fontFamily?: string;
  /** Default 30. */
  fontSize?: number;
  /** Height of a line. Default `fontSize * 4 / 3`. */
  lineHeight?: number;
  /** The value's color. Default: the adapter's text color. */
  textColor?: Color;
  placeholderColor?: Color;
  caretColor?: Color;
  /** The selection's highlight, drawn behind the text. */
  selectionColor?: Color;
  /** The selection handles a touch selection shows. Default: `caretColor`. */
  handleColor?: Color;
  /** Default 3. */
  caretWidth?: number;
  /** Milliseconds per caret blink phase, or `false` for a steady caret. Default 500. A change reaches a caret that is blinking. */
  caretBlink?: number | false;
  /** What a masked value is drawn with. Default `"•"`. */
  maskChar?: string;
  /** Lines shown by a multi-line field. Default 3. */
  rows?: number;
  /** A multi-line field grows with its text up to this many lines, then scrolls. Default `rows`. */
  maxRows?: number;
  /** Marks the value as invalid for the announcer. */
  invalid?: boolean;
  /** Read by the announcer after the value: a hint, or what is wrong with the value. */
  description?: string;
  /** Receives the field's state, for controls around it (select all, move the caret). */
  fieldRef?: (field: TextField) => void;
}

// The field's own props win over a Focusable's, including props an adapter adds to every box.
export interface InputProps
  extends
    TextFieldProps,
    InputLookProps,
    OmitProps<
      FocusableProps,
      "children" | "onPress" | "onKeyDown" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "onContextMenu" | keyof TextFieldProps | keyof InputLookProps
    > {}

const sides = (p: Padding | undefined): [number, number, number, number] => {
  if (p === undefined) return [0, 0, 0, 0];
  if (typeof p === "number") return [p, p, p, p];
  if (p.length === 2) return [p[0], p[1], p[0], p[1]];
  return [p[0], p[1], p[2], p[3]];
};

/**
 * An unstyled text field. Focus it with the remote and press Enter (or click it, or start typing)
 * to edit: a caret appears, keys type, Left and Right move the caret, Shift selects, and Enter or
 * Back ends editing. A click places the caret, a drag selects, a double click selects a word. On a
 * touch screen a tap places the caret, a long press selects a word and handles drag its ends. The
 * platform's on-screen keyboard opens while it edits. Layout and look come from the props you pass.
 */
export function Input(props: InputProps) {
  const measureText = useMeasureText();
  const bounds = useBounds();
  let rootNode: HostNode | undefined;
  // The prefix and suffix fit their content; the adapter reports their widths, and the text gets the rest.
  const [prefixBox, setPrefixBox] = createSignal<HostLayout>({ x: 0, y: 0, width: 0, height: 0 });
  const [suffixBox, setSuffixBox] = createSignal<HostLayout>({ x: 0, y: 0, width: 0, height: 0 });
  const fontSize = () => props.fontSize ?? 30;
  const lineHeight = () => props.lineHeight ?? Math.round((fontSize() * 4) / 3);
  const rows = () => (props.multiline ? Math.max(1, props.rows ?? 3) : 1);
  const font = () => ({ fontFamily: props.fontFamily, fontSize: fontSize() });
  const measure = (text: string) => measureText(text, font());
  const padding = () => sides(props.padding ?? props.style?.padding);
  const gap = () => props.gap ?? props.style?.gap ?? 0;
  const hasPrefix = () => props.prefix != null;
  const hasSuffix = () => props.suffix != null;
  const innerWidth = () => Math.max(0, (props.width ?? props.style?.width ?? 0) - padding()[1] - padding()[3]);
  /** Where the text area starts in the field, and how wide it is. */
  const textLeft = () => padding()[3] + (hasPrefix() ? prefixBox().width + gap() : 0);
  const width = () => Math.max(0, innerWidth() - (hasPrefix() ? prefixBox().width + gap() : 0) - (hasSuffix() ? suffixBox().width + gap() : 0));

  const field = createTextField(
    props,
    {
      measure,
      width,
      lineHeight,
      rows: () => visibleRows(),
      maskChar: () => props.maskChar ?? "•",
      margin: () => fontSize(),
    },
    {
      caretBlink: () => props.caretBlink,
      origin: () => ({ x: textLeft(), y: textTop() }),
      imeRect: () =>
        untrack(() => {
          const b = rootNode ? bounds(rootNode) : null;
          if (!b) return undefined;
          const c = field.caret();
          const s = field.scroll();
          return { x: b.x + textLeft() + c.x - s.x, y: b.y + textTop() + c.y - s.y, width: 2, height: lineHeight() };
        }),
    },
  );
  untrack(() => props.fieldRef?.(field));
  /** What extensions add to the node: a plain object, filled before the view draws. */
  const extra = field.focusable;

  const visibleRows = () => (props.multiline ? Math.min(Math.max(rows(), field.lines().length), Math.max(rows(), props.maxRows ?? rows())) : 1);
  const viewportHeight = () => visibleRows() * lineHeight();
  const height = () => props.height ?? props.style?.height ?? viewportHeight() + padding()[0] + padding()[2];
  // One line sits in the middle of the field's height, several lines at its top.
  const textTop = () => (props.multiline ? padding()[0] : padding()[0] + Math.max(0, (height() - padding()[0] - padding()[2] - viewportHeight()) / 2));
  const empty = () => field.value() === "";
  /** A point of the node in the text area's coordinates. */
  const local = <E extends { x: number; y: number }>(e: E): E => ({ ...e, x: e.x - textLeft(), y: e.y - textTop() });
  /** The radius of a selection handle's knob. */
  const knob = () => Math.max(6, Math.round(lineHeight() / 4));
  /** The handles in the text area's coordinates, leaving out an end scrolled out of view. */
  const handleRects = () => {
    const h = field.handles();
    if (!h) return [];
    const s = field.scroll();
    return [h.start, h.end].map((r) => ({ ...r, x: r.x - s.x, y: r.y - s.y })).filter((r) => r.x >= 0 && r.x <= width() && r.y >= 0 && r.y < viewportHeight());
  };

  const rest = omit(
    props,
    "value",
    "defaultValue",
    "onValueChange",
    "placeholder",
    "readOnly",
    "masked",
    "maxLength",
    "pattern",
    "allow",
    "format",
    "inputMode",
    "multiline",
    "clearOnEscape",
    "onSubmit",
    "onEditingChange",
    "onPaste",
    "extensions",
    "prefix",
    "suffix",
    "fontFamily",
    "fontSize",
    "lineHeight",
    "textColor",
    "placeholderColor",
    "caretColor",
    "selectionColor",
    "handleColor",
    "caretWidth",
    "caretBlink",
    "maskChar",
    "rows",
    "maxRows",
    "invalid",
    "description",
    "fieldRef",
    "label",
    "onFocusChange",
    "height",
    "ref",
  );

  const text = (content: () => string, color: () => Color | undefined, x: () => number, y: () => number) => (
    <Text x={x()} y={y()} fontFamily={props.fontFamily} fontSize={fontSize()} lineHeight={lineHeight()} color={color()}>
      {content()}
    </Text>
  );

  return (
    <Focusable
      direction="row"
      align={props.multiline ? "start" : "center"}
      cursor={props.disabled ? undefined : "text"}
      {...rest}
      {...extra}
      ref={(n: HostNode) => {
        rootNode = n;
        if (typeof extra.ref === "function") (extra.ref as (node: HostNode) => void)(n);
        if (typeof props.ref === "function" && props.ref !== extra.ref) (props.ref as (node: HostNode) => void)(n);
      }}
      height={height()}
      label={inputLabel(props.label, {
        value: field.value(),
        placeholder: props.placeholder,
        masked: props.masked,
        multiline: props.multiline,
        readOnly: props.readOnly,
        invalid: props.invalid,
        message: props.description,
      })}
      onPress={() => field.startEditing()}
      onKeyDown={field.onKeyDown}
      onPointerDown={(e) => field.onPointerDown(local(e))}
      onPointerMove={(e) => field.onPointerMove(local(e))}
      onPointerUp={(e) => field.onPointerUp(local(e))}
      onFocusChange={(focused) => {
        field.onFocusChange(focused);
        props.onFocusChange?.(focused);
      }}
    >
      {hasPrefix() ? (
        <Box direction="row" align="center" height={viewportHeight()} onLayout={setPrefixBox}>
          {props.prefix}
        </Box>
      ) : null}
      {/* The text is clipped to its area; the handles below it are not. */}
      <Box width={width()} height={viewportHeight()}>
        <Box width={width()} height={viewportHeight()} clip>
          <For each={field.selectionRects()}>
            {(rect) => (
              <Box
                x={rect.x - field.scroll().x}
                y={rect.y - field.scroll().y}
                width={rect.width}
                height={rect.height}
                color={props.selectionColor ?? "#3b82f666"}
              />
            )}
          </For>
          {empty() && props.placeholder
            ? text(
                () => props.placeholder!,
                () => props.placeholderColor ?? "#a3a3a3ff",
                () => 0,
                () => 0,
              )
            : null}
          <For each={field.lines()} keyed={false}>
            {(line, row) =>
              text(
                () => line().text,
                () => props.textColor,
                () => -field.scroll().x,
                () => row * lineHeight() - field.scroll().y,
              )
            }
          </For>
          {field.layer}
          <Box
            x={field.caret().x - field.scroll().x}
            y={field.caret().y - field.scroll().y}
            width={props.caretWidth ?? 3}
            height={lineHeight()}
            color={props.caretColor ?? props.textColor ?? "#ffffffff"}
            alpha={field.caretOn() ? 1 : 0}
          />
        </Box>
        <For each={handleRects()}>
          {(rect) => (
            <Box
              x={rect.x - knob()}
              y={rect.y + lineHeight()}
              width={knob() * 2}
              height={knob() * 2}
              radius={knob()}
              color={props.handleColor ?? props.caretColor ?? props.textColor ?? "#ffffffff"}
            />
          )}
        </For>
      </Box>
      {hasSuffix() ? (
        <Box direction="row" align="center" height={viewportHeight()} onLayout={setSuffixBox}>
          {props.suffix}
        </Box>
      ) : null}
    </Focusable>
  );
}

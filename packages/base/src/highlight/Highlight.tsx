import { Match, Show, Switch, children, createMemo, createSignal, omit, type Element } from "solid-js";
import {
  HIGHLIGHT_DEFAULTS,
  highlightBracketLip,
  highlightCircleSvg,
  highlightCrossSvg,
  highlightPadding,
  highlightProgress,
  highlightRange,
  svgDataUrl,
  wrapLines,
  type Color,
  type HighlightBrackets,
  type HighlightPadding,
  type HighlightTiming,
  type HighlightType,
} from "@tv-ui/core";
import { Box, HostImage, Text, useHasImages, useMeasureText, type BoxProps, type HostLayout, type OmitProps } from "../host";
import { createLoop, useReducedMotion } from "../motion";

export type { HighlightBrackets, HighlightInsets, HighlightPadding, HighlightTiming, HighlightType } from "@tv-ui/core";
export { HIGHLIGHT_TYPES } from "@tv-ui/core";

export interface HighlightProps
  extends OmitProps<BoxProps, "children" | "color" | "padding" | "radius" | "direction" | "justify" | "align">,
    HighlightTiming {
  /**
   * The text or element to annotate. Plain text is measured with the adapter's `measureText`
   * (and wrapped at `width` when set); an element is measured from its laid-out size.
   */
  children: string | Element;
  /** Which annotation to draw around or over the content. Default `"highlight"`. */
  type?: HighlightType;
  /** For `type="bracket"`: which sides to draw (`"left"`, `"right"`, or `"both"`). Default `"both"`. */
  brackets?: HighlightBrackets;
  /** Annotation color: marker fill for `"highlight"`, stroke color for the other six types. */
  color?: Color;
  /** Stroke thickness in stage pixels for stroke types. Default `3`. */
  strokeWidth?: number;
  /** Space around the annotated content: all sides, `[vertical, horizontal]`, or `[top, right, bottom, left]`. */
  padding?: HighlightPadding;
  /** Corner radius in stage pixels for `"highlight"` fill and `"box"` outline. Default `0`. */
  radius?: number;
  /** Whether the annotation is shown. Default `true`. */
  active?: boolean;
  /**
   * Animates drawing the annotation when `active` turns `true`. Set `false` (or under reduced
   * motion) to draw it at once with no frame loop. Default `true`.
   */
  animated?: boolean;
  /** Text color when `children` is plain text. */
  textColor?: Color;
  /** Font family when `children` is plain text. */
  fontFamily?: string;
  /** Font size in stage pixels when `children` is plain text. Default `30`. */
  fontSize?: number;
  /** Line height in stage pixels when `children` is plain text. Default `Math.round((fontSize * 4) / 3)`. */
  lineHeight?: number;
  /** With `width` and plain text: at most this many lines, the last one cut with an ellipsis. */
  maxLines?: number;
}

/**
 * Unstyled text annotation supporting seven mark types: `"highlight"`, `"circle"`, `"box"`,
 * `"bracket"`, `"crossed-off"`, `"strike-through"`, and `"underline"`. Measures plain text with
 * the adapter's `measureText` or custom elements from layout, animates draw-in on the shared
 * frame clock (stopping once drawn and skipped under reduced motion), and takes no focus.
 * `"circle"` and `"crossed-off"` draw crisp SVGs through `HostImage` when the adapter has images,
 * falling back to plain boxes without them.
 */
export function Highlight(props: HighlightProps): Element {
  const measure = useMeasureText();
  const images = useHasImages();
  const reduced = useReducedMotion();
  const [measured, setMeasured] = createSignal<{ width: number; height: number }>({ width: 0, height: 0 });
  const onMeasure = (layout: HostLayout) => {
    setMeasured((prev) => (prev.width === layout.width && prev.height === layout.height ? prev : { width: layout.width, height: layout.height }));
  };

  // Resolved once so element children are never instantiated twice.
  const resolved = children(() => props.children);
  const plainText = createMemo(() => {
    const items = resolved.toArray();
    if (items.length === 0) return "";
    if (items.every((item) => typeof item === "string" || typeof item === "number")) return items.map(String).join("");
    return null;
  });

  const type = () => props.type ?? HIGHLIGHT_DEFAULTS.type;
  const brackets = () => props.brackets ?? HIGHLIGHT_DEFAULTS.brackets;
  const active = () => props.active !== false;
  const sw = () => Math.max(1, props.strokeWidth ?? HIGHLIGHT_DEFAULTS.strokeWidth);
  const fontSize = () => props.fontSize ?? 30;
  const lineHeight = () => props.lineHeight ?? Math.round((fontSize() * 4) / 3);
  const pad = () => highlightPadding(props.padding, type(), brackets());
  const color = () => props.color ?? (type() === "highlight" ? "#ffffff44" : "#ffffffff");
  const radius = () => Math.max(0, props.radius ?? 0);

  const textLines = createMemo(() => {
    const text = plainText();
    if (text === null || !text) return 0;
    const font = { fontFamily: props.fontFamily, fontSize: fontSize() };
    const wrapped = wrapLines(text, (s) => measure(s, font), props.width).length;
    return props.maxLines ? Math.min(props.maxLines, wrapped) : wrapped;
  });

  const contentW = createMemo(() => {
    if (props.width !== undefined) return Math.max(0, props.width);
    const text = plainText();
    if (text === null) return measured().width;
    if (!text) return 0;
    const font = { fontFamily: props.fontFamily, fontSize: fontSize() };
    return Math.max(0, ...text.split("\n").map((line) => Math.ceil(measure(line, font))));
  });

  const contentH = createMemo(() => {
    if (props.height !== undefined) return Math.max(0, props.height);
    const text = plainText();
    if (text === null) return measured().height;
    if (!text) return 0;
    return Math.max(1, textLines()) * lineHeight();
  });

  const outerW = () => (contentW() > 0 ? contentW() + pad().left + pad().right : 0);
  const outerH = () => (contentH() > 0 ? contentH() + pad().top + pad().bottom : 0);
  // Boolean memo so layout width/height changes do not restart a finished draw-in animation.
  const ready = createMemo(() => outerW() > 0 && outerH() > 0);
  const delay = () => Math.max(0, props.delay ?? HIGHLIGHT_DEFAULTS.delay);
  const duration = () => Math.max(0, props.duration ?? HIGHLIGHT_DEFAULTS.duration);
  const animates = () => active() && props.animated !== false && !reduced() && ready() && duration() + delay() > 0;
  const phase = createLoop(() => ({
    period: Math.max(1, duration() + delay()),
    running: animates(),
    once: true,
  }));
  const progress = createMemo(() => {
    if (!active() || !ready()) return 0;
    if (!animates()) return 1;
    return highlightProgress(phase() * (duration() + delay()), {
      duration: duration(),
      delay: delay(),
      easing: props.easing,
    });
  });

  const strikeY = () => pad().top + Math.round((contentH() - sw()) / 2);

  const rest = omit(
    props,
    "children",
    "type",
    "brackets",
    "color",
    "strokeWidth",
    "padding",
    "radius",
    "active",
    "animated",
    "duration",
    "delay",
    "easing",
    "textColor",
    "fontFamily",
    "fontSize",
    "lineHeight",
    "maxLines",
    "width",
    "height",
  );

  const renderCircle = () => {
    const circleSrc = createMemo(() => svgDataUrl(highlightCircleSvg(outerW(), outerH(), sw())));
    const shape = (x: () => number, y: () => number) =>
      images ? (
        <HostImage x={x()} y={y()} width={outerW()} height={outerH()} src={circleSrc()} svg fit="fill" color={color()} />
      ) : (
        <Box x={x()} y={y()} width={outerW()} height={outerH()} border={{ width: sw(), color: color() }} radius={Math.ceil(outerH() / 2)} />
      );
    const midY = () => Math.round(outerH() / 2);
    const pTop = () => highlightRange(progress(), 0, 0.5);
    const pBot = () => highlightRange(progress(), 0.5, 1);
    return (
      <Show
        when={progress() < 1}
        fallback={shape(
          () => 0,
          () => 0,
        )}
      >
        <Show when={pTop() > 0}>
          <Box x={0} y={0} width={Math.max(1, outerW() * pTop())} height={midY()} clip>
            {shape(
              () => 0,
              () => 0,
            )}
          </Box>
        </Show>
        <Show when={pBot() > 0}>
          <Box x={outerW() * (1 - pBot())} y={midY()} width={Math.max(1, outerW() * pBot())} height={outerH() - midY()} clip>
            {shape(
              () => -outerW() * (1 - pBot()),
              () => -midY(),
            )}
          </Box>
        </Show>
      </Show>
    );
  };

  const renderBox = () => {
    const p0 = () => highlightRange(progress(), 0, 0.25);
    const p1 = () => highlightRange(progress(), 0.25, 0.5);
    const p2 = () => highlightRange(progress(), 0.5, 0.75);
    const p3 = () => highlightRange(progress(), 0.75, 1);
    return (
      <Show when={progress() < 1} fallback={<Box x={0} y={0} width={outerW()} height={outerH()} border={{ width: sw(), color: color() }} radius={radius()} />}>
        <Show when={p0() > 0}>
          <Box x={0} y={0} width={Math.max(1, outerW() * p0())} height={sw()} color={color()} radius={sw() / 2} />
        </Show>
        <Show when={p1() > 0}>
          <Box x={outerW() - sw()} y={0} width={sw()} height={Math.max(1, outerH() * p1())} color={color()} radius={sw() / 2} />
        </Show>
        <Show when={p2() > 0}>
          <Box x={outerW() * (1 - p2())} y={outerH() - sw()} width={Math.max(1, outerW() * p2())} height={sw()} color={color()} radius={sw() / 2} />
        </Show>
        <Show when={p3() > 0}>
          <Box x={0} y={outerH() * (1 - p3())} width={sw()} height={Math.max(1, outerH() * p3())} color={color()} radius={sw() / 2} />
        </Show>
      </Show>
    );
  };

  const renderBracket = () => {
    const lip = () => highlightBracketLip(outerW(), outerH(), sw());
    const sTop = () => highlightRange(progress(), 0, 0.15);
    const sSpine = () => highlightRange(progress(), 0.15, 0.85);
    const sBot = () => highlightRange(progress(), 0.85, 1);
    const leftOn = () => brackets() === "left" || brackets() === "both";
    const rightOn = () => brackets() === "right" || brackets() === "both";
    return (
      <>
        <Show when={leftOn()}>
          <Show when={sTop() > 0}>
            <Box x={lip() * (1 - sTop())} y={0} width={Math.max(1, lip() * sTop())} height={sw()} color={color()} radius={sw() / 2} />
          </Show>
          <Show when={sSpine() > 0}>
            <Box x={0} y={0} width={sw()} height={Math.max(1, outerH() * sSpine())} color={color()} radius={sw() / 2} />
          </Show>
          <Show when={sBot() > 0}>
            <Box x={0} y={Math.max(0, outerH() - sw())} width={Math.max(1, lip() * sBot())} height={sw()} color={color()} radius={sw() / 2} />
          </Show>
        </Show>
        <Show when={rightOn()}>
          <Show when={sTop() > 0}>
            <Box x={Math.max(0, outerW() - lip())} y={0} width={Math.max(1, lip() * sTop())} height={sw()} color={color()} radius={sw() / 2} />
          </Show>
          <Show when={sSpine() > 0}>
            <Box x={Math.max(0, outerW() - sw())} y={0} width={sw()} height={Math.max(1, outerH() * sSpine())} color={color()} radius={sw() / 2} />
          </Show>
          <Show when={sBot() > 0}>
            <Box x={Math.max(0, outerW() - lip() * sBot())} y={Math.max(0, outerH() - sw())} width={Math.max(1, lip() * sBot())} height={sw()} color={color()} radius={sw() / 2} />
          </Show>
        </Show>
      </>
    );
  };

  const renderCrossedOff = () => {
    if (!images) {
      return <Box x={0} y={strikeY()} width={Math.max(1, outerW() * progress())} height={sw()} color={color()} radius={sw() / 2} />;
    }
    const bothSrc = createMemo(() => svgDataUrl(highlightCrossSvg(outerW(), outerH(), sw(), "both")));
    const stroke1Src = createMemo(() => svgDataUrl(highlightCrossSvg(outerW(), outerH(), sw(), 1)));
    const stroke2Src = createMemo(() => svgDataUrl(highlightCrossSvg(outerW(), outerH(), sw(), 2)));
    const p1 = () => highlightRange(progress(), 0, 0.5);
    const p2 = () => highlightRange(progress(), 0.5, 1);
    return (
      <Show when={progress() < 1} fallback={<HostImage x={0} y={0} width={outerW()} height={outerH()} src={bothSrc()} svg fit="fill" color={color()} />}>
        <Show when={p1() > 0}>
          <Box x={0} y={0} width={Math.max(1, outerW() * p1())} height={outerH()} clip>
            <HostImage x={0} y={0} width={outerW()} height={outerH()} src={stroke1Src()} svg fit="fill" color={color()} />
          </Box>
        </Show>
        <Show when={p2() > 0}>
          <Box x={outerW() * (1 - p2())} y={0} width={Math.max(1, outerW() * p2())} height={outerH()} clip>
            <HostImage x={-outerW() * (1 - p2())} y={0} width={outerW()} height={outerH()} src={stroke2Src()} svg fit="fill" color={color()} />
          </Box>
        </Show>
      </Show>
    );
  };

  return (
    <Box {...rest} width={outerW()} height={outerH()}>
      <Show when={type() === "highlight" && progress() > 0}>
        <Show when={progress() < 1} fallback={<Box x={0} y={0} width={outerW()} height={outerH()} color={color()} radius={radius()} />}>
          <Box x={0} y={0} width={Math.max(1, outerW() * progress())} height={outerH()} clip>
            <Box x={0} y={0} width={outerW()} height={outerH()} color={color()} radius={radius()} />
          </Box>
        </Show>
      </Show>
      <Show
        when={plainText() !== null}
        fallback={
          <Box x={pad().left} y={pad().top} direction="row" onLayout={onMeasure}>
            {resolved()}
          </Box>
        }
      >
        <Text
          x={pad().left}
          y={pad().top}
          fontFamily={props.fontFamily}
          fontSize={fontSize()}
          lineHeight={lineHeight()}
          color={props.textColor}
          width={props.width}
          maxLines={props.maxLines}
        >
          {plainText()!}
        </Text>
      </Show>
      <Show when={type() !== "highlight" && progress() > 0}>
        <Switch>
          <Match when={type() === "underline"}>
            <Box x={0} y={Math.max(0, outerH() - sw())} width={Math.max(1, outerW() * progress())} height={sw()} color={color()} radius={sw() / 2} />
          </Match>
          <Match when={type() === "strike-through"}>
            <Box x={0} y={strikeY()} width={Math.max(1, outerW() * progress())} height={sw()} color={color()} radius={sw() / 2} />
          </Match>
          <Match when={type() === "box"}>{renderBox()}</Match>
          <Match when={type() === "bracket"}>{renderBracket()}</Match>
          <Match when={type() === "circle"}>{renderCircle()}</Match>
          <Match when={type() === "crossed-off"}>{renderCrossedOff()}</Match>
        </Switch>
      </Show>
    </Box>
  );
}

// What the styled overlays share: the panel a dialog or a sheet draws (a header with a title, a
// description and a close button, a body, a footer of buttons), moving the remote's focus between
// those parts, and the theme's look for them. Opt-in: imported by the overlay components only.
import { focusRing, noRing } from "@tv-ui/core";
import { createSignal, type Element } from "solid-js";
import { x } from "@tv-ui/core/icons";
import { Icon } from "../icon";
import {
  Box,
  Button,
  FocusScope,
  HostList,
  ScrollBody,
  Text,
  useFocus,
  useHasFocusable,
  useOverlay,
  type HostKeyEvent,
  type HostLayout,
  type HostNode,
} from "@tv-ui/base";
import type { Color, ThemeTokens } from "@tv-ui/core";
import { useTheme } from "../theme";

/** The scrim's color: the theme's `colors.overlay`, else black at 70%. */
export const scrimColor = (theme: ThemeTokens): Color => theme.colors.overlay ?? "#000000b3";

/**
 * Moves the remote's focus between the parts of a panel (its header, body and footer) with Up and
 * Down, skipping a part with nothing focusable. Each part is a focus scope; a key a part leaves over
 * reaches the panel, which calls `onKeyDown`.
 */
export function createSections(count: number) {
  const focus = useFocus();
  const hasFocusable = useHasFocusable();
  const nodes: (HostNode | undefined)[] = [];
  const within: boolean[] = [];
  const current = () => within.lastIndexOf(true);
  // Read without moving focus: an adapter may apply a focus change only later.
  const takes = (k: number) => !!nodes[k] && hasFocusable(nodes[k]!);
  const onKeyDown = (e: HostKeyEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    const from = current();
    if (!step || from < 0) return false;
    for (let k = from + step; k >= 0 && k < count; k += step) {
      if (!takes(k)) continue;
      focus(nodes[k]!);
      return true;
    }
    return true;
  };
  const part = (k: number) => ({
    ref: (n: HostNode) => (nodes[k] = n),
    onFocusWithin: (on: boolean) => (within[k] = on),
  });
  /** The first part, in `order`, with something focusable: what the panel focuses first. */
  const focusFirst = (order: number[]): HostNode | null => {
    for (const k of order) if (takes(k)) return nodes[k]!;
    return null;
  };
  return { onKeyDown, part, focusFirst };
}

/** A round × button, in the theme's look: closes the overlay around it, with the reason `"dismiss"`. */
export function CloseButton(props: { label?: string; onPress?: () => void }) {
  const theme = useTheme();
  const overlay = useOverlay();
  const size = theme.typography.md.lineHeight + theme.spacing.xs;
  return (
    <Button
      label={props.label ?? "Close"}
      width={size}
      height={size}
      onPress={props.onPress ?? (() => overlay.close("dismiss"))}
      style={{
        direction: "row",
        justify: "center",
        align: "center",
        radius: theme.radius.full,
        color: "#00000000",
        scale: 1,
        border: noRing(theme),
        $focus: { color: theme.colors.muted, scale: theme.focus.scale, border: focusRing(theme) },
      }}
      transition={{ scale: { duration: theme.motion.duration, easing: theme.motion.easing } }}
    >
      <Icon icon={x} size={theme.typography.md.fontSize} color={theme.colors.mutedForeground} strokeWidth={2.5} />
    </Button>
  );
}

export interface PanelProps {
  title?: string;
  description?: string;
  /** Before the title: an icon, a status mark. */
  icon?: Element;
  /** A × button at the header's end. */
  closeButton?: boolean;
  /** The label the close button announces. Default `"Close"`. */
  closeLabel?: string;
  /** The panel's inner width (its width less the padding). */
  width: number;
  children?: Element;
  /** Buttons, laid out in a row at the bottom. */
  footer?: Element;
  /** Where the footer's buttons sit. Default `"end"`. */
  footerAlign?: "start" | "center" | "end";
  /** With a height, the body scrolls: Up and Down, the wheel, a drag. */
  bodyHeight?: number;
  /** What the scrolling body announces when it takes focus. */
  bodyLabel?: string;
  /**
   * Receives the panel's first focus: the body's first focusable, else the footer's, else the
   * header's (the ×), for the layer's `autofocus`.
   */
  autofocusRef?: (first: () => HostNode | null) => void;
}

/** A panel's content: header, body, footer, in the theme's type and spacing, with Up and Down between them. */
export function Panel(props: PanelProps) {
  const theme = useTheme();
  const sections = createSections(3);
  props.autofocusRef?.(() => sections.focusFirst([1, 2, 0]));
  const type = theme.typography;
  const hasHeader = () => !!(props.title || props.description || props.icon || props.closeButton);
  // The title column gets a set width (what the icon and the × leave): a row of text that only
  // grows is not laid out again once its text is measured.
  const [iconWidth, setIconWidth] = createSignal(0);
  const closeSize = () => (props.closeButton ? type.md.lineHeight + theme.spacing.xs + theme.spacing.sm : 0);
  const textWidth = () => props.width - closeSize() - (props.icon ? iconWidth() + theme.spacing.sm : 0);
  return (
    <FocusScope direction="column" gap={theme.spacing.md} width={props.width} onKeyDown={sections.onKeyDown}>
      {hasHeader() && (
        <FocusScope direction="row" gap={theme.spacing.sm} align="start" width={props.width} {...sections.part(0)}>
          {props.icon && <Box direction="row" onLayout={(l: HostLayout) => setIconWidth(l.width)}>{props.icon}</Box>}
          <Box direction="column" gap={theme.spacing.xs} width={textWidth()}>
            {props.title && (
              <Text fontFamily={type.fontFamily} fontSize={type.lg.fontSize} lineHeight={type.lg.lineHeight} color={theme.colors.surfaceForeground}>
                {props.title}
              </Text>
            )}
            {props.description && (
              <Text
                fontFamily={type.fontFamily}
                fontSize={type.sm.fontSize}
                lineHeight={type.sm.lineHeight}
                color={theme.colors.mutedForeground}
                width={textWidth()}
              >
                {props.description}
              </Text>
            )}
          </Box>
          {props.closeButton && <CloseButton label={props.closeLabel} />}
        </FocusScope>
      )}
      {props.children != null && (
        <FocusScope direction="column" gap={theme.spacing.sm} width={props.width} {...sections.part(1)}>
          {props.bodyHeight !== undefined ? (
            <ScrollBody
              width={props.width}
              height={props.bodyHeight}
              label={props.bodyLabel ?? props.title}
              thumbColor={theme.colors.border}
              radius={theme.radius.sm}
              style={{ border: noRing(theme), $focus: { border: focusRing(theme) } }}
            >
              {props.children}
            </ScrollBody>
          ) : (
            props.children
          )}
        </FocusScope>
      )}
      {props.footer != null && (
        <FocusScope direction="row" width={props.width} justify={props.footerAlign ?? "end"} {...sections.part(2)}>
          <HostList gap={theme.spacing.sm}>{props.footer}</HostList>
        </FocusScope>
      )}
    </FocusScope>
  );
}

/** Body text in the theme's look, wrapped to `width`. */
export function PanelText(props: { children: string; width?: number; muted?: boolean }) {
  const theme = useTheme();
  return (
    <Text
      fontFamily={theme.typography.fontFamily}
      fontSize={theme.typography.md.fontSize}
      lineHeight={theme.typography.md.lineHeight}
      color={props.muted ? theme.colors.mutedForeground : theme.colors.surfaceForeground}
      width={props.width}
    >
      {props.children}
    </Text>
  );
}

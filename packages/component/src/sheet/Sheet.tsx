import { omit, untrack, type Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { type OmitProps, Sheet as BaseSheet, useViewport, type SheetProps as BaseSheetProps, type HostNode, type Padding } from "@tv-ui/base";
import { useTheme } from "../theme";
import { Panel, scrimColor } from "../overlay";

export interface SheetProps extends OmitProps<BaseSheetProps, "children" | "scrim"> {
  title?: string;
  description?: string;
  /** Where the header's title and description sit. Default `"start"`. */
  titleAlign?: "start" | "center";
  icon?: Element;
  children?: Element;
  /** Buttons along the bottom. */
  footer?: Element;
  footerAlign?: "start" | "center" | "end";
  /** A × button in the header. Default `true`. */
  closeButton?: boolean;
  closeLabel?: string;
  /** With a height, the body scrolls by Up and Down, the wheel and a drag. */
  bodyHeight?: number;
  bodyLabel?: string;
  /** Dims the app behind it. Default `true`. */
  scrim?: boolean;
  /** Slides in and out with the theme's motion: `false` for none. Default `true`. */
  animated?: boolean;
}

/**
 * A styled sheet: a surface panel along one edge of the screen (the right by default), with a title,
 * a close button, a body and buttons, sliding in over a dimmed app. Settings, filters, details,
 * navigation. Back, a press outside or the close button closes it, and focus goes back.
 */
export function Sheet(props: SheetProps) {
  const theme = useTheme();
  // The panel's first focus: its body, else its footer, else its header.
  let first: (() => HostNode | null) | undefined;
  const viewport = useViewport();
  const rest = omit(props, "title", "description", "titleAlign", "icon", "children", "footer", "footerAlign", "closeButton", "closeLabel", "bodyHeight", "bodyLabel", "scrim", "animated", "padding");
  // With drag to close: docked at the bottom; the pill strip occupies the top padding band so
  // top-edge-to-header matches the bottom padding.
  const docked = untrack(() => !!props.drag && (props.drag.touch || props.drag.pointer));
  const side = () => (docked ? "bottom" : (props.side ?? "right"));
  const horizontal = () => side() === "left" || side() === "right";
  const size = () => props.size ?? (horizontal() ? 640 : 400);
  const pad = () => (typeof props.padding === "number" ? props.padding : theme.spacing.lg);
  const padding = (): Padding =>
    props.padding !== undefined && typeof props.padding !== "number" ? props.padding : docked ? [0, pad(), pad(), pad()] : pad();
  return (
    <BaseSheet
      motion={props.animated === false ? undefined : { duration: theme.motion.duration + (docked ? 0 : 100), easing: theme.motion.easing }}
      color={theme.colors.surface}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      padding={padding()}
      autofocus={() => first?.() ?? null}
      {...rest}
      size={size()}
      title={props.title}
      description={props.description}
      scrim={props.scrim === false ? false : scrimColor(theme)}
    >
      <Panel
        autofocusRef={(f) => (first = f)}
        width={(horizontal() ? size() : viewport().width) - 2 * pad()}
        title={props.title}
        description={props.description}
        titleAlign={props.titleAlign}
        icon={props.icon}
        closeButton={props.closeButton ?? true}
        closeLabel={props.closeLabel}
        footer={props.footer}
        footerAlign={props.footerAlign}
        bodyHeight={props.bodyHeight}
        bodyLabel={props.bodyLabel}
      >
        {props.children}
      </Panel>
    </BaseSheet>
  );
}

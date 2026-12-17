// The link chip: while the pointer is over a link, its address in a small chip at the stage's
// bottom corner, as a page's status bar shows it. Opt-in: `<LinkStatus />` from
// `@tv-ui/base/link/status` (styled: `@tv-ui/component/link/status`), with the adapter's `links`
// extension, which tells which link the pointer is over. Without it, or on a TV, it draws nothing.
import { Show, type Element } from "solid-js";
import { resolveHref, type Color, globalScope } from "@tv-ui/core";
import { Box, Text, useLinks, useMeasureText, useViewport } from "../../host";

/** How the chip looks. The styled kit passes its theme's. */
export interface LinkStatusLook {
  fontFamily?: string;
  /** Default 22. */
  fontSize?: number;
  /** Default 32. */
  lineHeight?: number;
  /** Default `"#fafafaff"`. */
  textColor?: Color;
  /** Default `"#262626ff"`. */
  color?: Color;
  border?: { width: number; color: Color };
  /** Default 8. */
  radius?: number;
  /** Space around the text, left and right. Default 12. */
  padding?: number;
}

export interface LinkStatusProps {
  /** `"start"` (the default) puts it at the bottom left, `"end"` at the bottom right. */
  corner?: "start" | "end";
  /** Space between it and the stage's edges. Default 16. */
  inset?: number;
  /** Its widest, past which the address is cut with an ellipsis. Default half the stage. */
  maxWidth?: number;
  look?: LinkStatusLook;
}

/**
 * The address of the link under the pointer, at the bottom of the stage, as long as the pointer is
 * over it; it goes when the pointer leaves the link or a key is pressed. It takes no focus and no
 * press. Render it last in the app (above the screens).
 */
export function LinkStatus(props: LinkStatusProps): Element {
  const links = useLinks();
  const viewport = useViewport();
  const look = () => props.look ?? {};
  const inset = () => props.inset ?? 16;
  const lineHeight = () => look().lineHeight ?? 32;
  const pad = () => look().padding ?? 12;
  const height = () => lineHeight() + pad();
  const maxWidth = () => props.maxWidth ?? Math.round(viewport().width / 2);
  const measure = useMeasureText();
  const font = () => ({ fontFamily: look().fontFamily, fontSize: look().fontSize ?? 22 });
  return (
    <Show when={links?.hovered()}>
      {(href) => {
        const url = () => resolveHref(href(), globalScope.location?.href);
        const textWidth = () => Math.min(Math.ceil(measure(url(), font())), maxWidth() - 2 * pad());
        const width = () => textWidth() + 2 * pad();
        return (
          <Box
            x={props.corner === "end" ? viewport().width - inset() - width() : inset()}
            y={viewport().height - inset() - height()}
            width={width()}
            height={height()}
            direction="row"
            align="center"
            padding={[0, pad()]}
            color={look().color ?? "#262626ff"}
            radius={look().radius ?? 8}
            border={look().border}
          >
            <Text
              fontFamily={font().fontFamily}
              fontSize={font().fontSize}
              lineHeight={lineHeight()}
              color={look().textColor ?? "#fafafaff"}
              width={textWidth()}
              maxLines={1}
            >
              {url()}
            </Text>
          </Box>
        );
      }}
    </Show>
  );
}

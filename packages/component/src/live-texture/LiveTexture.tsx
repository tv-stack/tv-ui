import { merge } from "solid-js";
import { LiveTexture as BaseLiveTexture, type LiveTextureProps as BaseLiveTextureProps } from "@tv-ui/base";
import { useTheme } from "../theme";

export { createLiveSource } from "@tv-ui/base";
export type { LiveSource, LiveTextureSource } from "@tv-ui/base";

export interface LiveTextureProps extends BaseLiveTextureProps {}

/**
 * Live pixels (a canvas, a bitmap, a video) with the theme's look: `radius.md` corners, and `muted`
 * behind them, which shows around a picture of another shape and while there is none.
 */
export function LiveTexture(props: LiveTextureProps) {
  const theme = useTheme();
  return <BaseLiveTexture {...merge({ color: theme.colors.muted, radius: theme.radius.md }, props)} />;
}

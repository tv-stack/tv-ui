// The styled inline tokens of an Input: `extensions={[tokens({ table })]}`, from
// `@tv-ui/component/input/tokens`. The base's tokens, with chips, suggestions and previews in the
// theme's look, and TokenText to show a value with its tokens elsewhere.
import type { Element } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { TokenText as BaseTokenText, tokens as baseTokens, type TokenLook, type TokenTextProps, type TokensOptions } from "@tv-ui/base/input/tokens";
import type { TextFieldExtension } from "@tv-ui/base";
import type { ThemeTokens } from "@tv-ui/core";
import { useTheme } from "../../theme";

export * from "@tv-ui/base/input/tokens";

/** The chips' and the cards' look in `theme`: a secondary fill, the ring color when selected or active. */
export function tokenLook(theme: ThemeTokens): TokenLook {
  const c = theme.colors;
  return {
    fontFamily: theme.typography.fontFamily,
    textColor: c.secondaryForeground,
    color: c.secondary,
    selectedColor: c.ring,
    radius: theme.radius.sm,
    padding: theme.spacing.xs,
    menuColor: c.surface,
    menuTextColor: c.surfaceForeground,
    activeColor: c.ring,
    border: { width: borderWidth(theme), color: c.border },
  };
}

/** Inline tokens (see the base's `tokens`), drawn in the theme. `look` overrides parts of it. */
export function tokens(options: TokensOptions): TextFieldExtension {
  return (field, props, place, view) => baseTokens({ ...options, look: { ...tokenLook(useTheme()), ...options.look } })(field, props, place, view);
}

/** A value with its tokens as chips, in the theme's text style (`size` like an Input's). */
export function TokenText(props: Omit<TokenTextProps, "fontFamily" | "fontSize" | "lineHeight" | "textColor"> & { size?: "sm" | "md" | "lg" }): Element {
  const theme = useTheme();
  const type = () => theme.typography[props.size ?? "md"];
  return (
    <BaseTokenText
      value={props.value}
      table={props.table}
      render={props.render}
      fontFamily={theme.typography.fontFamily}
      fontSize={type().fontSize}
      lineHeight={type().lineHeight}
      textColor={theme.colors.foreground}
      look={{ ...tokenLook(theme), ...props.look }}
    />
  );
}

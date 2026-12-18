import { sideInset } from "@tv-ui/core";
import { For, Show } from "solid-js";
import { Box, Focusable, List, Text, useTheme, useViewport, type Color } from "@tv-ui/component";
import { imageProps, motionOf, textOf, tileStyle } from "../shared/style";

export interface Profile {
  id: string | number;
  name: string;
  /** Avatar image URL. Without one the avatar shows the name's initial on `color`. */
  image?: string;
  /** Avatar fill. Default `colors.secondary`. */
  color?: Color;
  /** A small line under the name: "Kids". */
  note?: string;
}

export interface ProfilePickerProps {
  profiles: readonly Profile[];
  onSelect: (profile: Profile) => void;
  /** Heading. Default "Who's watching?". */
  title?: string;
  /** Shows an Add tile after the profiles. */
  onAdd?: () => void;
  /** Text of the Add tile. Default "Add profile". */
  addLabel?: string;
  /** The id of the profile that takes focus first (the last one used). */
  selected?: Profile["id"];
  /** Avatar size. Default 200. On a stage too narrow for the row (a phone's), the avatars shrink and the gaps narrow so it fits. */
  avatarSize?: number;
  /** Default: The stage's width (`useViewport`): 1920 on a TV. */
  width?: number;
  /** Default: The stage's height (`useViewport`): 1080 on a TV. */
  height?: number;
}

/** A name's initials: "Sam Rivera" is "SR", "kai" is "K". */
export const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/**
 * The "Who's watching?" screen: a centered heading over a row of round avatars with names, and an
 * optional Add tile. Left and Right move between profiles; Enter picks one.
 */
export function ProfilePicker(props: ProfilePickerProps) {
  const theme = useTheme();
  const viewport = useViewport();
  const count = () => props.profiles.length + (props.onAdd ? 1 : 0);
  const room = () => (props.width ?? viewport().width) - 2 * sideInset(theme, viewport().width);
  // The row at the wanted size and gap; on a narrow stage, the small gap and the avatar that fits.
  const wide = () => count() * ((props.avatarSize ?? 200) + 2 * theme.spacing.md) + (count() - 1) * theme.spacing.lg <= room();
  const gap = () => (wide() ? theme.spacing.lg : theme.spacing.sm);
  const size = () => (wide() ? (props.avatarSize ?? 200) : Math.max(48, Math.floor((room() - (count() - 1) * gap()) / count() - 2 * theme.spacing.md)));
  const selected = () => Math.max(0, props.profiles.findIndex((p) => p.id === props.selected));
  const tile = (name: string, onPress: () => void, avatar: () => { color: Color; text: string; image?: string }, note?: string) => (
    <Box direction="column" align="center" gap={theme.spacing.sm} width={size() + 2 * theme.spacing.md}>
      <Focusable
        style={tileStyle(theme, { radius: theme.radius.full })}
        transition={{ scale: motionOf(theme) }}
        width={size()}
        height={size()}
        label={note ? `${name}, ${note}` : name}
        onPress={onPress}
      >
        <Box width={size()} height={size()} radius={theme.radius.full} color={avatar().color} direction="row" justify="center" align="center">
          <Text {...textOf(theme, "display")}>{avatar().text}</Text>
        </Box>
        <Show when={avatar().image}>
          <Box width={size()} height={size()} radius={theme.radius.full} color="#ffffffff" {...imageProps(() => avatar().image)} />
        </Show>
      </Focusable>
      <Text {...textOf(theme, "md")}>{name}</Text>
      <Show when={note}>
        <Text {...textOf(theme, "sm", theme.colors.mutedForeground)}>{note}</Text>
      </Show>
    </Box>
  );
  return (
    <Box width={props.width ?? viewport().width} height={props.height ?? viewport().height} direction="column" justify="center" align="center" gap={theme.spacing.xl}>
      <Text {...textOf(theme, "display")}>{props.title ?? "Who's watching?"}</Text>
      <List orientation="horizontal" gap={gap()} selected={selected()} autofocus>
        <For each={props.profiles}>
          {(profile) =>
            tile(
              profile.name,
              () => props.onSelect(profile),
              () => ({ color: profile.color ?? theme.colors.secondary, text: initials(profile.name), image: profile.image }),
              profile.note,
            )
          }
        </For>
        <Show when={props.onAdd}>{tile(props.addLabel ?? "Add profile", () => props.onAdd?.(), () => ({ color: theme.colors.muted, text: "+" }))}</Show>
      </List>
    </Box>
  );
}

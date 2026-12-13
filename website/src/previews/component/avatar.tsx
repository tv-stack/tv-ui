// Live versions of the examples on docs/component/avatar.
import { For, createSignal } from "solid-js";
import { Avatar, AvatarGroup, Box, Focusable, Icon, List, Text, useTheme, focusRing, noRing } from "@tv-ui/component";
import { avatarGroupLabel } from "@tv-ui/core";
import { plus, tv } from "@tv-ui/component/icons";
import { people } from "../assets";

export const usage = () => (
  <Box direction="row" gap={40}>
    <Avatar name="Ada Lovelace" src={people[0]!.src} />
    <Avatar name="Grace Hopper" src={people[1]!.src} />
  </Box>
);

export const initials = () => (
  <Box direction="row" gap={40}>
    <For each={["Ada Lovelace", "Grace Hopper", "Alan Turing", "Nguyễn Văn An", "Linus", "Katherine Johnson"]}>{(name) => <Avatar name={name} />}</For>
  </Box>
);

export const placeholder = () => (
  <Box direction="row" gap={40}>
    <Avatar />
    <Avatar placeholder={<Icon icon={tv} size={48} tone="muted" />} />
    <Avatar name="Grace Hopper" src="/images/missing.jpg" />
  </Box>
);

export const sizes = () => (
  <Box direction="row" gap={40} align="center">
    <Avatar name="Ada Lovelace" src={people[0]!.src} size="sm" />
    <Avatar name="Ada Lovelace" src={people[0]!.src} size="md" />
    <Avatar name="Ada Lovelace" src={people[0]!.src} size="lg" />
    <Avatar name="Ada Lovelace" src={people[0]!.src} size="xl" />
    <Avatar name="Ada Lovelace" size={240} />
  </Box>
);

export const shape = () => {
  const theme = useTheme();
  return (
    <Box direction="row" gap={40} align="center">
      <Avatar name="Alan Turing" src={people[2]!.src} size="lg" radius={theme.radius.lg} />
      <Avatar name="Alan Turing" size="lg" radius={theme.radius.lg} />
      <Avatar name="Alan Turing" src={people[2]!.src} size="lg" border={{ width: 4, color: theme.colors.ring }} />
    </Box>
  );
};

export const group = () => (
  <Box direction="column" gap={48}>
    <AvatarGroup items={people} />
    <AvatarGroup items={people} limit={3} size="sm" />
    <AvatarGroup items={[{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }]} size="lg" overlap={48} />
  </Box>
);

/** One profile of the picker: the avatar rings on focus, its name below. */
function Profile(props: { name: string; src?: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Box direction="column" gap={24} align="center" width={192}>
      <Focusable
        label={props.name}
        onPress={props.onPress}
        width={192}
        height={192}
        style={{
          radius: 96,
          border: noRing(theme),
          $focus: { border: focusRing(theme) },
        }}
      >
        <Avatar name={props.name} src={props.src} size="xl" border={{ width: 0, color: theme.colors.border }} />
      </Focusable>
      <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
        {props.name.split(" ")[0]!}
      </Text>
    </Box>
  );
}

export const profiles = () => {
  const theme = useTheme();
  const [who, setWho] = createSignal("Who's watching?");
  return (
    <Box direction="column" gap={56}>
      <Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>
        {who()}
      </Text>
      <List autofocus gap={56}>
        <For each={people.slice(0, 3)}>{(p) => <Profile name={p.name} src={p.src} onPress={() => setWho(`Welcome back, ${p.name}`)} />}</For>
        <Profile name="Kids" onPress={() => setWho("Kids profile")} />
        <Box direction="column" gap={24} align="center" width={192}>
          <Focusable
            label="Add profile"
            width={192}
            height={192}
            style={{
              radius: 96,
              color: theme.colors.muted,
              direction: "row",
              justify: "center",
              align: "center",
              border: noRing(theme),
              $focus: { border: focusRing(theme) },
            }}
          >
            <Icon icon={plus} size={64} tone="muted" />
          </Focusable>
          <Text fontSize={theme.typography.md.fontSize} color={theme.colors.mutedForeground}>
            Add
          </Text>
        </Box>
      </List>
    </Box>
  );
};

export const groupLabel = () => {
  const theme = useTheme();
  const watching = people.slice(0, 5);
  return (
    <Box direction="column" gap={32}>
      <Focusable
        autofocus
        label={`Watch party: ${avatarGroupLabel(watching.map((p) => p.name), 3)}`}
        style={{
          direction: "row",
          align: "center",
          gap: 24,
          padding: [16, 24],
          radius: theme.radius.md,
          color: theme.colors.surface,
          border: noRing(theme),
          $focus: { border: focusRing(theme) },
        }}
      >
        <AvatarGroup items={watching} limit={3} size="sm" ring={{ width: 4, color: theme.colors.surface }} />
        <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
          Watch party
        </Text>
      </Focusable>
      <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
        {`Announced: "Watch party: ${avatarGroupLabel(watching.map((p) => p.name), 3)}"`}
      </Text>
    </Box>
  );
};

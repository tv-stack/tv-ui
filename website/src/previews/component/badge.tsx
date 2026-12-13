// Live versions of the examples on docs/component/badge.
import { For, createSignal } from "solid-js";
import { badgeLabel } from "@tv-ui/core";
import { Avatar, Badge, Box, Focusable, Icon, Image, List, Text, useTheme, focusRing, noRing } from "@tv-ui/component";
import { badgeCheck, bell, download, mail } from "@tv-ui/component/icons";
import { img, people } from "../assets";

export const usage = () => (
  <Box direction="row" gap={64}>
    <Badge count={3}>
      <Icon icon={bell} size="lg" />
    </Badge>
    <Badge count={42}>
      <Icon icon={mail} size="lg" />
    </Badge>
    <Badge count={120}>
      <Icon icon={download} size="lg" />
    </Badge>
    <Badge count={0}>
      <Icon icon={bell} size="lg" />
    </Badge>
  </Box>
);

export const kinds = () => (
  <Box direction="row" gap={64} align="center">
    <Badge count={7}>
      <Icon icon={bell} size="lg" />
    </Badge>
    <Badge dot>
      <Icon icon={bell} size="lg" />
    </Badge>
    <Badge icon={<Icon icon={badgeCheck} size={20} color="#fafafaff" strokeWidth={2.5} />} tone="info">
      <Icon icon={mail} size="lg" />
    </Badge>
    <Badge content="NEW" tone="primary">
      <Icon icon={download} size="lg" />
    </Badge>
  </Box>
);

export const max = () => (
  <Box direction="row" gap={64}>
    <Badge count={99}>
      <Icon icon={mail} size="lg" />
    </Badge>
    <Badge count={100}>
      <Icon icon={mail} size="lg" />
    </Badge>
    <Badge count={1500} max={999}>
      <Icon icon={mail} size="lg" />
    </Badge>
  </Box>
);

export const tones = () => (
  <Box direction="row" gap={32} align="center">
    <For each={["danger", "primary", "secondary", "success", "warning", "info"] as const}>{(tone) => <Badge content={tone} tone={tone} />}</For>
  </Box>
);

export const sizes = () => (
  <Box direction="row" gap={64} align="center">
    <Badge count={5} size="sm">
      <Icon icon={bell} size="md" />
    </Badge>
    <Badge count={5}>
      <Icon icon={bell} size="lg" />
    </Badge>
    <Badge count={5} size="lg">
      <Icon icon={bell} size={64} />
    </Badge>
  </Box>
);

export const onAvatar = () => (
  <Box direction="row" gap={64}>
    <Badge dot tone="success" placement="bottom-end" offset={[-14, -14]} size="lg">
      <Avatar name="Ada Lovelace" src={people[0]!.src} size="lg" />
    </Badge>
    <Badge count={4} offset={[-20, 20]}>
      <Avatar name="Grace Hopper" src={people[1]!.src} size="lg" />
    </Badge>
    <Badge icon={<Icon icon={badgeCheck} size={24} color="#fafafaff" strokeWidth={2.5} />} tone="info" placement="bottom-end" offset={[-20, -20]} size="lg">
      <Avatar name="Alan Turing" size="lg" />
    </Badge>
  </Box>
);

export const onPoster = () => {
  const theme = useTheme();
  return (
    <Badge content="NEW" tone="danger" size="lg" placement="top-start" offset={[48, 36]}>
      <Image src={img("city-tall.jpg")} alt="Night City" width={240} height={360} radius={theme.radius.md} />
    </Badge>
  );
};

export const inline = () => {
  const theme = useTheme();
  const row = (label: string, count: number) => (
    <Focusable
      label={count ? `${label}, ${badgeLabel(count)}` : label}
      width={480}
      style={{
        direction: "row",
        justify: "space-between",
        align: "center",
        padding: [12, 24],
        radius: theme.radius.md,
        color: "#00000000",
        border: noRing(theme),
        $focus: { color: theme.colors.surface, border: focusRing(theme) },
      }}
    >
      <Text fontSize={theme.typography.md.fontSize} color={theme.colors.foreground}>
        {label}
      </Text>
      <Badge count={count} tone="secondary" />
    </Focusable>
  );
  return (
    <List orientation="vertical" autofocus gap={8}>
      {row("Downloads", 3)}
      {row("Watchlist", 12)}
      {row("Messages", 0)}
    </List>
  );
};

export const live = () => {
  const theme = useTheme();
  const [count, setCount] = createSignal(1);
  const label = () => (count() ? `Notifications, ${badgeLabel(count(), 99, "unread")}` : "Notifications");
  const look = {
    height: 64,
    padding: [0, 24],
    radius: theme.radius.md,
    color: theme.colors.secondary,
    direction: "row",
    align: "center",
    border: noRing(theme),
    $focus: { border: focusRing(theme) },
  } as const;
  return (
    <Box direction="column" gap={40}>
      <Box direction="row" gap={48} align="center">
        <Badge count={count()}>
          <Icon icon={bell} size="lg" />
        </Badge>
        <Text fontSize={theme.typography.sm.fontSize} color={theme.colors.mutedForeground}>
          {`Announced: "${label()}"`}
        </Text>
      </Box>
      <List autofocus>
        <Focusable label="Add one" style={look} onPress={() => setCount(count() + 1)}>
          <Text fontSize={30} color={theme.colors.foreground}>
            Add one
          </Text>
        </Focusable>
        <Focusable label="Read all" style={look} onPress={() => setCount(0)}>
          <Text fontSize={30} color={theme.colors.foreground}>
            Read all
          </Text>
        </Focusable>
      </List>
    </Box>
  );
};

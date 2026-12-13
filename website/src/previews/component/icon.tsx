// Live versions of the examples on docs/component/icon.
import { For, createSignal } from "solid-js";
import { Box, Focusable, Icon, List, Text, type IconData, useTheme, focusRing, noRing } from "@tv-ui/component";
import * as icons from "@tv-ui/component/icons";
import { bell, chevronRight, heart, loaderCircle, play, search, settings, star, starHalf, user } from "@tv-ui/component/icons";
import { img } from "../assets";

export const usage = () => (
  <Box direction="row" gap={40}>
    <Icon icon={play} />
    <Icon icon={search} />
    <Icon icon={settings} />
    <Icon icon={user} />
    <Icon icon={bell} />
  </Box>
);

export const sizes = () => (
  <Box direction="row" gap={40} align="center">
    <Icon icon={heart} size="sm" />
    <Icon icon={heart} size="md" />
    <Icon icon={heart} size="lg" />
    <Icon icon={heart} size={96} />
  </Box>
);

export const colors = () => (
  <Box direction="row" gap={40} align="center">
    <Icon icon={heart} size="lg" />
    <Icon icon={heart} size="lg" tone="muted" />
    <Icon icon={heart} size="lg" tone="danger" fill />
    <Icon icon={heart} size="lg" tone="success" />
    <Icon icon={heart} size="lg" tone="warning" />
    <Icon icon={heart} size="lg" tone="info" />
    <Icon icon={heart} size="lg" color="#ec4899ff" strokeWidth={3} />
  </Box>
);

export const rating = () => (
  <Box direction="row" gap={8}>
    <Icon icon={star} size="lg" tone="warning" fill />
    <Icon icon={star} size="lg" tone="warning" fill />
    <Icon icon={star} size="lg" tone="warning" fill />
    <Icon icon={starHalf} size="lg" tone="warning" fill />
    <Icon icon={star} size="lg" tone="muted" />
  </Box>
);

export const rotation = () => (
  <Box direction="row" gap={40} align="center">
    <Icon icon={chevronRight} size="lg" />
    <Icon icon={chevronRight} size="lg" rotation={Math.PI / 2} />
    <Icon icon={chevronRight} size="lg" rotation={Math.PI} />
    <Icon icon={loaderCircle} size="lg" tone="muted" spin />
  </Box>
);

export const custom = () => (
  <Box direction="row" gap={40} align="center">
    <Icon svg={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#22c55e"/><path d="M7 12l3 3 7-7" stroke="#fff" stroke-width="2.5" fill="none"/></svg>'} size="lg" />
    <Icon icon={{ body: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M8 18v2M16 18v2"/>' }} size="lg" />
    <Icon src={img("logo.png")} size={96} />
  </Box>
);

export const inButtons = () => {
  const theme = useTheme();
  const [liked, setLiked] = createSignal(false);
  const look = {
    direction: "row",
    align: "center",
    gap: theme.spacing.sm,
    height: 64,
    padding: [0, theme.spacing.md],
    radius: theme.radius.md,
    color: theme.colors.secondary,
    border: noRing(theme),
    $focus: { border: focusRing(theme) },
  } as const;
  return (
    <List autofocus>
      <Focusable label="Play" style={look}>
        <Icon icon={play} fill />
        <Text fontSize={30} color={theme.colors.foreground}>
          Play
        </Text>
      </Focusable>
      <Focusable label={liked() ? "Unlike" : "Like"} onPress={() => setLiked(!liked())} style={{ ...look, padding: 0, width: 64, justify: "center" }}>
        <Icon icon={heart} fill={liked()} tone={liked() ? "danger" : undefined} />
      </Focusable>
      <Focusable label="Search" style={{ ...look, padding: 0, width: 64, justify: "center" }}>
        <Icon icon={search} />
      </Focusable>
    </List>
  );
};

const names = Object.keys(icons) as (keyof typeof icons)[];

export const set = () => {
  const theme = useTheme();
  const columns = 17;
  const rows = Array.from({ length: Math.ceil(names.length / columns) }, (_, r) => names.slice(r * columns, (r + 1) * columns));
  return (
    <Box direction="column" gap={28}>
      <For each={rows}>
        {(row) => (
          <Box direction="row" gap={56}>
            <For each={row}>{(name) => <Icon icon={icons[name] as IconData} size="md" color={theme.colors.foreground} label={name} />}</For>
          </Box>
        )}
      </For>
    </Box>
  );
};

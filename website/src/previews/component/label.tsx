// Live versions of the examples on docs/component/label.
import { For, createSignal } from "solid-js";
import { Box, Focusable, Icon, Input, Label, List, useTheme, focusRing, noRing } from "@tv-ui/component";
import { eye, eyeOff } from "@tv-ui/component/icons";

export const usage = () => <Label>This is a label</Label>;

export const secondary = () => (
  <Box direction="column" gap={24}>
    <Label secondary="(optional)">Company address</Label>
    <Label required>Email address</Label>
    <Label required secondary="(minimum 8 characters)">
      Password
    </Label>
  </Box>
);

export const sizes = () => (
  <Box direction="column" gap={16}>
    <Label size="lg">Large: a screen title</Label>
    <Label>Medium: the default</Label>
    <Label size="sm">Small: a caption</Label>
    <Label size="sm" muted>
      Small and muted: a hint
    </Label>
  </Box>
);

export const align = () => {
  const theme = useTheme();
  return (
    <Box direction="column" gap={8} width={752} color={theme.colors.surface} padding={16} radius={theme.radius.md}>
      <Label width={720}>Aligned to the start</Label>
      <Label width={720} align="center">
        Centered
      </Label>
      <Label width={720} align="end">
        Aligned to the end
      </Label>
    </Box>
  );
};

const synopsis =
  "A marine biologist and her daughter follow a pod of humpback whales across the Pacific, from the reefs of Hawaii to the cold feeding grounds of Alaska, over one long year at sea.";

export const wrap = () => (
  <Box direction="row" gap={64}>
    <Label width={560}>{synopsis}</Label>
    <Label width={560} maxLines={2} muted>
      {synopsis}
    </Label>
  </Box>
);

const results = ["The Expanse", "Expedition Unknown", "Planet Earth: Expanded", "Lost in Space", "Space Explorers"];

export const highlight = () => {
  const [query, setQuery] = createSignal("exp");
  return (
    <Box direction="column" gap={32}>
      <Input autofocus label="Search" value={query()} onValueChange={setQuery} width={560} />
      <Box direction="column" gap={12}>
        <For each={results}>{(r) => <Label highlight={query()}>{r}</Label>}</For>
      </Box>
    </Box>
  );
};

export const prefix = () => (
  <Box direction="column" gap={12}>
    <Label highlight="Space" highlightPrefix>
      Space Explorers
    </Label>
    <Label highlight="Space" highlightPrefix>
      Lost in Space
    </Label>
  </Box>
);

export const masked = () => {
  const theme = useTheme();
  const [hidden, setHidden] = createSignal(true);
  return (
    <Box direction="row" gap={32} align="center">
      <Box direction="column" gap={8} width={360}>
        <Label size="sm" muted>
          Gift card balance
        </Label>
        <Label size="lg" masked={hidden()} secondary="USD">
          9,182.50
        </Label>
      </Box>
      <Focusable
        autofocus
        label={hidden() ? "Show balance" : "Hide balance"}
        onPress={() => setHidden(!hidden())}
        width={64}
        height={64}
        style={{
          radius: theme.radius.md,
          color: theme.colors.secondary,
          direction: "row",
          justify: "center",
          align: "center",
          border: noRing(theme),
          $focus: { border: focusRing(theme) },
        }}
      >
        <Icon icon={hidden() ? eye : eyeOff} />
      </Focusable>
    </Box>
  );
};

export const status = () => {
  const theme = useTheme();
  return (
    <List orientation="vertical" gap={12}>
      <Label textColor={"#16a34aff"}>Connected to Wi-Fi</Label>
      <Label textColor="#f59e0bff">Update available</Label>
      <Label textColor={theme.colors.destructive}>Sign-in failed</Label>
    </List>
  );
};


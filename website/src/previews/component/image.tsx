// Live versions of the examples on docs/component/image.
import { For, createSignal } from "solid-js";
import { Box, Focusable, Image, List, Text, useTheme, focusRing, noRing } from "@tv-ui/component";
import { img, titles } from "../assets";

function Caption(props: { children: string }) {
  const theme = useTheme();
  return (
    <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground}>
      {props.children}
    </Text>
  );
}

export const usage = () => <Image src={img("aurora-wide.jpg")} alt="Aurora: green lights over a mountain range" width={640} height={360} />;

export const fit = () => (
  <Box direction="row" gap={40}>
    <For each={["cover", "contain", "fill"] as const}>
      {(mode) => (
        <Box direction="column" gap={16} width={360}>
          <Image src={img("panorama.jpg")} fit={mode} width={360} height={360} />
          <Caption>{`fit="${mode}"`}</Caption>
        </Box>
      )}
    </For>
  </Box>
);

export const aspectRatio = () => (
  <Box direction="row" gap={40} align="start">
    <Image src={img("ocean-wide.jpg")} width={640} aspectRatio={16 / 9} />
    <Image src={img("ocean-tall.jpg")} width={240} aspectRatio={2 / 3} />
  </Box>
);

export const fallback = () => {
  const theme = useTheme();
  return (
    <Box direction="row" gap={40}>
      <Image src="/images/does-not-exist.jpg" alt="The poster could not load" width={480} height={270} />
      <Image
        src="/images/does-not-exist.jpg"
        width={480}
        height={270}
        fallback={
          <Box width={480} height={270} direction="row" justify="center" align="center">
            <Text fontSize={theme.typography.lg.fontSize} color={theme.colors.mutedForeground}>
              Night City
            </Text>
          </Box>
        }
      />
    </Box>
  );
};

export const look = () => {
  const theme = useTheme();
  return (
    <Box direction="row" gap={40} align="center">
      <Image src={img("forest-tall.jpg")} width={240} height={360} radius={theme.radius.lg} />
      <Image src={img("forest-tall.jpg")} width={240} height={360} radius={0} />
      <Image src={img("logo.png")} fit="contain" width={240} height={120} color="#00000000" />
      <Image src={img("logo.png")} fit="contain" width={240} height={120} color="#00000000" tint="#737373ff" />
    </Box>
  );
};

/** A focusable poster: the Button rings, the image fills it. */
function Poster(props: { id: string; title: string; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Focusable
      label={props.title}
      onPress={props.onPress}
      width={240}
      height={360}
      style={{
        radius: theme.radius.md,
        border: noRing(theme),
        $focus: { border: focusRing(theme) },
      }}
    >
      <Image src={img(`${props.id}-tall.jpg`)} alt={props.title} width={240} height={360} />
    </Focusable>
  );
}

export const posters = () => {
  const [picked, setPicked] = createSignal("Press OK on a poster");
  return (
    <Box direction="column" gap={40}>
      <List autofocus gap={32}>
        <For each={titles}>{(t) => <Poster id={t.id} title={t.title} onPress={() => setPicked(`Playing ${t.title}`)} />}</For>
      </List>
      <Caption>{picked()}</Caption>
    </Box>
  );
};

export const gallery = () => {
  const theme = useTheme();
  const [selected, setSelected] = createSignal(0);
  return (
    <Box direction="column" gap={32}>
      <Image src={img(`${titles[selected()].id}-wide.jpg`)} alt={titles[selected()].title} width={800} height={450} />
      <List autofocus gap={24} selected={selected()}>
        <For each={titles}>
          {(t, i) => (
            <Focusable
              label={`Show ${t.title}${i() === selected() ? ", selected" : ""}`}
              onPress={() => setSelected(i())}
              width={144}
              height={81}
              style={{
                radius: theme.radius.sm,
                border: { width: i() === selected() ? 3 : 0, color: theme.colors.primary },
                $focus: { border: focusRing(theme) },
              }}
            >
              <Image src={img(`${t.id}-wide.jpg`)} width={144} height={81} radius={theme.radius.sm} />
            </Focusable>
          )}
        </For>
      </List>
    </Box>
  );
};

export const status = () => {
  const [size, setSize] = createSignal("Loading…");
  return (
    <Box direction="row" gap={40} align="center">
      <Image src={img("city-wide.jpg")} width={480} onLoad={(s) => setSize(`Loaded: ${s.width} × ${s.height} px, shown 480 wide`)} />
      <Caption>{size()}</Caption>
    </Box>
  );
};

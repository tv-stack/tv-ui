// Live versions of the examples on docs/component/list.
import { createSignal, type Element } from "solid-js";
import { Box, Button, Focusable, List, Switch, Text, focusRing, noRing, useTheme, type FocusPlace } from "@tv-ui/component";
import { FocusMask } from "@tv-ui/component/list/focus-mask";

export const usage = () => (
  <List autofocus>
    <Button>Play</Button>
    <Button variant="secondary">Add to list</Button>
    <Button variant="ghost">Trailer</Button>
  </List>
);

export const settings = () => (
  <List orientation="vertical" gap={8} wrap autofocus>
    <Switch label="Autoplay" />
    <Switch label="Subtitles" />
  </List>
);

/** A 16:9 tile: a muted fill with its number. `ring` draws its own outer focus ring (off under a focus mask). */
function Tile(props: { index: number; ring: boolean }) {
  const theme = useTheme();
  const look = { color: theme.colors.muted, border: noRing(theme), $focus: props.ring ? { border: focusRing(theme) } : {} };
  return (
    <Focusable label={`Tile ${props.index + 1}`} width={288} height={162} radius={theme.radius.md} style={look}>
      <Text x={20} y={16} fontSize={32} color={theme.colors.foreground}>
        {String(props.index + 1)}
      </Text>
    </Focusable>
  );
}

const tiles = Array.from({ length: 12 }, (_, i) => i);

/** A row under its caption: the caption on top, the row 56 below it. */
function Captioned(props: { caption: string; children: Element }) {
  const theme = useTheme();
  return (
    <Box width={1792} height={218}>
      <Text fontSize={32} color={theme.colors.mutedForeground}>
        {props.caption}
      </Text>
      <Box y={56} height={162}>
        {props.children}
      </Box>
    </Box>
  );
}

export const fixedFocus = () => {
  const [place, setPlace] = createSignal<FocusPlace | null>(null);
  return (
    <List orientation="vertical" x={64} y={64} gap={64} scroll="none" autofocus>
      <Captioned caption="Default: the ring moves with the tiles">
        <List>
          {tiles.map((i) => (
            <Tile index={i} ring />
          ))}
        </List>
      </Captioned>
      <Captioned caption="fixedFocus={1} with a FocusMask: the ring holds still, the row moves">
        <List fixedFocus={1} onFocusPlace={setPlace}>
          {tiles.map((i) => (
            <Tile index={i} ring={false} />
          ))}
        </List>
        <FocusMask place={place()} />
      </Captioned>
    </List>
  );
};

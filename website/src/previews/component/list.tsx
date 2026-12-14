// Live versions of the examples on docs/component/list.
import { createSignal, type Element } from "solid-js";
import { Box, Button, Focusable, List, Switch, Text, focusRing, noRing, useTheme, type FocusPlace } from "@tv-ui/component";
import { FocusMask, focusMask } from "@tv-ui/component/list/focus-mask";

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

/** A row of a vertical list: a thumbnail that takes the focus, with its title and a line beside it. */
function ThumbRow(props: { index: number }) {
  const theme = useTheme();
  return (
    <Box direction="row" gap={32} align="center" width={1200} height={162}>
      <Tile index={props.index} ring={false} />
      <Box direction="column" gap={8} width={860}>
        <Text fontSize={36} color={theme.colors.foreground}>{`Title ${props.index + 1}`}</Text>
        <Text fontSize={28} color={theme.colors.mutedForeground}>
          Only the thumbnail takes the ring; the text stays out of it.
        </Text>
      </Box>
    </Box>
  );
}

export const fixedFocusVertical = () => {
  const theme = useTheme();
  // Three rows show, in a frame that clips them; the list sits 8 in from its edges and has no height:
  // it scrolls against the clip box, its parent. The mask is drawn above the clip, so the ring of the
  // last row, at the clip's edge, shows whole.
  return focusMask({ radius: theme.radius.md })({
    list: (fixed) => (
      <List orientation="vertical" x={8} y={8} gap={24} {...fixed} autofocus>
        {tiles.map((i) => (
          <ThumbRow index={i} />
        ))}
      </List>
    ),
    x: 8,
    y: 8,
    frame: { x: 64, y: 64, width: 1216, height: 3 * 162 + 2 * 24 + 16, clip: true },
  });
};

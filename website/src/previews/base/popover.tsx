// Live versions of the examples on docs/base/popover.
import { createSignal } from "solid-js";
import { Box, Button, Focusable, List, Popover, Text, useOverlay } from "@tv-ui/base";
import { useLook, usePalette, type Palette } from "./look";
import { useOverlayKit } from "./overlay-kit";

const card = (p: Palette) =>
  ({
    color: p.panel,
    radius: 16,
    padding: 24,
    direction: "column",
    gap: 12,
  }) as const;

function Item(props: { children: string; onPick: (v: string) => void }) {
  const popover = useOverlay();
  const p = usePalette();
  const look = useLook(p);
  const { label } = useOverlayKit(p);
  return (
    <Button label={props.children} onPress={() => (props.onPick(props.children), popover.close())} width={312} height={56} style={look}>
      <Text {...label}>{props.children}</Text>
    </Button>
  );
}

export const usage = () => {
  const p = usePalette();
  const look = useLook(p);
  const { body, label } = useOverlayKit(p);
  const [quality, setQuality] = createSignal("Auto");
  return (
    <Box direction="column" gap={24}>
      <Popover
        width={360}
        {...card(p)}
        trigger={(popover) => (
          <Button autofocus label="Quality" onPress={popover.toggle} width={240} height={64} style={look}>
            <Text {...label}>Quality</Text>
          </Button>
        )}
      >
        {["Auto", "1080p", "720p"].map((q) => (
          <Item onPick={setQuality}>{q}</Item>
        ))}
      </Popover>
      <Text {...body}>{`Quality: ${quality()}`}</Text>
    </Box>
  );
};

export const sides = () => {
  const p = usePalette();
  const look = useLook(p);
  const { body, label } = useOverlayKit(p);
  return (
    <List gap={24} autofocus>
      {(["top", "bottom", "left", "right"] as const).map((side) => (
        <Popover
          side={side}
          width={280}
          {...card(p)}
          trigger={(popover) => (
            <Button label={side} onPress={popover.toggle} width={200} height={64} style={look}>
              <Text {...label}>{side}</Text>
            </Button>
          )}
        >
          <Text {...body}>{`side="${side}"`}</Text>
        </Popover>
      ))}
    </List>
  );
};

export const atPoint = () => {
  const p = usePalette();
  const look = useLook(p);
  const { body, label } = useOverlayKit(p);
  const [picked, setPicked] = createSignal("Right-click the tile, or press OK");
  return (
    <Box direction="row" gap={48} align="center">
      <Popover
        width={360}
        {...card(p)}
        trigger={(popover) => (
          <Focusable
            autofocus
            label="Poster"
            width={240}
            height={320}
            onPress={() => popover.open()}
            onContextMenu={(e) => (popover.openAt(e.x, e.y), true)}
            style={look}
          >
            <Text {...label}>Poster</Text>
          </Focusable>
        )}
      >
        {["Play", "Add to my list"].map((a) => (
          <Item onPick={setPicked}>{a}</Item>
        ))}
      </Popover>
      <Text {...body}>{picked()}</Text>
    </Box>
  );
};

// Live versions of the examples on docs/component/popover.
import { createSignal } from "solid-js";
import { Box, Button, Focusable, List, Popover, Switch, Text, useOverlay, useTheme, focusRing, noRing } from "@tv-ui/component";
import { Caption } from "../shared/overlays";

function Choice(props: { children: string; onPick: (v: string) => void }) {
  const popover = useOverlay();
  return (
    <Button variant="ghost" width={392} onPress={() => (props.onPick(props.children), popover.close())}>
      {props.children}
    </Button>
  );
}

export const usage = () => {
  const [audio, setAudio] = createSignal("English");
  return (
    <Box direction="column" gap={24}>
      <Popover
        title="Audio"
        defaultOpen
        trigger={(p) => (
          <Button autofocus onPress={p.toggle}>
            Audio
          </Button>
        )}
      >
        <List orientation="vertical" gap={8}>
          {["English", "French", "Spanish", "Audio description"].map((a) => (
            <Choice onPick={setAudio}>{a}</Choice>
          ))}
        </List>
      </Popover>
      <Caption>{`Audio: ${audio()}`}</Caption>
    </Box>
  );
};

export const placement = () => (
  <List gap={24} autofocus>
    {(
      [
        ["bottom", "start"],
        ["bottom", "center"],
        ["top", "end"],
        ["right", "center"],
        ["left", "center"],
      ] as const
    ).map(([side, align]) => (
      <Popover side={side} align={align} width={360} trigger={(p) => <Button onPress={p.toggle}>{`${side} ${align}`}</Button>}>
        <Text fontSize={26} color="#a3a3a3ff" width={312}>
          {`side="${side}" align="${align}"`}
        </Text>
      </Popover>
    ))}
  </List>
);

export const quickSettings = () => (
  <Popover
    title="Picture"
    closeButton
    trigger={(p) => (
      <Button autofocus onPress={p.toggle}>
        Picture
      </Button>
    )}
  >
    <List orientation="vertical" gap={8}>
      <Switch label="HDR" defaultPressed />
      <Switch label="Motion smoothing" />
    </List>
  </Popover>
);

export const contextMenu = () => {
  const theme = useTheme();
  const [picked, setPicked] = createSignal("Right-click (or long-press the menu key) on the poster");
  return (
    <Box direction="row" gap={48} align="center">
      <Popover
        width={360}
        trigger={(p) => (
          <Focusable
            autofocus
            label="The Expanse poster"
            width={240}
            height={340}
            radius={theme.radius.md}
            color={theme.colors.secondary}
            style={{ border: noRing(theme), $focus: { border: focusRing(theme) } }}
            onPress={() => p.open()}
            onContextMenu={(e) => {
              p.openAt(e.x, e.y);
              return true;
            }}
          >
            <Text x={24} y={290} fontSize={26} color={theme.colors.foreground}>
              The Expanse
            </Text>
          </Focusable>
        )}
      >
        <List orientation="vertical" gap={8}>
          {["Play", "Add to my list", "Details"].map((a) => (
            <Choice onPick={setPicked}>{a}</Choice>
          ))}
        </List>
      </Popover>
      <Caption>{picked()}</Caption>
    </Box>
  );
};

export const info = () => {
  const theme = useTheme();
  return (
    <Popover
      title="About HDR"
      width={560}
      trigger={(p) => (
        <Button autofocus onPress={p.toggle}>
          What is HDR?
        </Button>
      )}
    >
      <Text fontSize={theme.typography.sm.fontSize} lineHeight={theme.typography.sm.lineHeight} color={theme.colors.mutedForeground} width={512}>
        High dynamic range shows brighter highlights and deeper shadows on TVs that support it. Back closes this.
      </Text>
    </Popover>
  );
};

export const controlled = () => {
  const [open, setOpen] = createSignal(false);
  return (
    <Box direction="column" gap={24}>
      <Popover
        open={open()}
        onOpenChange={setOpen}
        title="Controlled"
        trigger={(p) => (
          <Button autofocus onPress={p.toggle}>
            {open() ? "Close" : "Open"}
          </Button>
        )}
      >
        <Done />
      </Popover>
      <Caption>{`open: ${open()}`}</Caption>
    </Box>
  );
};

function Done() {
  const popover = useOverlay();
  return <Button onPress={() => popover.close()}>Done</Button>;
}

export const boundary = () => {
  const theme = useTheme();
  return (
    <Box direction="row" gap={0}>
      <Box width={600} height={700} color={theme.colors.surface} padding={40} direction="column" justify="end" align="start">
        <Popover
          boundary={{ x: 160, y: 120, width: 600, height: 840 }}
          margin={16}
          width={520}
          side="right"
          trigger={(p) => (
            <Button autofocus onPress={p.toggle}>
              Kept in the pane
            </Button>
          )}
        >
          <Text fontSize={26} color={theme.colors.mutedForeground} width={472}>
            Without room on the right, it stays inside the left pane.
          </Text>
        </Popover>
      </Box>
    </Box>
  );
};

export const styling = () => {
  const theme = useTheme();
  return (
    <Popover
      color={theme.colors.primary}
      border={{ width: 0, color: theme.colors.primary }}
      radius={theme.radius.sm}
      animated={false}
      trigger={(p) => (
        <Button autofocus onPress={p.toggle}>
          Styled
        </Button>
      )}
    >
      <Text fontSize={28} color={theme.colors.primaryForeground}>
        Primary fill, small corners, no fade.
      </Text>
    </Popover>
  );
};

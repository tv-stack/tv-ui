// Live versions of the examples on docs/base/dialog.
import { createSignal } from "solid-js";
import { Box, Button, Dialog, List, ScrollBody, Text, useOverlay } from "@tv-ui/base";
import { useLook, usePalette } from "./look";
import { useOverlayKit } from "./overlay-kit";

function Action(props: { children: string; onPress?: () => void; autofocus?: boolean }) {
  const p = usePalette();
  const look = useLook(p);
  const { label } = useOverlayKit(p);
  return (
    <Button autofocus={props.autofocus} label={props.children} onPress={props.onPress} width={240} height={64} style={look}>
      <Text {...label}>{props.children}</Text>
    </Button>
  );
}

function CloseAction(props: { children: string }) {
  const dialog = useOverlay();
  return <Action onPress={() => dialog.close()}>{props.children}</Action>;
}

export const usage = () => {
  const p = usePalette();
  const { body, heading, panel } = useOverlayKit(p);
  return (
    <Dialog
      title="Rename profile"
      width={720}
      {...panel}
      trigger={(dialog) => (
        <Action autofocus onPress={dialog.open}>
          Open
        </Action>
      )}
    >
      <Text {...heading}>Rename profile</Text>
      <Text {...body} width={640}>
        Focus moves in, the arrows stay in, Back closes it and focus returns to Open.
      </Text>
      <List gap={24}>
        <CloseAction>Cancel</CloseAction>
        <CloseAction>Save</CloseAction>
      </List>
    </Dialog>
  );
};

export const dismissal = () => {
  const p = usePalette();
  const { body, panel } = useOverlayKit(p);
  const [reason, setReason] = createSignal("not closed yet");
  return (
    <Box direction="column" gap={24}>
      <Dialog
        width={720}
        {...panel}
        closeOnPressOutside={false}
        onClose={(why) => setReason(why)}
        trigger={(dialog) => (
          <Action autofocus onPress={dialog.open}>
            Open
          </Action>
        )}
      >
        <Text {...body} width={640}>
          A press outside does nothing here; Back or the button closes it.
        </Text>
        <CloseAction>Close</CloseAction>
      </Dialog>
      <Text {...body}>{`Closed by: ${reason()}`}</Text>
    </Box>
  );
};

export const controlled = () => {
  const p = usePalette();
  const { body, panel } = useOverlayKit(p);
  const [open, setOpen] = createSignal(false);
  return (
    <Box direction="column" gap={24}>
      <Action autofocus onPress={() => setOpen(true)}>
        Open
      </Action>
      <Text {...body}>{`open: ${open()}`}</Text>
      <Dialog open={open()} onOpenChange={setOpen} width={720} {...panel}>
        <Text {...body}>The app owns the open state.</Text>
        <Action onPress={() => setOpen(false)}>Done</Action>
      </Dialog>
    </Box>
  );
};

export const scrolling = () => {
  const p = usePalette();
  const { body, heading, panel } = useOverlayKit(p);
  return (
    <Dialog
      width={800}
      {...panel}
      trigger={(dialog) => (
        <Action autofocus onPress={dialog.open}>
          Terms
        </Action>
      )}
    >
      <Text {...heading}>Terms of use</Text>
      <ScrollBody label="Terms of use" width={720} height={360} thumbColor={p.line} style={{ radius: 8, $focus: { color: p.fill } }}>
        <Text {...body} width={680}>
          {Array.from({ length: 12 }, (_, i) => `${i + 1}. Up and Down scroll this text while it has focus; a drag scrolls it with the pointer.`).join("\n\n")}
        </Text>
      </ScrollBody>
      <CloseAction>Accept</CloseAction>
    </Dialog>
  );
};

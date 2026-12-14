// vs: plain-button
// A row with `fixedFocus` and the styled focus mask over it, with the adapter's fixed focus: what the
// opt-in mask and the extension add to the plain Button app.
import { createSignal } from "solid-js";
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { Box, Button, List, type FocusPlace } from "@tv-ui/component";
import { FocusMask } from "@tv-ui/component/list/focus-mask";

createRendererWith([fixedFocus]).render(() => {
  const [place, setPlace] = createSignal<FocusPlace | null>(null);
  return (
    <Box>
      <List fixedFocus onFocusPlace={setPlace}>
        <Button>Play</Button>
      </List>
      <FocusMask place={place()} />
    </Box>
  );
});

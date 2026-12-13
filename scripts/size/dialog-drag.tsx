// The styled Dialog with drag to close: the opt-in pill module, against the plain Dialog's cost.
// vs: plain-button
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { focusScope } from "@tv-ui/adapter-solidtv/focus-scope";
import { Button, Dialog } from "@tv-ui/component";
import { dragToClose } from "@tv-ui/component/dialog/drag";

createRendererWith([overlay, focusScope]).render(() => (
  <Dialog title="Sign out?" drag={dragToClose()} footer={<Button>Sign out</Button>} trigger={(d) => <Button onPress={d.open}>Account</Button>} />
));

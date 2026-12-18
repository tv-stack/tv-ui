// The question an app asks before it exits on Back from its first screen: a styled Dialog with a
// title, a description and two buttons centered under them, Exit and Cancel, the focus on Cancel. Back
// again or Cancel closes it, and the focus goes back to where it was; Exit leaves the app. The frame of
// `createNavigation` shows it where the app can exit (./router); its texts come from the app (i18n).
import type { Element } from "solid-js";
import type { HostNode } from "@tv-ui/base";
import { Button, Dialog } from "@tv-ui/component";

/** The texts of the exit confirmation, each in the app's language. Any left out is the English default. */
export interface ExitConfirmText {
  /** The question. Default `"Exit the app?"`. */
  title?: string;
  /** Under it. Default `"You can open it again from the home screen."`. */
  description?: string;
  /** The button that leaves the app. Default `"Exit"`. */
  exit?: string;
  /** The button that closes the question; it has the focus when it opens. Default `"Cancel"`. */
  cancel?: string;
}

/** The English texts {@link ExitConfirm} shows for any {@link ExitConfirmText} left out. */
export const EXIT_CONFIRM_TEXT: Required<ExitConfirmText> = {
  title: "Exit the app?",
  description: "You can open it again from the home screen.",
  exit: "Exit",
  cancel: "Cancel",
};

export interface ExitConfirmProps {
  /** Shown while `true`. */
  open: boolean;
  /** Called with `false` when Back, Cancel or a press outside closes it. */
  onOpenChange: (open: boolean) => void;
  /** Called by Exit: leave the app. */
  onExit: () => void;
  /** Its texts. Default {@link EXIT_CONFIRM_TEXT}. */
  text?: ExitConfirmText;
}

/**
 * Asks before the app exits: a dialog with the title and the description centered, and Exit and Cancel
 * centered under them. Cancel has the focus when it opens (OK on it, or Back, keeps the app open, and
 * the focus goes back to what had it); Left goes to Exit. It needs the adapter's `overlay` extension,
 * which `startSolidTV` and `startTvStack` turn on.
 */
export function ExitConfirm(props: ExitConfirmProps): Element {
  let cancel: HostNode | undefined;
  const text = (key: keyof ExitConfirmText) => props.text?.[key] ?? EXIT_CONFIRM_TEXT[key];
  return (
    <Dialog
      open={props.open}
      onOpenChange={(open) => props.onOpenChange(open)}
      title={text("title")}
      description={text("description")}
      titleAlign="center"
      footerAlign="center"
      closeButton={false}
      size="sm"
      autofocus={() => cancel ?? null}
      footer={
        <>
          <Button variant="secondary" onPress={() => props.onExit()}>
            {text("exit")}
          </Button>
          <Button ref={(n: HostNode) => (cancel = n)} onPress={() => props.onOpenChange(false)}>
            {text("cancel")}
          </Button>
        </>
      }
    />
  );
}

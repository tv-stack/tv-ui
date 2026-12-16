import { createSignal, omit, untrack, type Accessor, type Element, type Setter } from "solid-js";
import { borderWidth } from "@tv-ui/core";
import { type OmitProps, useViewport, AlertDialog as BaseAlertDialog, useOverlay, type AlertDialogProps as BaseAlertDialogProps, type CloseReason, type HostNode, type Padding } from "@tv-ui/base";
import { useTheme } from "../theme";
import { Button } from "../button";
import { Panel, scrimColor } from "../overlay";

export interface AlertDialogProps extends OmitProps<BaseAlertDialogProps, "children" | "scrim" | "title"> {
  title: string;
  description?: string;
  /** Where the header's title and description sit. Default `"start"`. */
  titleAlign?: "start" | "center";
  /** Before the title: an icon, a status mark. */
  icon?: Element;
  /** More content under the description. */
  children?: Element;
  /** The main action's text. Default `"OK"`. */
  confirmLabel?: string;
  /** The cancel button's text; `false` for none (a notice with one button). Default `"Cancel"`. */
  cancelLabel?: string | false;
  /** `"danger"` paints the main action in the destructive color (delete, sign out everywhere). */
  variant?: "default" | "danger";
  /**
   * The main action. It closes the dialog unless it returns `false`; a promise keeps the dialog open,
   * its buttons disabled, until it settles, then closes unless it resolved `false`.
   */
  onConfirm?: () => boolean | void | Promise<boolean | void>;
  /** Cancel, Back, Escape, the × button or a press outside. */
  onCancel?: () => void;
  /** The main action takes the focus in place of Cancel. Default `false`: Cancel does, the safe choice. */
  focusConfirm?: boolean;
  /** Default 720. */
  width?: number;
  /** A × button in the header. Default `false`. */
  closeButton?: boolean;
  /** Its enter and exit: `false` for none. Default: the theme's motion. */
  animated?: boolean;
}

function Actions(props: {
  confirmLabel: string;
  cancelLabel: string | false;
  variant: "default" | "danger";
  focusConfirm: boolean;
  onConfirm?: AlertDialogProps["onConfirm"];
  onCancel?: () => void;
  busy: Accessor<boolean>;
  setBusy: Setter<boolean>;
}) {
  const overlay = useOverlay();
  const { busy, setBusy } = props;
  const confirm = () => {
    const result = props.onConfirm?.();
    if (result instanceof Promise) {
      setBusy(true);
      result.then(
        (r) => {
          setBusy(false);
          if (r !== false) overlay.close();
        },
        () => setBusy(false),
      );
      return;
    }
    if (result !== false) overlay.close();
  };
  const cancel = (
    <Button variant="secondary" disabled={busy()} onPress={() => (props.onCancel?.(), overlay.close())}>
      {props.cancelLabel || ""}
    </Button>
  );
  const ok = (
    <Button variant={props.variant === "danger" ? "danger" : "primary"} disabled={busy()} autofocus={props.focusConfirm} onPress={confirm}>
      {busy() ? `${props.confirmLabel}…` : props.confirmLabel}
    </Button>
  );
  return (
    <>
      {props.cancelLabel !== false && cancel}
      {ok}
    </>
  );
}

/**
 * A styled alert dialog: a question that needs an answer before anything else, with Cancel and a
 * main action centered below. Cancel has the focus (the safe choice); a press outside does nothing;
 * Back cancels. The title and description are spoken at once. With `variant="danger"` the action is
 * red. An async `onConfirm` keeps it open, its buttons disabled, until the work is done.
 */
export function AlertDialog(props: AlertDialogProps) {
  const theme = useTheme();
  // The panel's first focus: its body, else its footer, else its header.
  let first: (() => HostNode | null) | undefined;
  const rest = omit(
    props,
    "title",
    "description",
    "titleAlign",
    "icon",
    "children",
    "confirmLabel",
    "cancelLabel",
    "variant",
    "onConfirm",
    "onCancel",
    "focusConfirm",
    "width",
    "closeButton",
    "animated",
    "padding",
  );
  // With drag to close: docked at the bottom on a touch screen; the pill strip occupies the top
  // padding band so top-edge-to-header matches the bottom padding.
  const docked = untrack(() => !!props.drag?.touch);
  const handle = untrack(() => docked || !!props.drag?.pointer);
  const viewport = useViewport();
  // Docked, it spans the stage like a phone's bottom sheet.
  const width = () => (docked ? viewport().width : (props.width ?? 720));
  const pad = () => (typeof props.padding === "number" ? props.padding : theme.spacing.lg);
  const padding = (): Padding =>
    props.padding !== undefined && typeof props.padding !== "number" ? props.padding : handle ? [0, pad(), pad(), pad()] : pad();
  // Busy while an async onConfirm runs: Back, the × and a press outside wait for it.
  const [busy, setBusy] = createSignal(false);
  const onBeforeClose = (reason: CloseReason) => (busy() && reason !== "close" ? false : props.onBeforeClose?.(reason));
  const onClose = (reason: CloseReason) => {
    if (reason === "back" || reason === "outside" || reason === "dismiss") props.onCancel?.();
    props.onClose?.(reason);
  };
  return (
    <BaseAlertDialog
      motion={props.animated === false ? undefined : { duration: theme.motion.duration, easing: theme.motion.easing }}
      entrance="scale"
      color={theme.colors.surface}
      radius={theme.radius.lg}
      border={{ width: borderWidth(theme), color: theme.colors.border }}
      padding={padding()}
      autofocus={() => first?.() ?? null}
      {...rest}
      onBeforeClose={onBeforeClose}
      onClose={onClose}
      width={width()}
      title={props.title}
      description={props.description}
      scrim={scrimColor(theme)}
    >
      <Panel
        autofocusRef={(f) => (first = f)}
        width={width() - 2 * pad()}
        title={props.title}
        description={props.description}
        titleAlign={props.titleAlign}
        icon={props.icon}
        closeButton={props.closeButton ?? false}
        footerAlign="center"
        footer={
          <Actions
            confirmLabel={props.confirmLabel ?? "OK"}
            cancelLabel={props.cancelLabel ?? "Cancel"}
            variant={props.variant ?? "default"}
            focusConfirm={!!props.focusConfirm}
            onConfirm={props.onConfirm}
            onCancel={props.onCancel}
            busy={busy}
            setBusy={setBusy}
          />
        }
      >
        {props.children}
      </Panel>
    </BaseAlertDialog>
  );
}


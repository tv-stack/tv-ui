/** @jsxImportSource react */
import { createRoot } from "@tv-ui/react";
import { theme } from "../screen";
import { start } from "../start";
import { Screen } from "./Screen";

void start("react", (renderer) => {
  const root = createRoot(renderer, { fontFamily: theme.typography.fontFamily });
  root.render(<Screen onReady={() => void root.focus(root.host.app)} />);
  return { focused: () => root.focused()?.props.label, unmount: root.unmount };
});

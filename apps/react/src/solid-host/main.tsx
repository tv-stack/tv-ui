/** @jsxImportSource @tv-ui/base */
// ../solid/Screen, whose "@tv-ui/base" this build points at ./kit (vite.config.js).
import { theme } from "../screen";
import { Screen } from "../solid/Screen";
import { start } from "../start";
import { mount } from "./kit";

void start("solid-host", (renderer) => {
  const { host, unmount } = mount(() => <Screen />, renderer, { fontFamily: theme.typography.fontFamily });
  host.focus(host.app);
  return { focused: () => host.focused()?.props.label, unmount };
});

/** @jsxImportSource @tv-ui/base */
import { metaOf, render } from "@tv-ui/adapter-tvstack";
import { internalOf } from "@tv-ui/adapter-tvstack/kit";
import { theme } from "../screen";
import { start } from "../start";
import { Screen } from "./Screen";

void start("solid", (renderer) => {
  const app = render(() => <Screen />, renderer, { fontFamily: theme.typography.fontFamily });
  app.focus(app.app);
  const focused = () => internalOf(app).focused();
  return { focused: () => focused() && metaOf(focused()!)?.props.label, unmount: app.dispose };
});

// vs: plain-button
// @tv-ui/app's screen stack on @solidjs/router (external here, as Solid is): the frame, Back, the 404
// restore and the focus given back on Back, around one route.
import { createRouter } from "@solidjs/router";
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { createNavigation } from "@tv-ui/app/router";
import { Button } from "@tv-ui/component";

const nav = createNavigation({ match: (path) => Router.match(path) });
const Router = createRouter({ base: nav.root, routes: [{ path: "/", component: () => <Button onPress={() => nav.push("/")}>Play</Button> }] });

createRenderer().render(() => <Router>{(props) => <nav.Frame>{props.children}</nav.Frame>}</Router>);

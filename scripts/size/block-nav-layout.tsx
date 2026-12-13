// One block, from its subpath: only its modules (and the blocks it is built from) may end up in it.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { NavLayout } from "@tv-ui/block/nav-layout";

createRenderer().render(() => <NavLayout position="left" items={[{ id: "home", label: "Home" }]}>{null}</NavLayout>);

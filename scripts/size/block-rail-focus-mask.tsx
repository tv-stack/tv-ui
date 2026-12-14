// A rail with a focus mask: what the opt-in mask and the adapter's fixed focus add to a block app
// (block-rail without them shows the rail alone holds no focus mask code).
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { fixedFocus } from "@tv-ui/adapter-solidtv/fixed-focus";
import { ContentRail } from "@tv-ui/block/rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";

createRendererWith([fixedFocus]).render(() => <ContentRail items={[{ id: 1, title: "A" }]} focusMask={focusMask()} />);

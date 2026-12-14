// Live versions of the examples on docs/block/rail.
import { List } from "@tv-ui/component";
import { ContentRail } from "@tv-ui/block/rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { posters, thumbs } from "./data";

export const usage = () => (
  <List orientation="vertical" autofocus gap={40} width={1600}>
    <ContentRail title="Trending now" items={posters} width={1600} onSelect={(item) => console.log("open", item.title)} />
    <ContentRail title="New episodes" variant="landscape" cardWidth={320} items={thumbs} width={1600} />
  </List>
);

export const focusMaskRail = () => (
  <List orientation="vertical" autofocus gap={40} width={1600}>
    <ContentRail title="Default: the ring moves with the cards" items={posters} width={1600} />
    <ContentRail title="With a focus mask: the ring holds still" items={posters} width={1600} fixedFocus={1} focusMask={focusMask()} />
  </List>
);

export const scrollPastEndRail = () => (
  <List orientation="vertical" autofocus gap={40} width={1600}>
    <ContentRail title="Fixed focus: the ring slides at the end" items={posters} width={1600} fixedFocus focusMask={focusMask()} />
    <ContentRail title="Scroll past the end: every card comes to the start" items={posters} width={1600} fixedFocus scrollPastEnd focusMask={focusMask()} />
  </List>
);

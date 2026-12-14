// Live versions of the examples on docs/block/grid.
import { CardGrid } from "@tv-ui/block/grid";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { posters } from "./data";

export const usage = () => (
  <CardGrid autofocus title="Dramas" items={posters} columns={6} cardWidth={200} width={1600} height={840} onSelect={(item) => console.log("open", item.title)} />
);

// Enough cards for the rows to scroll: the posters three times, each with its own id.
const many = [0, 1, 2].flatMap((k) => posters.map((p) => ({ ...p, id: `${k}-${p.id}` })));

export const focusMaskGrid = () => (
  <CardGrid
    autofocus
    title="With a focus mask: the ring holds its row while the rows scroll"
    items={many}
    columns={6}
    cardWidth={200}
    width={1600}
    height={840}
    fixedFocus
    focusMask={focusMask()}
  />
);

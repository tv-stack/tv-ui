// A card whose artwork shimmers while its image loads: what the opt-in shimmer adds (block-card
// without it shows the card alone holds none of it).
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Card } from "@tv-ui/block/card";
import { artworkShimmer } from "@tv-ui/block/card/shimmer";

createRenderer().render(() => <Card item={{ id: 1, title: "A", image: "a.jpg" }} artworkLoading={artworkShimmer()} />);

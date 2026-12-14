// A card whose title moves while it is focused or hovered: what the opt-in title marquee adds
// (block-card without it shows the card alone holds none of it).
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Card } from "@tv-ui/block/card";
import { titleMarquee } from "@tv-ui/block/card/marquee";

createRenderer().render(() => <Card variant="landscape" item={{ id: 1, title: "A", image: "a.jpg" }} titleMarquee={titleMarquee()} />);

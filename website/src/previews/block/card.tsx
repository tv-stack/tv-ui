// Live versions of the examples on docs/block/card.
import { List } from "@tv-ui/component";
import { Card } from "@tv-ui/block/card";
import { titleMarquee } from "@tv-ui/block/card/marquee";
import { posters, thumbs } from "./data";

export const usage = () => (
  <List autofocus align="start" gap={40}>
    <Card item={posters[0]!} onPress={() => console.log("open", posters[0]!.title)} />
    <Card item={posters[1]!} showText />
    <Card variant="landscape" item={thumbs[1]!} />
    <Card variant="landscape" item={thumbs[2]!} width={320} />
  </List>
);

const long = [
  "The Hunger Games: Sunrise on the Reaping",
  "Northern Line",
  "Salt and Cedar: The Complete Second Season",
];

export const marquee = () => (
  <List autofocus align="start" gap={40}>
    {long.map((title, i) => (
      <Card variant="landscape" width={320} item={{ ...thumbs[i]!, title }} titleMarquee={titleMarquee()} />
    ))}
  </List>
);

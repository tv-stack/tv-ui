import { Button } from "@tv-ui/component";
import { HeroBanner } from "@tv-ui/block/hero";
import { ContinueWatchingRail } from "@tv-ui/block/continue-watching";
import { ContentRail } from "@tv-ui/block/rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { factsOf, featured, genres, history, type HistoryItem, type Title } from "../data";
import { paths, push, watchPath } from "../router";
import { Shell } from "./Shell";
import { inset, stage } from "../layout";

const open = (t: Title) => push(paths.title(t.id));
const resume = (h: HistoryItem) => push(watchPath(h.titleId, h.episodeId));
const hero = featured[0]!;

export function Home() {
  return (
    <Shell section="home">
      <HeroBanner
        autofocus
        eyebrow="New season"
        title={hero.title}
        meta={[...factsOf(hero), hero.genres.join(", ")]}
        description={hero.description}
        image={hero.backdrop}
        height={600}
        actions={
          <>
            <Button label={`Play ${hero.title}`} onPress={() => push(watchPath(hero.id))}>
              Play
            </Button>
            <Button variant="secondary" onPress={() => open(hero)}>
              More info
            </Button>
          </>
        }
      />
      <ContinueWatchingRail focusMask={focusMask()} x={inset} width={stage.width - inset} items={history} onSelect={resume} />
      <ContentRail focusMask={focusMask()} x={inset} width={stage.width - inset} title="Trending now" items={featured.slice(1, 13)} onSelect={open} />
      {genres.slice(0, 4).map((genre) => (
        <ContentRail focusMask={focusMask()} x={inset} width={stage.width - inset} title={genre} items={featured.filter((t) => t.genres.includes(genre))} onSelect={open} />
      ))}
    </Shell>
  );
}

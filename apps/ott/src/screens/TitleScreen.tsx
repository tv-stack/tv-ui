import { Show } from "solid-js";
import { Button } from "@tv-ui/component";
import { TitleDetail } from "@tv-ui/block/title-detail";
import { EpisodeList } from "@tv-ui/block/episodes";
import { ContentRail } from "@tv-ui/block/rail";
import { focusMask } from "@tv-ui/component/list/focus-mask";
import { ErrorState } from "@tv-ui/block/states";
import { byId, factsOf, history, similarTo } from "../data";
import { back, paths, push, watchPath } from "../router";
import { inList, toggleList } from "../state";
import { inset, stage } from "../layout";

export function TitleScreen(props: { id: string }) {
  const title = () => byId(props.id);
  return (
    <Show when={title()} fallback={<ErrorState title="Title not found" message="It may have left the catalog." onBack={back} />}>
      {(t) => {
        const started = () => history.find((h) => h.titleId === t().id && (h.progress ?? 0) < 1);
        return (
          <TitleDetail
            width={stage.width}
            height={stage.height}
            title={t().title}
            meta={factsOf(t())}
            tags={t().genres}
            description={t().description}
            credits={t().credits}
            poster={t().image}
            backdrop={t().backdrop}
            actions={
              <>
                <Button
                  label={`${started() ? "Resume" : "Play"} ${t().title}`}
                  onPress={() => push(watchPath(t().id, started()?.episodeId))}
                >
                  {started() ? "Resume" : "Play"}
                </Button>
                <Button variant="secondary" label={inList(t().id) ? "Remove from my list" : "Add to my list"} onPress={() => toggleList(t().id)}>
                  {inList(t().id) ? "In my list" : "My list"}
                </Button>
                <Button variant="ghost" onPress={() => push(watchPath(t().id, "trailer"))}>
                  Trailer
                </Button>
              </>
            }
          >
            <Show when={t().seasons}>
              {(seasons) => <EpisodeList seasons={seasons()} width={stage.width - 2 * inset} cardWidth={360} onSelect={(e) => push(watchPath(t().id, String(e.id)))} />}
            </Show>
            <ContentRail focusMask={focusMask()} title="More like this" width={stage.width - 2 * inset} items={similarTo(t())} onSelect={(o) => push(paths.title(o.id))} />
          </TitleDetail>
        );
      }}
    </Show>
  );
}

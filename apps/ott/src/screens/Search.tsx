import { createMemo, createSignal } from "solid-js";
import { Box } from "@tv-ui/component";
import { SearchPanel } from "@tv-ui/block/search";
import { titles } from "../data";
import { back, paths, push } from "../router";
import { Shell } from "./Shell";
import { inset, stage } from "../layout";

// The results add columns on a wider stage: 5 on a 1920 stage, beside the keyboard.
const columns = 5 + Math.floor((stage.width - 1920) / 240);
// The keyboard's column: the field (88), the gap under it (24), and seven rows of 72 keys, 8 apart.
const keyboard = 88 + 24 + 7 * 72 + 6 * 8;
// The panel fills the screen under the bar, and is never shorter than the keyboard: on a short
// stage (a phone held sideways) the page then scrolls to show it all, with the inset below it.
const height = Math.max(stage.height - 180, keyboard);

export function Search() {
  const [query, setQuery] = createSignal("");
  const results = createMemo(() => {
    const q = query().trim().toLowerCase();
    // Without a query, the most popular: enough to scroll on any screen.
    if (!q) return titles.slice(0, 40);
    return titles.filter((t) => t.title.toLowerCase().includes(q) || t.genres.some((g) => g.toLowerCase().startsWith(q)));
  });
  return (
    <Shell section="search">
      <Box x={inset} width={stage.width - 2 * inset} height={height + 20}>
        <SearchPanel query={query()} onQueryChange={setQuery} results={results()} columns={columns} cardWidth={200} width={stage.width - 2 * inset} height={height} onBack={back} onSelect={(t) => push(paths.title(t.id))} />
      </Box>
    </Shell>
  );
}

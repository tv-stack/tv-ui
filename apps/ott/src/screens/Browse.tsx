import { Show, createSignal, onCleanup } from "solid-js";
import { Box } from "@tv-ui/component";
import { CardGrid } from "@tv-ui/block/grid";
import { LoadingState } from "@tv-ui/block/states";
import { movies, series, type Title } from "../data";
import { paths, push } from "../router";
import { Shell } from "./Shell";
import { inset, stage } from "../layout";

// The grid adds columns on a wider stage, as many 220-wide cards as fit inside the safe area with the
// list's gap (spacing.md, 24) between them: 7 on a 1920 stage. Given the safe area's width, CardGrid
// then grows the cards a little so the columns fill it: the same inset on the left and the right.
const cardWidth = 220;
const width = stage.width - 2 * inset;
// Space between rows: the grid's own (spacing.lg, 40) less the page list's gap (spacing.sm, 16).
const rowGap = 24;
const columns = Math.floor((width + 24) / (cardWidth + 24));
// The width the cards grow to, for the loading skeleton to match.
const filled = (width - (columns - 1) * 24) / columns;

/** A category: all the movies or all the series, in a grid. Shows a skeleton while it "loads". */
export function Browse(props: { kind: "movies" | "series" }) {
  const [loaded, setLoaded] = createSignal(false);
  // The catalog is local: a short delay stands in for a request, to show the loading state.
  const timer = setTimeout(() => setLoaded(true), 700);
  onCleanup(() => clearTimeout(timer));
  const items = () => (props.kind === "movies" ? movies : series);
  return (
    <Shell section={props.kind} focusNav>
      {/* One page scroller, as on Home: the grid's rows join the screen's list (flat), so the bar and
          the title scroll away with them, and the page's scroll bar, the wheel and the keys move it all. */}
      <Show
        when={loaded()}
        fallback={
          <Box x={inset}>
            <LoadingState layout="grid" rows={2} count={columns} cardWidth={filled} label={`Loading ${props.kind}`} />
          </Box>
        }
      >
        <CardGrid
          flat
          x={inset}
          width={width}
          autofocus
          title={props.kind === "movies" ? "All movies" : "All series"}
          items={items()}
          columns={columns}
          cardWidth={cardWidth}
          showText
          rowGap={rowGap}
          onSelect={(t: Title) => push(paths.title(t.id))}
        />
      </Show>
    </Shell>
  );
}

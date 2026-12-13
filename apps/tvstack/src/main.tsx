// A home screen of the kit's blocks, drawn by @tv-stack/renderer: a top nav, a hero with buttons,
// two rails of cards, and a dialog; with `#search`, the search panel (a keyboard and a grid of
// results); with `#grid`, a long grid of cards that makes only the rows near the view. Arrows, Enter
// and Escape (or a remote's Back) drive it; the mouse hovers, clicks, turns the wheel and drags the
// scroll bars and the lists, a finger taps and swipes. Every extension of the adapter is on, as an
// app that runs on a desktop and a phone would list them.
import { createSignal } from "solid-js";
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { overlay } from "@tv-ui/adapter-tvstack/overlay";
import { focusScope } from "@tv-ui/adapter-tvstack/focus-scope";
import { image } from "@tv-ui/adapter-tvstack/image";
import { clipboard } from "@tv-ui/adapter-tvstack/clipboard";
import { motion } from "@tv-ui/adapter-tvstack/motion";
import { hover } from "@tv-ui/adapter-tvstack/hover";
import { rightClick } from "@tv-ui/adapter-tvstack/right-click";
import { scroll } from "@tv-ui/adapter-tvstack/scroll";
import { dragScroll } from "@tv-ui/adapter-tvstack/drag-scroll";
import { touch } from "@tv-ui/adapter-tvstack/touch";
import { nearestVisible } from "@tv-ui/adapter-tvstack/focus-entry";
import { focusVisible } from "@tv-ui/adapter-tvstack/focus-visible";
import { Box, Button, Dialog, Icon, List, Text, darkTheme, usePointer, useScrollBar, useTheme, type HostNode } from "@tv-ui/component";
import { ScrollBarProvider, scrollBar } from "@tv-ui/component/scroll-bar";
import { CardGrid } from "@tv-ui/block/grid";
import { search } from "@tv-ui/component/icons";
import { TopNav } from "@tv-ui/block/top-nav";
import { HeroBanner } from "@tv-ui/block/hero";
import { ContentRail } from "@tv-ui/block/rail";
import { SearchPanel } from "@tv-ui/block/search";

const photo = (seed: string, w: number, h: number) => `https://picsum.photos/seed/tvui-${seed}/${w}/${h}`;
const titles = ["Glass Orchard", "Northern Line", "Harbor Lights", "Quiet Field", "Paper Moons", "Salt and Cedar", "Night Train", "Low Tide", "Copper Sky", "Long Winter"];
const items = (from: number) => titles.map((title, i) => ({ id: `${from}-${i}`, title, subtitle: `${2020 + ((i + from) % 6)}`, image: photo(`${from}-${i}`, 240, 360) }));

// Canvas2D draws the text: the theme's font must be loaded as a web font first.
const font = new FontFace(darkTheme.typography.fontFamily, "url(./fonts/Roboto-Regular.woff)");
document.fonts.add(await font.load());

const renderer = createRenderer({ target: document.body, clearColor: darkTheme.colors.background });
const inset = 64;

function Home() {
  const theme = useTheme();
  const [open, setOpen] = createSignal(false);
  const bar = useScrollBar();
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  usePointer();
  return (
    <Box width={renderer.width} height={renderer.height} color={theme.colors.background}>
      <List ref={setPage} orientation="vertical" width={renderer.width} gap={theme.spacing.sm} padding={[0, 0, theme.spacing.xl, 0]} scroll="edge">
        <TopNav
          items={[
            { id: "home", label: "Home" },
            { id: "movies", label: "Movies" },
            { id: "series", label: "Series" },
          ]}
          active="home"
          start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>tv-stack</Text>}
          end={<Icon icon={search} size={36} color={theme.colors.ring} />}
        />
        <HeroBanner
          autofocus
          eyebrow="New season"
          title="The Glass Orchard"
          meta={["2026", "Drama"]}
          description="Three siblings inherit a failing orchard, and a secret buried under its oldest tree."
          image={photo("hero", 1920, 600)}
          height={600}
          actions={
            <>
              <Button label="Play The Glass Orchard">Play</Button>
              <Button variant="secondary" onPress={() => setOpen(true)}>
                More info
              </Button>
            </>
          }
        />
        <ContentRail x={inset} width={renderer.width - inset} title="Trending now" items={items(1)} />
        <ContentRail x={inset} width={renderer.width - inset} title="Because you watched" items={items(2)} />
        <ContentRail x={inset} width={renderer.width - inset} title="Watch again" items={items(4)} />
      </List>
      {bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: renderer.width, height: renderer.height })}
      <Dialog open={open()} onOpenChange={setOpen} title="The Glass Orchard" description="Drawn by @tv-stack/renderer." width={640}>
        <Button onPress={() => setOpen(false)}>Close</Button>
      </Dialog>
    </Box>
  );
}

function Search() {
  const theme = useTheme();
  const [query, setQuery] = createSignal("");
  const results = () => items(3).filter((item) => item.title.toLowerCase().includes(query().toLowerCase()));
  usePointer();
  return (
    <Box width={renderer.width} height={renderer.height} color={theme.colors.background}>
      <Box x={inset} y={inset}>
        <SearchPanel query={query()} onQueryChange={setQuery} results={results()} height={renderer.height - 2 * inset} />
      </Box>
    </Box>
  );
}

function Grid() {
  const theme = useTheme();
  const bar = useScrollBar();
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  const many = Array.from({ length: 30 }, (_, i) => items(10 + i)).flat();
  usePointer();
  return (
    <Box width={renderer.width} height={renderer.height} color={theme.colors.background}>
      <List ref={setPage} orientation="vertical" width={renderer.width} padding={[inset, 0, inset, 0]} scroll="edge">
        <CardGrid autofocus flat x={inset} items={many} width={renderer.width - 2 * inset} cardWidth={240} />
      </List>
      {bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: renderer.width, height: renderer.height })}
    </Box>
  );
}

// The page's, the grid's and the rails' bars: the wheel, a drag and a swipe scroll them (rails draw none).
const bars = scrollBar({ drag: true });
const screen = () => (location.hash === "#search" ? <Search /> : location.hash === "#grid" ? <Grid /> : <Home />);
const app = render(() => <ScrollBarProvider bar={bars}>{screen()}</ScrollBarProvider>, renderer, {
  extensions: [overlay, focusScope, image, clipboard, motion, hover, rightClick, scroll, dragScroll, touch, nearestVisible, focusVisible],
});
Object.assign(globalThis, { __app: app, __renderer: renderer });

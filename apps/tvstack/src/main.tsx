// A home screen of the kit's blocks, drawn by @tv-stack/renderer: a top nav, a hero with buttons,
// two rails of cards, and a dialog; with `#search`, the search panel (a keyboard and a grid of
// results). Arrows, Enter and Escape (or a remote's Back) drive it; the mouse hovers and clicks.
import { createSignal } from "solid-js";
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { Box, Button, Dialog, Icon, List, Text, darkTheme, usePointer, useTheme } from "@tv-ui/component";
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
  usePointer();
  return (
    <Box width={renderer.width} height={renderer.height} color={theme.colors.background}>
      <List orientation="vertical" width={renderer.width} gap={theme.spacing.sm} padding={[0, 0, theme.spacing.xl, 0]} scroll="edge">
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
      </List>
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

const app = render(() => (location.hash === "#search" ? <Search /> : <Home />), renderer);
Object.assign(globalThis, { __app: app, __renderer: renderer });

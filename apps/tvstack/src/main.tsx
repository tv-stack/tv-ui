// A home screen of the kit's blocks, drawn by @tv-stack/renderer: a top nav, a hero with buttons,
// two rails of cards, and a dialog. Arrows, Enter and Escape (or a remote's Back) drive it; the
// mouse hovers and clicks. @tv-ui/app starts it with the defaults every app gets: the stage covering
// the window, the font, the pointer, the browser setup and the app's frame.
import { createSignal } from "solid-js";
import { stage } from "@tv-ui/app";
import { AppFrame } from "@tv-ui/app/frame";
import { startTvStack } from "@tv-ui/app/tvstack";
import { Box, Button, Dialog, List, Text, darkTheme, useTheme } from "@tv-ui/component";
import { TopNav } from "@tv-ui/block/top-nav";
import { HeroBanner } from "@tv-ui/block/hero";
import { ContentRail } from "@tv-ui/block/rail";

const photo = (seed: string, w: number, h: number) => `https://picsum.photos/seed/tvui-${seed}/${w}/${h}`;
const titles = ["Glass Orchard", "Northern Line", "Harbor Lights", "Quiet Field", "Paper Moons", "Salt and Cedar", "Night Train", "Low Tide", "Copper Sky", "Long Winter"];
const items = (from: number) => titles.map((title, i) => ({ id: `${from}-${i}`, title, subtitle: `${2020 + ((i + from) % 6)}`, image: photo(`${from}-${i}`, 240, 360) }));

const { render } = await startTvStack({ theme: darkTheme });
const inset = 64;

function Home() {
  const theme = useTheme();
  const [open, setOpen] = createSignal(false);
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background}>
      <List orientation="vertical" width={stage.width} gap={theme.spacing.sm} padding={[0, 0, theme.spacing.xl, 0]} scroll="edge">
        <TopNav
          items={[
            { id: "home", label: "Home" },
            { id: "movies", label: "Movies" },
            { id: "series", label: "Series" },
          ]}
          active="home"
          start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>tv-stack</Text>}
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
        <ContentRail x={inset} width={stage.width - inset} title="Trending now" items={items(1)} />
        <ContentRail x={inset} width={stage.width - inset} title="Because you watched" items={items(2)} />
      </List>
      <Dialog open={open()} onOpenChange={setOpen} title="The Glass Orchard" description="Drawn by @tv-stack/renderer." width={640}>
        <Button onPress={() => setOpen(false)}>Close</Button>
      </Dialog>
    </Box>
  );
}

render(() => (
  <AppFrame theme={darkTheme}>
    <Home />
  </AppFrame>
));

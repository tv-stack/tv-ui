// Live versions of the examples on docs/block/nav-layout.
import { createSignal } from "solid-js";
import { Button, Text, useTheme, useViewport } from "@tv-ui/component";
import { NavLayout, navPageWidth, type NavPosition } from "@tv-ui/block/nav-layout";
import { ContentRail } from "@tv-ui/block/rail";
import { posters } from "./data";

const sections = [
  { id: "home", label: "Home" },
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series" },
  { id: "search", label: "Search" },
];

export const usage = () => {
  const theme = useTheme();
  const viewport = useViewport();
  const [active, setActive] = createSignal("home");
  const [position, setPosition] = createSignal<NavPosition>("top");
  const width = () => navPageWidth(position(), viewport().width);
  return (
    <NavLayout
      position={position()}
      items={sections}
      active={active()}
      onActivate={setActive}
      start={<Text fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>OTT</Text>}
      end={<Button variant="ghost" size="sm">Profile</Button>}
    >
      <Button autofocus x={theme.spacing.xl} onPress={() => setPosition((p) => (p === "top" ? "left" : "top"))}>
        {position() === "top" ? "Move the menu to the left" : "Move the menu to the top"}
      </Button>
      <ContentRail title="Popular" items={posters} x={theme.spacing.xl} width={width() - 2 * theme.spacing.xl} />
    </NavLayout>
  );
};

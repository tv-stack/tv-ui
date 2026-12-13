// The frame of every top-bar section: the menu bar above the section's content, in one vertical
// List, so Down goes from the bar to the content and Up comes back.
import { createSignal, type Element } from "solid-js";
import { Box, Button, List, Text, useScrollBar, useTheme, type HostNode } from "@tv-ui/component";
import { TopNav } from "@tv-ui/block/top-nav";
import { appRoot, push, showSection, type Section } from "../router";
import { profile } from "../state";
import { stage } from "../layout";

const sections = [
  { id: "home", label: "Home" },
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series" },
  { id: "search", label: "Search" },
  { id: "settings", label: "Settings" },
];

/**
 * `focusNav` puts the focus on the bar when the screen opens; otherwise the content takes it with its
 * own `autofocus`. The list starts at its first row and scrolls from there, step by step. On a
 * desktop, a phone or a tablet, the app's default scroll bar at the right edge shows how far it has
 * scrolled, and the wheel, the bar, a drag and a swipe scroll it.
 */
export function Shell(props: { section: Section; children: Element; focusNav?: boolean }) {
  const theme = useTheme();
  // The app's default scroll bar (App's ScrollBarProvider): none on a TV.
  const bar = useScrollBar();
  const [page, setPage] = createSignal<HostNode | undefined>(undefined, { ownedWrite: true });
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background}>
      {/* The page rests at the top, so its end has no inset of its own: its padding keeps, below the
          last row, the inset the screen keeps on its sides (spacing.xl), for keys, the wheel, the bar, a
          drag and a swipe alike. A page that fits never scrolls, and the padding then changes nothing. */}
      <List ref={setPage} orientation="vertical" width={stage.width} gap={theme.spacing.sm} padding={[0, 0, theme.spacing.xl, 0]} scroll="edge">
        {/* A phone held upright (a stage under 1200 wide) leaves the wordmark out, so the tabs fit. */}
        <TopNav
          autofocus={props.focusNav}
          items={sections}
          active={props.section}
          onActivate={(id) => id !== props.section && showSection(id as Section)}
          start={stage.width >= 1200 && <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.lg.fontSize} color={theme.colors.foreground}>OTT</Text>}
          end={
            <Button variant="ghost" size="sm" label={`Profile: ${profile().name}. Switch profile`} onPress={() => push(appRoot)}>
              {profile().name}
            </Button>
          }
        />
        {props.children}
      </List>
      {bar()?.({ target: page, orientation: "vertical", x: 0, y: 0, width: stage.width, height: stage.height })}
    </Box>
  );
}

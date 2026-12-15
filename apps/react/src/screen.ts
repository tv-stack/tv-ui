// What both screens draw: the same rows, sizes, colors and look, so only the framework differs.
import { darkTheme, focusRing, noRing, skeletonColor, type ThemeTokens } from "@tv-ui/core";

export interface Item {
  id: string;
  title: string;
  image: string;
}
export interface RowData {
  id: string;
  title: string;
  items: Item[];
}

export const theme: ThemeTokens = darkTheme;
export const STAGE = { width: 1920, height: 1080 };
const query = new URLSearchParams(typeof location === "undefined" ? "" : location.search);
/** `?mode=all` makes every card at the start and no state changes with the focus; otherwise only the cards near the focus are made. */
export const windowed = query.get("mode") !== "all";
const number = (name: string, fallback: number) => Number(query.get(name)) || fallback;

export const IMAGES = 40;
const FIRST = ["Glass", "Northern", "Harbor", "Quiet", "Paper", "Salt", "Night", "Low", "Copper", "Long"];
const SECOND = ["Orchard", "Line", "Lights", "Field", "Moons", "Cedar", "Train", "Tide"];
export const rows: RowData[] = Array.from({ length: number("rows", 20) }, (_, r) => ({
  id: `row-${r}`,
  title: `Row ${r + 1}`,
  items: Array.from({ length: number("cards", 30) }, (_, i) => {
    const n = r * 7 + i;
    return { id: `${r}-${i}`, title: `${FIRST[n % FIRST.length]} ${SECOND[(n * 3) % SECOND.length]} ${r + 1}.${i + 1}`, image: `img/${n % IMAGES}.png` };
  }),
}));

// A card is made when it is this close to the one its row is on, and a row's cards when the row is this close to the focused row.
const BEFORE = 2;
const AFTER = 9;
const AROUND = 2;
export const cardNear = (index: number, selected: number) => index >= selected - BEFORE && index <= selected + AFTER;
export const rowNear = (index: number, selected: number) => Math.abs(index - selected) <= AROUND;

export const INSET = theme.spacing.xl;
export const HEADER = 120;
export const CARD = { width: 240, height: 360 };
export const ART = { x: 12, y: 12, width: 216, height: 284 };
export const LABEL = { x: 12, y: 310, width: 216, maxLines: 1, color: theme.colors.foreground, ...theme.typography.sm };
export const GAP = theme.spacing.md;
export const ROW_GAP = theme.spacing.lg;
export const HEADING = { ...theme.typography.lg, color: theme.colors.foreground };
export const BACKGROUND = theme.colors.background;
export const SKELETON = skeletonColor(theme);
/** The focus look: the theme's outer ring and another fill. Nothing grows. */
export const cardStyle = {
  color: theme.colors.surface,
  border: noRing(theme),
  $focus: { color: theme.colors.secondary, border: focusRing(theme) },
};

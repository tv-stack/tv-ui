// The demo's catalog. Every title, synopsis and name is made up. Pictures are placeholder photos
// from Lorem Picsum (https://picsum.photos), free to use under the Unsplash License, picked by a
// seed so a title always gets the same one.
import type { CardItem } from "@tv-ui/block/card";
import type { Season } from "@tv-ui/block/episodes";
import type { Profile } from "@tv-ui/block/profile-picker";
import { stage } from "./layout";

// The seed prefix keeps the project's former name: changing it would change every picture.
export const photo = (seed: string, width: number, height: number) => `https://picsum.photos/seed/tvui-${seed}/${width}/${height}`;

export type Kind = "movie" | "series";

export interface Title extends CardItem {
  id: string;
  kind: Kind;
  year: number;
  rating: string;
  /** Minutes, for a movie. */
  runtime?: number;
  genres: string[];
  description: string;
  credits: string;
  backdrop: string;
  seasons?: Season[];
}

const people = ["Mara Holt", "Ilya Brenner", "Tomas Okafor", "June Calloway", "Ren Ishida", "Petra Vale", "Omar Siddell", "Lena Fairweather"];
const cast = (i: number) => `Starring ${people[i % people.length]}, ${people[(i + 3) % people.length]}`;

type Seed = [title: string, kind: Kind, genres: string[], description: string];

const seeds: Seed[] = [
  ["The Glass Orchard", "series", ["Drama", "Family"], "Three siblings inherit a failing orchard, and a secret buried under its oldest tree."],
  ["Northern Line", "series", ["Mystery", "Thriller"], "Strangers on the last train north learn the line does not end where the map says it does."],
  ["Harbor Lights", "series", ["Drama"], "A harbor pilot guides ships through fog, and her town through a hard winter."],
  ["Quiet Field", "movie", ["Drama"], "A retired runner trains the one kid in town who will not quit."],
  ["Paper Moons", "movie", ["Comedy", "Romance"], "Two rival origami artists are booked for the same wedding."],
  ["Salt and Cedar", "series", ["Food", "Documentary"], "Cooks along a cold coast, and the dishes their grandparents left them."],
  ["Night Train", "movie", ["Thriller"], "One carriage, eight passengers, and a ticket nobody remembers buying."],
  ["Low Tide", "movie", ["Mystery"], "A marine biologist finds a message in the sand that only appears at the lowest tide."],
  ["Copper Sky", "movie", ["Sci-fi", "Adventure"], "The first crew to farm on a red planet finds the soil already tilled."],
  ["The Long Road", "series", ["Adventure", "Documentary"], "Two friends drive an old van from one end of a continent to the other."],
  ["Fable of Ash", "movie", ["Fantasy"], "A forge apprentice discovers the swords she makes remember their owners."],
  ["Static", "series", ["Sci-fi", "Mystery"], "A late-night radio host starts receiving calls from tomorrow."],
  ["Second Verse", "movie", ["Music", "Drama"], "A band that split twenty years ago reunites for one last show."],
  ["Wildflower Season", "series", ["Nature", "Documentary"], "One meadow, one year, filmed from sunrise to frost."],
  ["Under Glass", "movie", ["Thriller"], "A museum guard notices one painting changes a little every night."],
  ["Small Hours", "series", ["Comedy"], "A night-shift crew at a 24-hour diner, and the regulars who never sleep."],
  ["The Cartographer", "movie", ["Adventure"], "An old mapmaker sets out to find the island she drew as a child."],
  ["Lantern Street", "series", ["Drama", "Crime"], "A detective returns to the neighborhood she swore she had left for good."],
  ["Meridian", "movie", ["Sci-fi"], "A navigator on a generation ship realises the stars outside are painted."],
  ["Bright Kitchen", "series", ["Food", "Family"], "Kids cook for their families, with a little help and a lot of flour."],
  ["Iron Bloom", "movie", ["Action"], "A blacksmith-turned-courier races a storm across the mountains."],
  ["The Last Lighthouse", "movie", ["Drama"], "A keeper refuses to leave the lighthouse the town wants to sell."],
  ["Afterglow", "series", ["Romance", "Drama"], "Five couples, five cities, one summer that changes all of them."],
  ["Hollow Pines", "series", ["Mystery", "Kids"], "Four friends start a detective club in a town where nothing ever happens."],
];

const episodeNames = ["Arrival", "The Signal", "Undertow", "Crossing", "Lanterns", "Fog", "Return", "Ashes", "The Map", "Thaw", "Homeward", "Daybreak"];

/** Seasons of a series. `art` names the series whose stills it shows: a made-up title reuses its base's. */
function seasonsFor(id: string, n: number, title: string, art = id): Season[] {
  return Array.from({ length: 2 + (n % 2) }, (_, s) => ({
    id: s + 1,
    label: `Season ${s + 1}`,
    episodes: Array.from({ length: 6 + ((n + s) % 3) }, (_, e) => ({
      id: `${id}-s${s + 1}e${e + 1}`,
      number: e + 1,
      title: episodeNames[(e + s * 3 + n) % episodeNames.length]!,
      duration: `${38 + ((n + e) % 5) * 4}m`,
      description: `${title}, season ${s + 1}.`,
      image: photo(`${art}-s${s}e${e}`, 400, 225),
    })),
  }));
}

function titleOf([title, kind, genres, description]: Seed, i: number, art?: Title): Title {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const year = 2016 + (i % 9);
  // A made-up title shows its base's pictures (`art`): the browser fetches each picture once.
  const pictures = art ?? { id };
  return {
    id,
    title,
    kind,
    year,
    rating: ["TV-PG", "TV-14", "PG-13", "PG", "TV-MA"][i % 5]!,
    runtime: kind === "movie" ? 88 + ((i * 7) % 50) : undefined,
    genres,
    description,
    credits: cast(i),
    image: art?.image ?? photo(`${id}-poster`, 240, 360),
    // The stage's size: 1920x1080 on a TV, the window's shape on a desktop (cropped to cover, never stretched).
    backdrop: art?.backdrop ?? photo(`${id}-backdrop`, Math.round(stage.width), Math.round(stage.height)),
    subtitle: `${year} · ${genres[0]}`,
    seasons: kind === "series" ? seasonsFor(id, i, title, pictures.id) : undefined,
  };
}

/** The titles with pictures of their own: Home's hero and rails, and the related titles. */
export const featured: Title[] = seeds.map((seed, i) => titleOf(seed, i));

// More titles for the grids (Movies, Series, Search), so those pages are several screens tall: made
// up from two word lists, each showing the pictures of a featured title of the same kind.
const first = ["Silver", "Hidden", "Winter", "Paper", "Broken", "Golden", "Distant", "Velvet", "Burning", "Hollow", "Crimson", "Quiet", "Wandering", "Midnight", "Northern", "Electric", "Painted", "Sunken", "Falling", "Last"];
const second = ["Harbor", "Garden", "Signal", "Kingdom", "Letters", "Valley", "Frontier", "Echo", "Tides", "Embers", "Atlas", "Orchard", "Compass", "Lantern", "Meadow", "Circuit", "Island", "Archive", "Summit", "Hours"];
const more: Title[] = [];
for (const kind of ["movie", "series"] as const) {
  const bases = featured.filter((t) => t.kind === kind);
  for (let n = 0; n < 44; n++) {
    const base = bases[n % bases.length]!;
    const name = `${first[(n * 7 + (kind === "series" ? 3 : 0)) % first.length]} ${second[(n * 3 + (kind === "series" ? 11 : 0) + Math.floor(n / first.length)) % second.length]}`;
    const genres = [featured[(n * 5 + 1) % featured.length]!.genres[0]!, ...base.genres.slice(0, 1)].filter((g, k, all) => all.indexOf(g) === k);
    more.push(titleOf([name, kind, genres, base.description], seeds.length + more.length, base));
  }
}

/** Every title: the featured ones first, then the made-up ones. */
export const titles: Title[] = [...featured, ...more.filter((t, i, all) => all.findIndex((o) => o.id === t.id) === i && !featured.some((f) => f.id === t.id))];

export const byId = (id: string) => titles.find((t) => t.id === id);

export const movies = titles.filter((t) => t.kind === "movie");
export const series = titles.filter((t) => t.kind === "series");
export const genres = [...new Set(featured.flatMap((t) => t.genres))];

/** Facts for a title's header: year, rating, runtime or season count. */
export function factsOf(t: Title): string[] {
  const length = t.runtime ? `${Math.floor(t.runtime / 60)}h ${t.runtime % 60}m` : `${t.seasons?.length ?? 0} seasons`;
  return [String(t.year), t.rating, length];
}

/** Titles sharing a genre with `t`, without it. */
export const similarTo = (t: Title) => featured.filter((o) => o.id !== t.id && o.genres.some((g) => t.genres.includes(g))).slice(0, 10);

export interface HistoryItem extends CardItem {
  titleId: string;
  /** For a series: which episode. */
  episodeId?: string;
}

/** What the signed-in profile started watching: landscape cards with progress. */
export const history: HistoryItem[] = [
  { t: featured[1]!, s: 0, e: 2, progress: 0.35 },
  { t: featured[6]!, progress: 0.62 },
  { t: featured[0]!, s: 1, e: 0, progress: 0.12 },
  { t: featured[12]!, progress: 0.8 },
  { t: featured[11]!, s: 0, e: 4, progress: 0.5 },
  { t: featured[3]!, progress: 1 },
].map(({ t, s, e, progress }) => {
  const episode = s !== undefined && e !== undefined ? t.seasons?.[s]?.episodes[e] : undefined;
  return {
    id: `h-${t.id}`,
    titleId: t.id,
    episodeId: episode ? String(episode.id) : undefined,
    title: t.title,
    subtitle: episode ? `S${s! + 1} · E${e! + 1} · ${episode.title}` : `${Math.round((t.runtime ?? 100) * (1 - progress))} min left`,
    image: photo(`${t.id}-still`, 400, 225),
    progress,
  };
});

export const profiles: Profile[] = [
  { id: "mara", name: "Mara", color: "#2563ebff" },
  { id: "ilya", name: "Ilya B", color: "#16a34aff" },
  { id: "june", name: "June", color: "#9333eaff" },
  { id: "kids", name: "Kids", note: "Kids profile", color: "#d97706ff" },
];

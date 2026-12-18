import { expect, test, vi } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { createSignal } from "solid-js";
import { Button, List, darkTheme } from "@tv-ui/component";
import { heart, info, play, star, volumeX } from "@tv-ui/core/icons";
import { HeroBanner, metaLine } from ".";
import { HeroButton } from "./button";
import { HeroAside, HeroChip, HeroChips, HeroLogo, HeroRank } from "./parts";
import { heroSlides } from "./slides";

test("metaLine joins the facts it is given", () => {
  expect(metaLine(["2024", undefined, "PG", false, "", "1h 52m"])).toBe("2024 · PG · 1h 52m");
});

test("draws eyebrow, title, facts and description; the actions are a focusable row", async () => {
  const play = vi.fn();
  const { root, host } = await mount(() => (
    <HeroBanner
      title="The Glass Orchard"
      eyebrow="New season"
      meta={["2025", "TV-14"]}
      description="A family of growers."
      image="backdrop.jpg"
      autofocus
      actions={
        <>
          <Button onPress={play}>Play</Button>
          <Button variant="secondary">More info</Button>
        </>
      }
    />
  ));
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["NEW SEASON", "The Glass Orchard", "2025 · TV-14", "A family of growers.", "Play", "More info"]);
  expect(root.find((n) => n.props.src === "backdrop.jpg")).toBeTruthy();
  expect(host.focused()!.label).toBe("Play");
  host.key("enter");
  expect(play).toHaveBeenCalledOnce();
  host.key("right");
  expect(host.focused()!.label).toBe("More info");
});

test("the billboard's parts: rank, logo, chips, aside; Right goes on to the aside's controls", async () => {
  const { root, host } = await mount(() => (
    <HeroBanner
      title="The Glass Orchard"
      rank={<HeroRank badge="TOP 10">#1 in Drama today</HeroRank>}
      logo={<HeroLogo src="logo.png" title="The Glass Orchard" />}
      meta={["2025", "Vietnam", "125 min", "18+"]}
      chips={
        <HeroChips>
          <HeroChip icon={star}>4.9</HeroChip>
          <HeroChip color="#ff8800ff">4K</HeroChip>
        </HeroChips>
      }
      description="A family of growers."
      descriptionLines={2}
      autofocus
      actions={
        <>
          <HeroButton icon={play}>Watch now</HeroButton>
          <HeroButton variant="secondary" icon={info}>
            Details
          </HeroButton>
          <HeroButton variant="secondary" icon={heart} label="Add to my list" />
        </>
      }
      aside={
        <HeroAside ageRating="18+">
          <HeroButton variant="secondary" icon={volumeX} label="Sound on" />
        </HeroAside>
      }
    />
  ));
  await Promise.resolve();
  const texts = [...root.walk()].filter((n) => n.kind === "text").map((n) => n.text);
  expect(texts).toEqual(["TOP 10", "#1 in Drama today", "2025 · Vietnam · 125 min · 18+", "4.9", "4K", "A family of growers.", "Watch now", "Details", "18+"]);
  // The logo stands for the title: it shows once its size is known, else the title does.
  const logo = host.images.find((n) => n.props.src === "logo.png")!;
  expect(logo.props.alpha).toBeLessThan(0.01);
  logo.load(800, 200);
  await Promise.resolve();
  expect(logo.props.width).toBe(640);
  expect(logo.props.height).toBe(160);
  expect(logo.props.y).toBe(40);
  logo.fail();
  await Promise.resolve();
  expect([...root.walk()].some((n) => n.kind === "text" && n.text === "The Glass Orchard")).toBe(true);
  expect(host.focused()!.label).toBe("Watch now");
  host.key("right");
  host.key("right");
  expect(host.focused()!.label).toBe("Add to my list");
  host.key("right");
  expect(host.focused()!.label).toBe("Sound on");
  host.key("left");
  expect(host.focused()!.label).toBe("Add to my list");
});

test("slides: Down goes to the thumbnails, OK turns to one, the timer waits while the focus is in the banner", async () => {
  vi.useFakeTimers();
  const [index, setIndex] = createSignal(0);
  let outside: unknown;
  const { root, host } = await mount(() => (
    <List orientation="vertical">
      <HeroBanner
        title={`Slide ${index()}`}
        image={`b${index()}.jpg`}
        slides={heroSlides()}
        thumbnails={["t0.jpg", "t1.jpg", "t2.jpg"]}
        index={index()}
        onIndexChange={setIndex}
        interval={5000}
        accent="#f5a524ff"
        autofocus
        actions={<HeroButton icon={play}>Watch now</HeroButton>}
      />
      <Button ref={(n: unknown) => (outside = n)} label="Below">
        Below
      </Button>
    </List>
  ));
  await Promise.resolve();
  expect(host.focused()!.label).toBe("Watch now");
  // Focus in the banner: nothing turns.
  vi.advanceTimersByTime(6000);
  host.advance(16);
  expect(index()).toBe(0);
  host.key("down");
  expect(host.focused()!.label).toBe("Slide 1 of 3, selected");
  host.key("right");
  expect(host.focused()!.label).toBe("Slide 2 of 3, not selected");
  host.key("enter");
  expect(index()).toBe(1);
  expect(host.focused()!.label).toBe("Slide 2 of 3, selected");
  // One ring at a time: the focused current thumbnail shows the focus ring alone, the others none.
  const thumbs = () => [...root.walk()].filter((n) => /^Slide \d/.test(String(n.props.label)));
  const ring = (i: number) => thumbs()[i]!.get("border") as { width: number; color: string };
  expect(ring(1)).toMatchObject({ width: darkTheme.focus.ringWidth, color: darkTheme.colors.ring });
  expect(ring(0).width).toBe(0);
  expect(ring(2).width).toBe(0);
  host.key("up");
  expect(host.focused()!.label).toBe("Watch now");
  // Without the focus, the current one is ringed in the accent, as tight to its picture.
  expect(ring(1)).toMatchObject({ width: darkTheme.focus.ringWidth, color: "#f5a524ff" });
  expect(ring(0).width).toBe(0);
  // The dots: the current one is the long pill.
  const dots = [...root.walk()].filter((n) => n.props.height === 8 && n.props.radius === 4);
  expect(dots.map((n) => n.props.width)).toEqual([8, 24, 8]);
  // Out of the banner, it turns by itself.
  host.setFocused(outside as never);
  host.advance(16);
  vi.advanceTimersByTime(5100);
  host.advance(16);
  expect(index()).toBe(2);
  vi.advanceTimersByTime(5100);
  host.advance(16);
  expect(index()).toBe(0);
  vi.useRealTimers();
});

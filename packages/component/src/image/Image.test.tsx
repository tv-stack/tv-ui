import { expect, test } from "vitest";
import { mount } from "@tv-ui/adapter-test";
import { darkTheme } from "../theme";
import { Image } from "./Image";

test("skeleton-colored placeholder, theme corners and fade-in; an icon and the alt text when it fails", async () => {
  const { root, host } = await mount(() => <Image src="poster.jpg" alt="The Expanse poster" width={320} height={180} />);
  expect(root.get("color")).toBe(darkTheme.colors.secondary);
  const image = host.images[0]!;
  expect(image.props.radius).toBe(darkTheme.radius.md);
  expect(image.props.transition).toEqual({ alpha: { duration: darkTheme.motion.duration, easing: darkTheme.motion.easing } });
  image.fail();
  expect(root.find((n) => n.text === "The Expanse poster")).toBeDefined();
  // The fallback icon is an image too.
  expect(host.images.some((n) => n.props.svg)).toBe(true);
});

test("showFallback={false}, and a radius of its own", async () => {
  const { root, host } = await mount(() => <Image src="x.jpg" width={320} height={180} radius={0} showFallback={false} />);
  host.images[0]!.fail();
  expect(root.find((n) => n.kind === "text")).toBeUndefined();
  const { host: h2 } = await mount(() => <Image src="x.jpg" width={100} height={100} radius={0} />);
  expect(h2.images[0]!.props.radius).toBe(0);
});

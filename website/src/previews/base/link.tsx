// Live versions of the examples on docs/base/link.
import { createSignal } from "solid-js";
import { Box, Link, LinkProvider, List, Text } from "@tv-ui/base";
import { linkMenu } from "@tv-ui/base/link/menu";
import { LinkStatus } from "@tv-ui/base/link/status";
import { focusRing, noRing } from "@tv-ui/core";
import { useTheme } from "@tv-ui/component";
import { menuLook, usePalette } from "./look";

const docs = (path: string) => `${import.meta.env.BASE_URL.replace(/\/?$/, "/")}${path}`;

// A link's look: no fill, the theme's focus ring outside it (never a scale).
const useLinkStyle = () => {
  const theme = useTheme();
  return {
    height: 56,
    padding: [0, 12],
    radius: 8,
    direction: "row",
    align: "center",
    alpha: 1,
    border: noRing(theme),
    $focus: { border: focusRing(theme) },
    $disabled: { alpha: 0.4 },
  } as const;
};

/** Where a link inside the docs would go: shown, not followed, so the preview stays on the page. */
function Opened(props: { href: string }) {
  const p = usePalette();
  return (
    <Text fontSize={26} color={p.subtle}>
      {props.href ? `Opened ${props.href}` : "OK or a click opens a link"}
    </Text>
  );
}

export const usage = () => {
  const p = usePalette();
  const style = useLinkStyle();
  const [opened, setOpened] = createSignal("");
  return (
    <LinkProvider navigate={setOpened}>
      <Box direction="column" gap={24}>
        <List autofocus gap={24}>
          {(["Tag", "Menu", "List"] as const).map((name) => (
            <Link href={docs(`base/${name.toLowerCase()}`)} label={name} style={style}>
              <Text fontSize={30} color={p.text}>
                {name}
              </Text>
            </Link>
          ))}
        </List>
        <Opened href={opened()} />
      </Box>
    </LinkProvider>
  );
};

export const menu = () => {
  const p = usePalette();
  const style = useLinkStyle();
  const [opened, setOpened] = createSignal("");
  const [saved, setSaved] = createSignal(false);
  return (
    <LinkProvider navigate={setOpened}>
      <Box direction="column" gap={24}>
        <Link
          autofocus
          href={docs("base/menu")}
          label="Menu docs"
          style={style}
          menu={linkMenu({ look: menuLook(p), items: () => [{ label: saved() ? "Remove from My List" : "Add to My List", onSelect: () => setSaved((s) => !s) }] })}
        >
          <Text fontSize={30} color={p.text}>
            Menu docs
          </Text>
        </Link>
        <Opened href={opened()} />
        <Text fontSize={26} color={p.subtle}>
          {saved() ? "In My List" : "Right click, hold OK or press the Menu key"}
        </Text>
      </Box>
    </LinkProvider>
  );
};

export const status = () => {
  const p = usePalette();
  const style = useLinkStyle();
  return (
    <Box width={1920} height={1080}>
      <List autofocus gap={24} x={64} y={64}>
        {(["Tag", "Menu"] as const).map((name) => (
          <Link href={docs(`base/${name.toLowerCase()}`)} label={name} style={style} onPress={() => true}>
            <Text fontSize={30} color={p.text}>
              {name}
            </Text>
          </Link>
        ))}
      </List>
      <LinkStatus look={{ color: p.panel, textColor: p.text, border: { width: 2, color: p.line } }} />
    </Box>
  );
};

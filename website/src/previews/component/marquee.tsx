// Live versions of the examples on docs/component/marquee.
import { createSignal } from "solid-js";
import { Box, Focusable, List, Marquee, createMarqueeTrigger, focusFill, useFocusVisible, useTheme } from "@tv-ui/component";

/** A menu row whose title moves while it is focused or hovered; it takes the focus fill. */
function Row(props: { title: string }) {
  const theme = useTheme();
  const visible = useFocusVisible();
  const [focused, setFocused] = createSignal(false);
  const trigger = createMarqueeTrigger({ onFocusChange: setFocused });
  return (
    <Focusable
      label={props.title}
      width={460}
      height={72}
      padding={[0, 20]}
      direction="row"
      align="center"
      style={{ color: theme.colors.muted, radius: theme.radius.md, $focus: { color: focusFill(theme).fill } }}
      {...trigger.focusable}
    >
      <Marquee size="md" width={420} color={focused() && visible() ? focusFill(theme).ink : theme.colors.foreground} active={trigger.active()}>
        {props.title}
      </Marquee>
    </Focusable>
  );
}

export const usage = () => (
  <List orientation="vertical" gap={20} autofocus>
    <Row title="The Hunger Games: Sunrise on the Reaping" />
    <Row title="Northern Line" />
    <Row title="Salt and Cedar: The Complete Second Season, Remastered" />
  </List>
);

export const sizes = () => (
  <Box direction="column" gap={28}>
    <Marquee size="sm" width={360}>
      Small: The Glass Orchard, A Story in Four Seasons
    </Marquee>
    <Marquee size="md" width={360}>
      Medium: The Glass Orchard, A Story in Four Seasons
    </Marquee>
    <Marquee size="lg" width={360}>
      Large: The Glass Orchard, A Story in Four Seasons
    </Marquee>
  </Box>
);

export const timing = () => (
  <Box direction="column" gap={28}>
    <Marquee width={420}>Gap loop: a copy follows the title round</Marquee>
    <Marquee width={420} loop="reset" pause={1000}>
      Reset loop: rests at the end, then shows the start again
    </Marquee>
    <Marquee width={420} speed={120} delay={300}>
      Faster, shorter delay: 120 pixels a second after 0.3 s
    </Marquee>
  </Box>
);

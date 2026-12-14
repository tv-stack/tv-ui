// Live versions of the examples on docs/base/marquee.
import { Box, Focusable, List, Marquee, createMarqueeTrigger } from "@tv-ui/base";
import { useLook, usePalette } from "./look";

/** A focusable row whose title moves while it is focused or hovered. */
function Row(props: { title: string }) {
  const p = usePalette();
  const trigger = createMarqueeTrigger();
  return (
    <Focusable label={props.title} style={useLook(p)} width={460} height={72} {...trigger.focusable}>
      <Marquee fontSize={30} lineHeight={40} color={p.text} width={420} active={trigger.active()}>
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

export const options = () => {
  const p = usePalette();
  const line = { fontSize: 30, lineHeight: 40, color: p.text, width: 420 } as const;
  const title = "The Glass Orchard: A Story in Four Seasons";
  return (
    <Box direction="column" gap={28}>
      <Marquee {...line}>{title}</Marquee>
      <Marquee {...line} loop="reset" pause={1000}>
        {title}
      </Marquee>
      <Marquee {...line} speed={120} delay={300} gap={120}>
        {title}
      </Marquee>
      <Marquee {...line} active={false}>
        {title}
      </Marquee>
    </Box>
  );
};

import { createSignal, onCleanup } from "solid-js";
import { withAlpha } from "@tv-ui/core";
import { Box, Button, Text, useTheme } from "@tv-ui/component";
import { Artwork } from "@tv-ui/block/card";
import { PlayerControls } from "@tv-ui/block/player-controls";
import { pointerSeek } from "@tv-ui/block/player-controls/pointer-seek";
import { byId, history } from "../data";
import { back } from "../router";
import { subtitles, setSubtitles } from "../state";
import { inset, stage } from "../layout";

/**
 * The player. The "video" is a placeholder: the title's backdrop, slowly zooming, under a clock that
 * advances while playing. The controls hide after three seconds without a key; any key, or moving the
 * mouse, shows them. With the mouse, the timeline seeks by click and drag (the opt-in pointerSeek).
 */
export function Player(props: { id: string; episodeId?: string }) {
  const theme = useTheme();
  const title = byId(props.id);
  const episode = title?.seasons?.flatMap((s) => s.episodes.map((e) => ({ ...e, season: s.id }))).find((e) => String(e.id) === props.episodeId);
  const trailer = props.episodeId === "trailer";
  const duration = trailer ? 150 : episode ? 42 * 60 : (title?.runtime ?? 100) * 60;
  const started = history.find((h) => h.titleId === props.id && (!props.episodeId || h.episodeId === props.episodeId));
  const [position, setPosition] = createSignal(Math.round(duration * (started?.progress ?? 0)));
  const [playing, setPlaying] = createSignal(true);
  const [shown, setShown] = createSignal(true);
  const [zoom, setZoom] = createSignal(false);
  let hideAt = Date.now() + 3000;
  const activity = () => {
    hideAt = Date.now() + 3000;
    setShown(true);
  };
  const tick = setInterval(() => {
    if (playing()) setPosition((p) => Math.min(duration, p + 1));
    if (playing() && Date.now() > hideAt) setShown(false);
    setZoom((z) => !z);
  }, 1000);
  // Moving the mouse shows the controls, as a key does.
  addEventListener("mousemove", activity, { passive: true });
  onCleanup(() => {
    clearInterval(tick);
    removeEventListener("mousemove", activity);
  });
  const subtitle = trailer ? "Trailer" : episode ? `S${episode.season} · E${episode.number} · ${episode.title}` : undefined;
  return (
    <Box width={stage.width} height={stage.height} color="#000000ff" clip>
      <Box width={stage.width} height={stage.height} scale={zoom() ? 1.06 : 1} transition={{ scale: { duration: 8000, easing: "linear" } }}>
        <Artwork src={title?.backdrop} width={stage.width} height={stage.height} radius={0} color={theme.colors.surface} />
      </Box>
      <Box x={inset} y={140} alpha={shown() ? 0 : 0.8} transition={{ alpha: { duration: theme.motion.duration } }}>
        <Text fontFamily={theme.typography.fontFamily} fontSize={theme.typography.sm.fontSize} color={withAlpha(theme.colors.foreground, 0.8)}>
          Placeholder video
        </Text>
      </Box>
      <PlayerControls
        title={title?.title ?? "Unknown title"}
        subtitle={subtitle}
        playing={playing()}
        position={position()}
        duration={duration}
        visible={shown()}
        onActivity={activity}
        onPlayPause={() => {
          activity();
          setPlaying((p) => !p);
        }}
        onSeek={(t) => {
          activity();
          setPosition(t);
        }}
        onBack={back}
        timelineExtensions={[pointerSeek()]}
        actions={
          <Button variant="ghost" label={`Subtitles ${subtitles() ? "on" : "off"}`} onPress={() => (activity(), setSubtitles((s) => !s))}>
            {subtitles() ? "Subtitles on" : "Subtitles off"}
          </Button>
        }
      />
    </Box>
  );
}

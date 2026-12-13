import { Box, useTheme } from "@tv-ui/component";
import { EmptyState, ErrorState } from "@tv-ui/block/states";
import { back, showSection } from "../router";
import { stage } from "../layout";

/** The empty and error screens, reached from Settings. */
export function Message(props: { kind: "downloads" | "offline" }) {
  const theme = useTheme();
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background} direction="row" justify="center" align="center">
      {props.kind === "downloads" ? (
        <EmptyState
          title="No downloads yet"
          message="Titles you download to watch offline will show up here."
          actionLabel="Browse movies"
          onAction={() => showSection("movies")}
        />
      ) : (
        <ErrorState message="We could not reach the service. Check your connection and try again." code="Error 1042" onRetry={back} retryLabel="Try again" onBack={back} />
      )}
    </Box>
  );
}

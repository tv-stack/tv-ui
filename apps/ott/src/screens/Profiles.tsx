import { Box, useTheme } from "@tv-ui/component";
import { ProfilePicker } from "@tv-ui/block/profile-picker";
import { profiles } from "../data";
import { paths, reset } from "../router";
import { profileId, setProfileId } from "../state";
import { stage } from "../layout";

export function Profiles() {
  const theme = useTheme();
  return (
    <Box width={stage.width} height={stage.height} color={theme.colors.background}>
      <ProfilePicker
        profiles={profiles}
        selected={profileId()}
        onSelect={(p) => {
          setProfileId(String(p.id));
          reset(paths.home);
        }}
        onAdd={() => {}}
      />
    </Box>
  );
}

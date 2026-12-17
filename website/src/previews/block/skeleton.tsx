// Live versions of the examples on docs/block/skeleton.
import { HeroSkeleton, RailSkeleton } from "@tv-ui/block/skeleton";

export const rail = () => <RailSkeleton width={1600} title="Popular" />;

export const hero = () => <HeroSkeleton width={1600} height={600} lines={3} actions={[168, 140]} />;

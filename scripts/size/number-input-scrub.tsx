// vs: number-input
// The styled NumberInput with opt-in horizontal drag-to-scrub (`@tv-ui/component/number-input/scrub`).
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Input, NumberInput } from "@tv-ui/component";
import { numberScrub } from "@tv-ui/component/number-input/scrub";

createRenderer().render(() => (
  <>
    <Input label="Name" />
    <NumberInput label="Opacity" defaultValue={50} min={0} max={100} scrub={numberScrub()} />
  </>
));

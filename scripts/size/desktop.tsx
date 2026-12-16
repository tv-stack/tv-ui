// vs: plain-component
// The plain app with the adapter's opt-in desktop extension (`@tv-ui/adapter-solidtv/desktop`: a held
// cursor, the input method beside the caret, global key scopes, hover scopes): what it adds, with the
// focus scope it brings.
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { desktop } from "@tv-ui/adapter-solidtv/desktop";
import { Input } from "@tv-ui/component";

createRendererWith([desktop]).render(() => <Input label="Name" />);

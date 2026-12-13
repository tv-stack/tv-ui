// The search block with the opt-in keyboard and the Vietnamese layout: the Keyboard joins the block.
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { symbolsLayout, symbolsMoreLayout } from "@tv-ui/component";
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
import { SearchPanel } from "@tv-ui/block/search";
import { searchKeyboard } from "@tv-ui/block/search/keyboard";

createRenderer().render(() => (
  <SearchPanel query="" onQueryChange={() => {}} results={[]} keyboard={searchKeyboard([vietnameseLayout, symbolsLayout, symbolsMoreLayout])} />
));

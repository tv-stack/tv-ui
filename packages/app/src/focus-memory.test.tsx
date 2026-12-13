import { expect, test } from "vitest";
import { createSignal, flush, Show } from "solid-js";
import { mount } from "@tv-ui/adapter-test";
import { Box, Focusable, List, type HostNode } from "@tv-ui/base";
import { forgetFocus, useFocusMemory } from "./focus-memory";

const tick = async () => {
  for (let i = 0; i < 3; i++) {
    await Promise.resolve();
    flush();
  }
};

function Screen(props: { name: string }) {
  return (
    <List orientation="vertical" width={800} height={600}>
      {[0, 1, 2].map((row) => (
        <List width={800} height={100}>
          {[0, 1, 2, 3].map((i) => (
            <Focusable label={`${props.name} ${row}.${i}`} width={100} height={100} autofocus={row === 0 && i === 0} />
          ))}
        </List>
      ))}
    </List>
  );
}

function setup() {
  const [entry, setEntry] = createSignal("a");
  let frame: HostNode | undefined;
  function App() {
    useFocusMemory(() => frame, entry);
    return (
      <Box width={800} height={600} ref={(n: HostNode) => (frame = n)}>
        <Show when={entry()} keyed>
          {(name) => <Screen name={name} />}
        </Show>
      </Box>
    );
  }
  return { App, setEntry };
}

test("a screen shown again gets its focus back; a screen opened anew starts at its autofocus", async () => {
  const { App, setEntry } = setup();
  const { host } = await mount(() => <App />);
  await tick();
  expect(host.focused()?.label).toBe("a 0.0");
  host.key("down");
  host.key("down");
  host.key("right");
  host.key("right");
  expect(host.focused()?.label).toBe("a 2.2");
  setEntry("b");
  await tick();
  expect(host.focused()?.label).toBe("b 0.0");
  host.key("right");
  setEntry("a");
  await tick();
  expect(host.focused()?.label).toBe("a 2.2");
  forgetFocus("b");
  setEntry("b");
  await tick();
  expect(host.focused()?.label).toBe("b 0.0");
});

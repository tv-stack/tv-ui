/** @jsxImportSource react */
// A row of cards with @tv-ui/react (experimental), React and its reconciler left out: what the binding
// itself costs (its host, its nodes, the core's list math).
import { createRenderer } from "@tv-stack/renderer";
import { Focusable, List, Text, createRoot } from "@tv-ui/react";

createRoot(createRenderer({ target: document.body })).render(
  <List gap={24}>
    <Focusable label="One" autofocus>
      <Text>One</Text>
    </Focusable>
    <Focusable label="Two">
      <Text>Two</Text>
    </Focusable>
  </List>,
);

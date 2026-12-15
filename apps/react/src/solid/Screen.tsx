/** @jsxImportSource @tv-ui/base */
// The same screen in Solid, on @tv-ui/adapter-tvstack: the kit's host components, no extension.
import { For, Show, createSignal, type Accessor } from "solid-js";
import { Box, Focusable, List, Text } from "@tv-ui/base";
import { ART, BACKGROUND, CARD, GAP, HEADER, HEADING, INSET, LABEL, ROW_GAP, SKELETON, STAGE, cardNear, cardStyle, rowNear, rows, windowed, type Item, type RowData } from "../screen";

function Card(props: { item: Item; onFocus?: (item: Item) => void }) {
  return (
    <Focusable {...CARD} radius={12} style={cardStyle} label={props.item.title} onFocusChange={(on: boolean) => on && props.onFocus?.(props.item)}>
      <Box {...ART} radius={8} color={SKELETON} />
      <Box {...ART} radius={8} {...({ src: props.item.image } as object)} />
      <Text {...LABEL}>{props.item.title}</Text>
    </Focusable>
  );
}

function Row(props: { row: RowData; near: boolean; onFocus?: (item: Item) => void }) {
  const [selected, setSelected] = createSignal(0);
  return (
    <Box x={INSET} direction="column" gap={16}>
      <Text {...HEADING}>{props.row.title}</Text>
      <List width={STAGE.width - INSET} height={CARD.height} gap={GAP} onSelectedChange={windowed ? (i: number) => void setSelected(i) : undefined}>
        <For each={props.row.items}>
          {(item, i: Accessor<number>) => (
            // A slot of the card's size, so the row is as long with or without its cards.
            <Box {...CARD}>
              <Show when={!windowed || (props.near && cardNear(i(), selected()))}>
                <Card item={item} onFocus={props.onFocus} />
              </Show>
            </Box>
          )}
        </For>
      </List>
    </Box>
  );
}

function Page(props: { onFocus?: (item: Item) => void }) {
  const [selected, setSelected] = createSignal(0);
  return (
    <Box y={HEADER} width={STAGE.width} height={STAGE.height - HEADER} clip>
      <List orientation="vertical" width={STAGE.width} gap={ROW_GAP} padding={[0, 0, INSET, 0]} onSelectedChange={windowed ? (i: number) => void setSelected(i) : undefined}>
        <For each={rows}>{(row, i: Accessor<number>) => <Row row={row} near={rowNear(i(), selected())} onFocus={props.onFocus} />}</For>
      </List>
    </Box>
  );
}

export function Screen() {
  const [item, setItem] = createSignal<Item>();
  return (
    <Box {...STAGE} color={BACKGROUND}>
      <Text {...HEADING} x={INSET} y={34}>
        {windowed ? (item()?.title ?? "") : "Every card made"}
      </Text>
      <Page onFocus={windowed ? (next) => void setItem(next) : undefined} />
    </Box>
  );
}

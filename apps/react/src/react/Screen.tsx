/** @jsxImportSource react */
// The screen in React, on @tv-ui/react.
import { memo, useCallback, useEffect, useState } from "react";
import { Box, Focusable, List, Text } from "@tv-ui/react";
import { ART, BACKGROUND, CARD, GAP, HEADER, HEADING, INSET, LABEL, ROW_GAP, SKELETON, STAGE, cardNear, cardStyle, rowNear, rows, windowed, type Item, type RowData } from "../screen";

const Card = memo(function Card({ item, onFocus }: { item: Item; onFocus?: (item: Item) => void }) {
  return (
    <Focusable {...CARD} radius={12} style={cardStyle} label={item.title} onFocusChange={onFocus && ((on) => on && onFocus(item))}>
      <Box {...ART} radius={8} color={SKELETON} />
      <Box {...ART} radius={8} src={item.image} />
      <Text {...LABEL}>{item.title}</Text>
    </Focusable>
  );
});

const Row = memo(function Row({ row, near, onFocus }: { row: RowData; near: boolean; onFocus?: (item: Item) => void }) {
  const [selected, setSelected] = useState(0);
  return (
    <Box x={INSET} direction="column" gap={16}>
      <Text {...HEADING}>{row.title}</Text>
      <List width={STAGE.width - INSET} height={CARD.height} gap={GAP} onSelectedChange={windowed ? setSelected : undefined}>
        {row.items.map((item, i) => (
          // A slot of the card's size, so the row is as long with or without its cards.
          <Box key={item.id} {...CARD}>
            {(!windowed || (near && cardNear(i, selected))) && <Card item={item} onFocus={onFocus} />}
          </Box>
        ))}
      </List>
    </Box>
  );
});

const Page = memo(function Page({ onFocus }: { onFocus?: (item: Item) => void }) {
  const [selected, setSelected] = useState(0);
  return (
    <Box y={HEADER} width={STAGE.width} height={STAGE.height - HEADER} clip>
      <List orientation="vertical" width={STAGE.width} gap={ROW_GAP} padding={[0, 0, INSET, 0]} onSelectedChange={windowed ? setSelected : undefined}>
        {rows.map((row, i) => (
          <Row key={row.id} row={row} near={rowNear(i, selected)} onFocus={onFocus} />
        ))}
      </List>
    </Box>
  );
});

export function Screen({ onReady }: { onReady?: () => void }) {
  const [item, setItem] = useState<Item>();
  const onFocus = useCallback((next: Item) => setItem(next), []);
  useEffect(() => onReady?.(), [onReady]);
  return (
    <Box {...STAGE} color={BACKGROUND}>
      <Text {...HEADING} x={INSET} y={34}>
        {windowed ? (item?.title ?? "") : "Every card made"}
      </Text>
      <Page onFocus={windowed ? onFocus : undefined} />
    </Box>
  );
}

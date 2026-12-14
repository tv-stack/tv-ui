---
title: SearchPanel
description: "Một màn hình tìm kiếm: ô truy vấn, bàn phím ảo và lưới kết quả."
group: Block
order: 51
---

`SearchPanel` là cả một màn hình tìm kiếm: truy vấn trong một ô phía trên [OnScreenKeyboard](/blocks/keyboard), và kết quả trong một [CardGrid](/blocks/grid) bên cạnh. App giữ truy vấn và kết quả, nên có thể tìm tại chỗ hoặc gọi một dịch vụ, và debounce tùy ý.

## Import

```tsx
import { SearchPanel } from "@tv-ui/block/search";
```

## Cách dùng

<tv-preview name="block/search/usage"></tv-preview>

```tsx
const [query, setQuery] = createSignal("");
const results = createMemo(() =>
  catalog.filter((t) => t.title.toLowerCase().includes(query())),
);

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  onSelect={(item) => navigate(`/title/${item.id}`)}
/>;
```

Khi chưa có truy vấn, hãy đưa vào `results` thứ gì đó hữu ích (các phim phổ biến): tiêu đề khi đó là "Popular".

## Bố cục bàn phím

Mặc định bàn phím là a đến z và 0 đến 9, sáu phím một hàng, cùng Space, Delete và Clear. Để gõ bằng các bố cục của [Keyboard](/components/keyboard), đưa vào `keyboard` một `searchKeyboard(layouts)` từ `@tv-ui/block/search/keyboard`: bố cục đầu tiên hiện ra, và các phím bố cục của nó (`?123`, `ABC`) chuyển qua lại giữa chúng. App tiếng Việt truyền `vietnameseLayout`: gõ một từ rồi gõ dấu của nó (`v`, `i`, `ê`, `t`, rồi phím nặng cho ra `việt`).

```tsx
import { symbolsLayout, symbolsMoreLayout } from "@tv-ui/component";
import { vietnameseLayout } from "@tv-ui/component/keyboard/layouts";
import { SearchPanel } from "@tv-ui/block/search";
import { searchKeyboard } from "@tv-ui/block/search/keyboard";

<SearchPanel
  query={query()}
  onQueryChange={setQuery}
  results={results()}
  keyboard={searchKeyboard([
    vietnameseLayout,
    symbolsLayout,
    symbolsMoreLayout,
  ])}
/>;
```

Cả hai đều là tùy chọn: app giữ bàn phím mặc định không mang theo Keyboard lẫn bố cục nào. Bàn phím rộng bằng hàng dài nhất của các bố cục, phím có cùng cỡ với bàn phím mặc định, và kết quả lấy phần bề rộng còn lại. Back gọi `onBack` và bàn phím thật vẫn gõ được, như ở bàn phím mặc định.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `query` | `string` | bắt buộc | Chữ đã gõ tới giờ. |
| `onQueryChange` | `(query: string) => void` | bắt buộc | Bàn phím đã đổi truy vấn. |
| `results` | `readonly T[]` (`T extends CardItem`) | bắt buộc | |
| `onSelect` | `(item: T, index: number) => void` | | Enter trên một kết quả. |
| `placeholder` | `string` | `"Search titles"` | Hiện khi truy vấn còn trống. |
| `resultsTitle` | `string` | `Results for "…"` hoặc `"Popular"` | Tiêu đề phía trên kết quả. |
| `empty` | `Element` | một dòng "No results" | Hiện khi không có kết quả. |
| `keyboard` | `SearchKeyboard` | a đến z, 0 đến 9 | Một bàn phím khác: `searchKeyboard(layouts)` từ `@tv-ui/block/search/keyboard`, gõ bằng các bố cục của [Keyboard](/components/keyboard). Chỉ đọc một lần. |
| `onBack` | `() => void` | | Back hoặc Escape trên bàn phím. |
| `variant` | `"poster" \| "landscape"` | `"poster"` | Hình dạng thẻ kết quả. |
| `columns` | `number` | `4` | Số kết quả mỗi hàng. |
| `cardWidth` | `number` | `200` hoặc `320` | |
| `showText` | `boolean` | `true` | Tên phim dưới thẻ kết quả. |
| `titleMarquee` | `TitleMarquee` | không có | Cho tên phim dài hơn thẻ chạy ngang khi thẻ được focus hoặc hover: `titleMarquee()` từ `@tv-ui/block/card/marquee`, xem [Card](/blocks/card#title-marquee). |
| `autofocus` | `boolean` | `true` | Bàn phím nhận focus khi gắn vào. |
| `width` | `number` | bề rộng stage trừ 128 | `useViewport()` trừ `spacing.xl` của theme ở mỗi bên: 1792 trên TV. |
| `height` | `number` | `952` | |
| `scrollBar` | `ScrollBarFeature` | thanh mặc định của app | Một thanh cuộn dọc mép phải của kết quả, cho con trỏ và ngón tay: `scrollBar()` từ [`@tv-ui/component/scroll-bar`](/components/scroll-bar). Không có nó thì dùng thanh mặc định của [`ScrollBarProvider`](/components/scroll-bar) gần nhất; không có cả hai thì không có thanh. |

## Trạng thái

- **Truy vấn trống**: placeholder màu `colors.mutedForeground`.
- **Đang gõ**: truy vấn kèm caret.
- **Không có kết quả**: `empty`, hoặc "No results for "…"".

## Focus và phím remote

- Bàn phím nhận focus đầu tiên ([phím](/blocks/keyboard#focus-and-remote-keys)).
- **Right** từ cột cuối của bàn phím sang kết quả; **Left** từ cột đầu của kết quả quay lại.
- Trong kết quả, [phím của lưới](/blocks/grid#focus-and-remote-keys) áp dụng; **Enter** gọi `onSelect`.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, các phím và thẻ kết quả nhận con trỏ: hover đánh dấu một phím hay thẻ, một cú click cho nó focus rồi gõ hoặc gọi `onSelect`. Có thanh cuộn (của riêng nó hoặc mặc định của app) thì kết quả cuộn bằng bánh xe, thanh cuộn, kéo và vuốt mà không dời focus. Kết quả lấp đầy bề rộng của chúng: khoảng sau cột cuối bằng khoảng lưới chừa trước cột đầu.

## Trợ năng

Phím và kết quả tự đọc tên. Đọc số kết quả sau một lần tìm bằng [`useAnnounce`](/base/host) khi có ích.

## Theme tokens

`colors.surface` và `border` (ô truy vấn), `foreground`, `mutedForeground`; `typography.lg` (truy vấn), `md`; `spacing.sm`, `md`, `xl`; `radius.md`; cùng các token của [bàn phím](/blocks/keyboard#theme-tokens) và [lưới](/blocks/grid#theme-tokens).

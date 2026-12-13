---
title: "Adapter @tv-stack/renderer"
description: Chạy tv-ui trên @tv-stack/renderer, renderer WebGL1 dạng cây node giữ sẵn cho ứng dụng TV, bằng @tv-ui/adapter-tvstack.
group: Guide
order: 2.5
---

`@tv-ui/adapter-tvstack` chạy mọi component của tv-ui trên [@tv-stack/renderer](https://github.com/tv-stack/stack/tree/main/packages/renderer): một cây node giữ sẵn, vẽ bằng WebGL1 khi có thay đổi, có hàng và cột, chữ vẽ bằng Canvas2D và atlas ảnh. Component giữ nguyên props và hành vi; chỉ cách vẽ thay đổi. Adapter vượt qua cùng [bộ kiểm thử tương thích](/docs/adapters#viết-một-adapter) với `@tv-ui/adapter-solidtv`, trừ một bài mà renderer không vẽ được (xoay).

![Ứng dụng ví dụ trên @tv-stack/renderer: thanh điều hướng, hero với các nút và một hàng poster](/images/adapter-tvstack/1-home.jpg)

## Cài đặt

Kit chỉ cần `solid-js`, như với mọi adapter:

```bash
pnpm add @tv-ui/component solid-js
```

`@tv-stack/renderer` chưa có trên npm. Trong repository này nó đến từ repository [tv-stack/stack](https://github.com/tv-stack/stack) dưới dạng git submodule (`vendor/stack`, ghim vào một commit); hai package `renderer` và `focus` của nó là package của workspace, được `pnpm build` build cùng phần còn lại. Clone bằng `git clone --recurse-submodules`, hoặc chạy `git submodule update --init` trong bản clone đã có. Ứng dụng ngoài repository này liên kết một bản checkout của tv-stack/stack theo cùng cách: thêm `packages/renderer` và `packages/focus` của nó vào pnpm workspace của ứng dụng, rồi

```bash
pnpm add @tv-ui/adapter-tvstack @tv-stack/renderer@workspace:* @solidjs/universal
```

## Thiết lập

`render` của adapter tạo adapter cho một renderer, mount ứng dụng dưới `HostProvider`, và gửi phím của document (cả phím Back của remote, dưới tên `"Back"`) tới component đang có focus:

```tsx
import { createRenderer } from "@tv-stack/renderer";
import { render } from "@tv-ui/adapter-tvstack";
import { Button, darkTheme, usePointer } from "@tv-ui/component";

// Canvas2D vẽ chữ: nạp font của theme dưới dạng web font trước.
const font = new FontFace(
  darkTheme.typography.fontFamily,
  "url(/fonts/Roboto-Regular.woff)",
);
document.fonts.add(await font.load());

const renderer = createRenderer({ target: document.body });

function App() {
  usePointer();
  return (
    <Button autofocus onPress={() => console.log("Play")}>
      Play
    </Button>
  );
}

const app = render(() => <App />, renderer);
// app.dispose() gỡ ứng dụng và trình nghe phím.
```

Biên dịch JSX của ứng dụng cho kit, như với mọi adapter (chế độ universal của Solid, `@tv-ui/base/jsx-runtime`). Adapter tự tạo node của renderer và điền nội dung qua `@tv-stack/renderer/solid`; ứng dụng không cần viết `<view>` nào.

`render` nhận tùy chọn ở tham số thứ ba:

| Tùy chọn | Mặc định | Tác dụng |
| --- | --- | --- |
| `fontFamily`, `fontSize` | `sans-serif`, 30 | Font của `Text` không ghi font, và của `measureText`. |
| `announcer` | `false` | Đọc thông báo `announce` và nhãn khi có focus bằng speech synthesis của trình duyệt. |
| `animate` | `true` | Tạo chuyển động cho `transition` và việc cuộn danh sách bằng `@tv-stack/renderer/animation`; chế độ giảm chuyển động sẽ tắt nó. |
| `scrollDuration` | 250 | Thời gian (mili giây) một danh sách cuộn tới phần tử con đang có focus. |

`tvstack(renderer, options)` chỉ tạo adapter, để dùng với `<HostProvider adapter={…}>`; hàm `keyDown(event)` của nó nhận phím.

## Adapter cung cấp gì

- `Box`, `Text`, `Focusable`, `List`, `VirtualList`, `Image`, `Overlay` và `FocusScope`: mọi host component của hợp đồng, với bộ từ vựng chung được ánh xạ sang thuộc tính node của renderer. Style theo trạng thái (`$focus`, `$hover`, `$pressed`, `$disabled`) được tính ở đây, và khi rời một trạng thái thì giao diện gốc trở lại.
- Focus đúng như kit định nghĩa: danh sách di chuyển theo trục của nó, bỏ qua phần tử bị vô hiệu hóa và `wrap`; focus được đặt sâu bên trong một danh sách sẽ chọn phần tử con chứa nó; focus scope nhận các phím còn lại và giữ phím mũi tên khi có `trap`; nội dung của overlay là điểm dừng. Danh sách cuộn nội dung của nó (một translate layer, di chuyển trên GPU) tới phần tử con có focus: `auto` và `always` đặt nó vào chỗ phần tử đầu tiên bắt đầu, `edge` di chuyển ít nhất có thể, `none` không bao giờ di chuyển; danh sách có các phần tử con kết thúc trước mép cuối của stage (hoặc của box cha có cắt) thì không cuộn; danh sách vượt quá mép đó, khi cuộn tới cuối, chừa sau phần tử cuối đúng khoảng lề ở đầu (không chừa gì ở mép cuối của box cha có cắt).
- Con trỏ (`usePointer`), qua pointer event của canvas: hover đặt `$hover` và gọi `onHover` mà không chuyển focus, click hoặc chạm sẽ focus và bấm, `onPointerDown` nhận một lần nhấn cùng các lần di chuyển và lần thả của nó, click chuột phải tới `onContextMenu`, và lần nhấn bên ngoài overlay được báo lại.
- `measureText`, `openTextInput` (một input DOM ẩn, như với `@tv-ui/adapter-solidtv`), `viewport`, `activeNode`, `hasFocusable`, `bounds`, `clipboard` (văn bản), `frames` (ticker của renderer) và `reducedMotion`.

## Khác biệt với @tv-ui/adapter-solidtv

| | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-tvstack` |
| --- | --- | --- |
| Thiết lập | `createRenderer()` / `createRendererWith([...])` | `render(app, createRenderer())` |
| Focus | focus manager của @solidtv/solid | của chính adapter, trên các node của renderer |
| Chữ | atlas MSDF hoặc Canvas | Canvas2D, cần nạp web font trước |
| Phần tùy chọn | mỗi phần một module (`overlay`, `scroll`, `reveal`, …) | có sẵn: overlay, focus scope, clipboard, frames; các phần khác ở dưới chưa có |
| `ref` | một `ElementNode` | một `Node` của @tv-stack/renderer |
| Props riêng của thư viện trên box của kit | của @solidtv/solid, qua declaration merging | không có, trừ vài props các block dùng (ở dưới) |

Các block truyền vài props của @solidtv/solid cho box thường: `src` và `onEvent` (`loaded`, `failed`) cho ảnh của card, và `forwardStates` trên card, để ảnh của nó vẽ vòng focus. Adapter hiểu ba props này, nên các block vẽ giống như trên `@tv-ui/adapter-solidtv`.

## Thiếu sót

Những gì `@tv-stack/renderer` chưa có, và adapter xử lý thế nào:

| Thiếu trong renderer | Trong adapter |
| --- | --- |
| Không xoay (chỉ dịch chuyển và phóng to đều) | `rotation` bị bỏ qua; bài kiểm thử tương ứng được bỏ qua. |
| Không có sự kiện ảnh tải xong hay lỗi | Trình duyệt tải ảnh thêm một lần (thường từ cache) để gọi `onLoad` với kích thước ảnh và `onError`. |
| Không có SVG (ảnh được giải mã thành bitmap) | Một SVG, ví dụ [Icon](/components/icon), được vẽ thành bitmap đúng kích thước box. |
| `color` của một node là màu nền dưới ảnh, không phải màu phủ (tint) | `color` của một ảnh chỉ phủ màu lên chính ảnh: ảnh được vẽ thành bitmap nhân với màu đó (mỗi màu một lần), nên một [Icon](/components/icon) có màu không còn vẽ ra một ô vuông. Ảnh khác nguồn (cross-origin) không có CORS thì không đọc lại được và giữ nguyên màu gốc. |
| Ảnh bị kéo giãn theo node | `contain` và `cover` được bố trí theo kích thước ảnh: chừa viền, hoặc cắt bớt. |
| Chỉ tạo chuyển động cho `x`, `y`, `scale` và `alpha` | Transition của `width`, `height`, `color` hoặc `rotation` nhảy thẳng tới giá trị mới. |
| Hàng hoặc cột đặt mọi phần tử con ở đầu theo trục ngang | Box giữ `x` của nó trong cột (và `y` trong hàng), như hợp đồng của kit. |
| Không có callback bố cục | `onLayout` được kiểm tra sau mỗi khung hình. |
| Vùng cắt là hình chữ nhật | Box bo góc cắt phần tử con theo góc vuông. |
| Không có hit-test, phím hay con trỏ | Tất cả nằm trong adapter: mô hình focus của kit, và hit-test trên khung của các node. |
| `./virtual` đặt phần tử theo kích thước cố định | `VirtualList` tạo mọi phần tử. |

Những gì `@tv-ui/adapter-tvstack` chưa cung cấp: `scroll` (thanh cuộn và con lăn chuột), `view` và `onScroll` (một [Card Grid](/blocks/grid) dài sẽ tạo mọi hàng), kéo để cuộn, cử chỉ của tiện ích touch, `nearestVisible`, `focusVisible` (giao diện focus vẫn hiện khi dùng con trỏ) và con trỏ chuột, và tệp khi dán. Component dùng chúng sẽ hoạt động mà không có chúng, như trên mọi adapter thiếu chúng.

## Chạy thử

`apps/tvstack` là một màn hình nhỏ gồm các block (thanh điều hướng, hero, hai hàng card, một dialog) trên adapter này, và một màn hình tìm kiếm ở `#search`:

```bash
pnpm build
pnpm --filter tvstack-example dev
```

Mở tại http://localhost:5175 (bảng tìm kiếm ở http://localhost:5175/#search). Phím mũi tên, Enter và Escape điều khiển; chuột hover và click được.

![Một hàng card đã cuộn tới card có focus](/images/adapter-tvstack/3-rail-scrolled.jpg)

![Một dialog: focus ở bên trong, và trở lại nút More info khi đóng](/images/adapter-tvstack/6-dialog.jpg)

![Bảng tìm kiếm: focus ở kết quả cuối của hàng đầu, hàng này đứng yên](/images/adapter-tvstack/9-search.jpg)

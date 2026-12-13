---
title: "Adapter @lightningjs/renderer"
description: Chạy tv-ui trên @lightningjs/renderer (WebGL và Canvas2D) bằng @tv-ui/adapter-lightning.
group: Guide
order: 2.6
---

`@tv-ui/adapter-lightning` chạy mọi component của tv-ui trên [@lightningjs/renderer](https://github.com/lightning-js/renderer) (v3): renderer đồ thị cảnh hỗ trợ cả WebGL và Canvas2D, chữ MSDF và Canvas, shader bo góc và viền tích hợp sẵn (gồm cả viền tiêu điểm bên ngoài), xoay, chuyển động, và texture ảnh với `contain`/`cover`, SVG và phủ màu. Component giữ nguyên props và hành vi; chỉ cách vẽ thay đổi. Adapter vượt qua toàn bộ [bộ kiểm thử tương thích](/docs/adapters#viết-một-adapter) (`test/conformance.tsx`) và bộ kiểm thử tính năng (`test/features.tsx`) mà không bỏ qua bài nào.

## Cài đặt

Kit chỉ cần `solid-js`, giống mọi adapter khác:

```bash
pnpm add @tv-ui/component solid-js
```

Sau đó cài adapter và `@lightningjs/renderer`:

```bash
pnpm add @tv-ui/adapter-lightning @lightningjs/renderer@^3.15.0 @solidjs/universal
```

## Thiết lập

`render` từ adapter tạo adapter cho một thực thể `RendererMain`, tự đăng ký các shader `Rounded`, `Border` và `RoundedWithBorder` của Lightning (khớp với chế độ WebGL hay Canvas2D của renderer), gắn ứng dụng trong `HostProvider`, và gửi các phím từ document (gồm cả phím Back của remote dưới tên `"Back"`) tới component đang có tiêu điểm:

```tsx
import { RendererMain } from "@lightningjs/renderer";
import { SdfTextRenderer, WebGlRenderer } from "@lightningjs/renderer/webgl";
import { render } from "@tv-ui/adapter-lightning";
import { Button, darkTheme, usePointer } from "@tv-ui/component";

const renderer = new RendererMain(
  {
    appWidth: 1920,
    appHeight: 1080,
    renderEngine: WebGlRenderer,
    fontEngines: [SdfTextRenderer],
  },
  document.body,
);

await renderer.stage.preloadFont("sdf", {
  fontFamily: darkTheme.typography.fontFamily,
  atlasUrl: "/fonts/Roboto-Regular.png",
  atlasDataUrl: "/fonts/Roboto-Regular.json",
});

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

Với ứng dụng dùng mặc định của `@tv-ui/app`, `startLightning` từ `@tv-ui/app/lightning` lo sẵn WebGL kèm phương án Canvas2D, tải trước phông MSDF/web font, kích thước stage, con trỏ và mọi tiện ích mặc định trong một lần gọi (xem [Ứng dụng mới](/docs/new-app)).

Biên dịch JSX của ứng dụng cho kit, giống mọi adapter (chế độ universal của Solid, `@tv-ui/base/jsx-runtime`). Adapter tự mang theo một lớp universal renderer Solid 2 mỏng (`@solidjs/universal`), bố cục flex một dòng và bộ máy tiêu điểm/con trỏ trên đồ thị node `INode` / `ITextNode` của Lightning; ứng dụng không viết `<view>` riêng.

`render` nhận tùy chọn ở tham số thứ ba:

| Tùy chọn | Mặc định | Việc nó làm |
| --- | --- | --- |
| `extensions` | không | Các tiện ích tùy chọn của adapter, mỗi cái một subpath (bên dưới). Ứng dụng chỉ mang theo những cái nó liệt kê. |
| `fontFamily`, `fontSize` | `sans-serif`, 30 | Phông của một `Text` không truyền phông, và của `measureText`. |
| `announcer` | `false` | Đọc các thông báo `announce` và nhãn có tiêu điểm qua tổng hợp giọng nói của trình duyệt. |
| `animate` | `true` | Tạo chuyển động cho `transition` và cuộn danh sách qua `node.animate()` của Lightning; giảm chuyển động sẽ tắt nó. |
| `scrollDuration` | 250 | Thời gian một danh sách cuộn tới mục có tiêu điểm, tính bằng mili giây. |

`lightning(renderer, options)` chỉ tạo adapter, để dùng với `<HostProvider adapter={…}>`; hàm `handleKey(event)` của nó nhận phím từ document.

## Tiện ích

Các phần tùy chọn của hợp đồng là tiện ích, mỗi cái một subpath, cùng tên và hành vi với `@tv-ui/adapter-solidtv` và `@tv-ui/adapter-tvstack`. Truyền những tiện ích ứng dụng dùng vào `render`:

```tsx
import { RendererMain } from "@lightningjs/renderer";
import { render } from "@tv-ui/adapter-lightning";
import { overlay } from "@tv-ui/adapter-lightning/overlay";
import { focusScope } from "@tv-ui/adapter-lightning/focus-scope";
import { scroll } from "@tv-ui/adapter-lightning/scroll";
import { dragScroll } from "@tv-ui/adapter-lightning/drag-scroll";
import { focusVisible } from "@tv-ui/adapter-lightning/focus-visible";

render(() => <App />, new RendererMain({}, document.body), {
  extensions: [overlay, focusScope, scroll, dragScroll, focusVisible],
});
```

Đặt đúng thứ tự như trên các adapter khác: `dragScroll`, `touch` và `nearestVisible` đứng sau `scroll`.

## So với @tv-ui/adapter-solidtv

`@tv-ui/adapter-lightning` vượt qua trọn vẹn [bộ kiểm thử tương thích](/docs/adapters#viết-một-adapter) (`test/conformance.tsx`, 51 bài) và bộ kiểm thử tính năng (`test/features.tsx`, 25 bài), không bỏ qua bài nào. `@tv-ui/adapter-solidtv` vượt qua cùng bộ kiểm thử tương thích và bỏ qua một bài tính năng (một nút có tiêu điểm bị gỡ khỏi màn hình thì `activeNode` thành null).

| Tính năng | `@tv-ui/adapter-solidtv` | `@tv-ui/adapter-lightning` |
| --- | --- | --- |
| Thiết lập | `createRenderer()` / `createRendererWith([...])` | `render(app, renderer, { extensions })` |
| Khởi động `@tv-ui/app` | `startSolidTV` (`@tv-ui/app/solidtv`) | `startLightning` (`@tv-ui/app/lightning`) |
| Lớp gắn Solid 2 | `@solidtv/solid` | Lớp `@solidjs/universal` mỏng ngay trong adapter |
| Bố cục | Bố cục flex của `@solidtv/solid` | Bố cục flex một dòng trong adapter (`row`/`column`, `gap`, `padding`, `justify`, `align`, `grow`) |
| Bộ máy tiêu điểm | Trình quản lý tiêu điểm của `@solidtv/solid` | Của riêng adapter, trên các node của Lightning |
| Chữ | Atlas MSDF hoặc Canvas | MSDF (`SdfTextRenderer`) hoặc Canvas (`CanvasTextRenderer`) |
| `Box`, `Text`, `Focusable`, `List` | Tích hợp sẵn | Tích hợp sẵn |
| `VirtualList` | Tích hợp sẵn: chỉ tạo các mục gần mục đang chọn | Tích hợp sẵn: chỉ tạo các mục gần mục đang chọn (cửa sổ đệm bằng padding) |
| Style theo trạng thái (`$focus`, `$hover`, `$pressed`, `$disabled`) | Tích hợp sẵn | Tích hợp sẵn |
| Viền tiêu điểm bên ngoài (`border.offset`) và `radius` | Tích hợp sẵn (shader `RoundedWithBorder` / `Border` với `align` 1 và `gap`) | Tích hợp sẵn (shader `RoundedWithBorder` / `Border` với `align: "outside"` và `gap`) |
| Chuyển động | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`, `rotation` | `x`, `y`, `width`, `height`, `color`, `alpha`, `scale`, `rotation` (`node.animate()` gốc) |
| `rotation` | Tích hợp sẵn | Tích hợp sẵn |
| `clip` | Cắt chữ nhật | Cắt chữ nhật (có `clipRadius` trên WebGL) |
| `focus(node, { instant })` | Tích hợp sẵn | Tích hợp sẵn |
| `parentNode`, `childNodes` | Tích hợp sẵn | Tích hợp sẵn |
| `onLayout` | Tích hợp sẵn | Tích hợp sẵn, chạy trước mỗi khung hình (`frameTick`) |
| Con trỏ: hover, click, chạm, `onPointerDown`, con trỏ chuột | Tích hợp sẵn (`usePointer`) | Tích hợp sẵn (`usePointer`) |
| Con lăn chuyển tiêu điểm (khi không có thanh cuộn) | Tích hợp sẵn | Tích hợp sẵn |
| `measureText`, `openTextInput` | Tích hợp sẵn | Tích hợp sẵn |
| `Image` (`fit`, phủ màu, sự kiện tải, SVG) | `@tv-ui/adapter-solidtv/image` | `@tv-ui/adapter-lightning/image` (`resizeMode`, `imageType: "svg"`, phủ `color`, `loaded`/`failed` gốc) |
| `Overlay`, `bounds`, `viewport` | `@tv-ui/adapter-solidtv/overlay` | `@tv-ui/adapter-lightning/overlay` |
| `FocusScope`, `activeNode`, `hasFocusable` | `@tv-ui/adapter-solidtv/focus-scope` | `@tv-ui/adapter-lightning/focus-scope` |
| `clipboard` | `@tv-ui/adapter-solidtv/clipboard` | `@tv-ui/adapter-lightning/clipboard` |
| Tệp khi dán | `@tv-ui/adapter-solidtv/paste-files` | `@tv-ui/adapter-lightning/paste-files` |
| `frames`, `reducedMotion` | `@tv-ui/adapter-solidtv/motion` | `@tv-ui/adapter-lightning/motion` |
| `onHover` | `@tv-ui/adapter-solidtv/hover` | `@tv-ui/adapter-lightning/hover` |
| `onContextMenu` | `@tv-ui/adapter-solidtv/right-click` | `@tv-ui/adapter-lightning/right-click` |
| Đưa tiêu điểm vào tầm nhìn, `view`, `onScroll` | `@tv-ui/adapter-solidtv/reveal` | `@tv-ui/adapter-lightning/reveal` |
| Thanh cuộn và con lăn (`scroll`) | `@tv-ui/adapter-solidtv/scroll` | `@tv-ui/adapter-lightning/scroll` |
| Kéo để cuộn | `@tv-ui/adapter-solidtv/drag-scroll` | `@tv-ui/adapter-lightning/drag-scroll` |
| Cảm ứng | `@tv-ui/adapter-solidtv/touch` | `@tv-ui/adapter-lightning/touch` |
| `nearestVisible` | `@tv-ui/adapter-solidtv/focus-entry` | `@tv-ui/adapter-lightning/focus-entry` |
| `focusVisible` | `@tv-ui/adapter-solidtv/focus-visible` | `@tv-ui/adapter-lightning/focus-visible` |
| `ref` | Một `ElementNode` | Một `INode` của `@lightningjs/renderer` |
| Props riêng của thư viện trên box của kit | Của `@solidtv/solid`, qua declaration merging | Không, trừ `src`, `textureOptions`, `onEvent` và `forwardStates` mà các block dùng |

## Chạy thử

Chạy ứng dụng OTT trên `@tv-ui/adapter-lightning` bằng lệnh:

```bash
pnpm --filter ott dev:lightning
```

Ứng dụng mở tại http://localhost:5174 trên WebGL (hoặc Canvas2D khi không có WebGL). Phím mũi tên, Enter và Escape điều hướng mọi màn hình, thẻ vẽ viền tiêu điểm bên ngoài mà không phóng to, con lăn chuột và kéo cuộn mọi danh sách, và Back trả tiêu điểm ngay đúng chỗ ở khung hình đầu tiên. Để build bản tĩnh cho Lightning, chạy `pnpm --filter ott build:lightning`.

---
title: Bắt đầu
description: Cài bộ kit và một adapter, rồi render màn hình đầu tiên.
group: Guide
order: 1
---

## Yêu cầu

Các package chỉ hỗ trợ ESM. Bộ kit (`@tv-ui/component`, `@tv-ui/base`, `@tv-ui/block`) khai báo một peer dependency là `solid-js` ^2.0.5, và không phụ thuộc vào thư viện giao diện TV nào. Để vẽ được cần một [adapter](/docs/adapters), adapter mang theo thư viện của riêng nó.

## Cài bộ kit có sẵn style

```sh
pnpm add @tv-ui/component solid-js
```

`@tv-ui/component` tự kéo theo `@tv-ui/base` và `@tv-ui/core`.

## Chỉ cài phần nền tảng

Nếu ứng dụng của bạn tự quản lý component và giao diện của mình, hãy chỉ cài package base:

```sh
pnpm add @tv-ui/base solid-js
```

## Thêm adapter

Adapter hiện có là `@tv-ui/adapter-solidtv`. Nó vẽ bằng @solidtv/solid và @solidtv/renderer, được khai báo là peer dependency (`@solidtv/solid` ^2.0.0-1, `@solidtv/renderer` ^2.1.0), nên hãy cài chúng cùng adapter:

```sh
pnpm add @tv-ui/adapter-solidtv @solidtv/solid@^2.0.0-1 @solidtv/renderer
```

Phiên bản của `@solidtv/solid` được ghi rõ vì tag `latest` của nó vẫn là dòng 1.x, viết cho Solid 1; dòng 2.x mà adapter cần là bản prerelease, và `pnpm add @solidtv/solid` không tự chọn nó.

## Biên dịch JSX cho renderer của TV

JSX của ứng dụng được biên dịch cho renderer của adapter. Với `@tv-ui/adapter-solidtv`, đó là @solidtv/solid, một renderer Solid tùy biến (universal): hãy biên dịch JSX ở chế độ universal với tên module là `@solidtv/solid`, và trỏ kiểu JSX về nó:

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "@solidtv/solid"
  }
}
```

Các package tv-ui được phát hành ở dạng đã biên dịch cho mọi adapter, nên chúng không cần cấu hình riêng.

## Thiết lập adapter

`createRenderer` của `@tv-ui/adapter-solidtv` chính là `createRenderer` của @solidtv/solid, cùng tham số và kết quả, chỉ khác là `render` bọc adapter solidtv quanh ứng dụng. Mọi component tv-ui bên trong sẽ vẽ bằng @solidtv/solid:

```tsx
import { useFocusManager } from "@solidtv/solid/primitives";
import { createRenderer } from "@tv-ui/adapter-solidtv";
import { Button, List, Switch } from "@tv-ui/component";

const { render } = createRenderer();

render(() => {
  useFocusManager();
  return (
    <List orientation="vertical" autofocus x={160} y={120}>
      <List>
        <Button onPress={() => console.log("play")}>Play</Button>
        <Button variant="secondary">Add to list</Button>
      </List>
      <Switch label="Autoplay" defaultPressed />
    </List>
  );
});
```

`useFocusManager` là của @solidtv/solid: nó gửi các phím của remote tới component đang có focus. Góc bo tròn và viền được vẽ qua các shader mặc định của @solidtv/solid: hãy đăng ký chúng khi khởi động bằng `registerDefaultShaders` từ `@solidtv/solid/shaders`. Font được tải bằng `loadFonts` của @solidtv/solid. Đặt `textBaselineMode: "cap"` trong `Config.rendererOptions` trước `createRenderer` (như `startSolidTV` của [`@tv-ui/app`](/docs/new-app) làm): khi đó chữ hoa của mỗi dòng chữ nằm giữa dòng, nên nhãn nằm giữa theo chiều dọc trong nút.

Nếu muốn giữ `createRenderer` gốc của @solidtv/solid, hãy bọc ứng dụng trong `HostProvider`:

```tsx
import { createRenderer } from "@solidtv/solid";
import { HostProvider } from "@tv-ui/component";
import { solidtv } from "@tv-ui/adapter-solidtv";

const { render } = createRenderer();

render(() => (
  <HostProvider adapter={solidtv}>
    <App />
  </HostProvider>
));
```

Nếu không có adapter, component đầu tiên của kit sẽ ném lỗi `tv-ui: no adapter`.

Các component dùng `darkTheme` cho tới khi bạn bọc ứng dụng trong một `ThemeProvider`; xem [Theme](/components/theme).

## Dàn bố cục bằng host component

Với bố cục của riêng bạn, hãy dùng các [host component](/base/host) của kit (`Box`, `Text`) thay vì các phần tử của renderer: chúng chạy được trên mọi adapter.

```tsx
import { Box, Text } from "@tv-ui/component";

<Box direction="column" gap={16}>
  <Text fontSize={40}>Continue watching</Text>
  <List>{/* … */}</List>
</Box>;
```

## Chuột và con trỏ

Trên TV có con trỏ (LG Magic Remote) hoặc trong trình duyệt trên máy tính, hãy gọi [`usePointer`](/base/pointer) một lần ở gốc ứng dụng. Khi đó, rê chuột lên một component sẽ hiện giao diện hover của nó (focus vẫn ở chỗ cũ), click sẽ chuyển focus tới nó và bấm nó, và con lăn cuộn danh sách giống như các phím mũi tên:

```tsx
import { useFocusManager } from "@solidtv/solid/primitives";
import { usePointer } from "@tv-ui/component";

render(() => {
  useFocusManager();
  usePointer();
  return <App />;
});
```

Trên điện thoại hoặc máy tính bảng, một cú chạm là một cú click. Để vuốt cuộn được danh sách và chạm không hiện kiểu hover, thêm extension `touch` của adapter: xem [Cảm ứng: điện thoại và máy tính bảng](/components/scroll-bar#cảm-ứng-điện-thoại-và-máy-tính-bảng).

## Nâng cấp

Nếu bạn đã dùng tv-ui từ trước khi có adapter, hãy xem [Nâng cấp](/docs/upgrading).

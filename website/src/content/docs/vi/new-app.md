---
title: Ứng dụng mới
description: Bắt đầu một ứng dụng với @tv-ui/app - stage, chế độ nhập, thanh cuộn, trả tiêu điểm khi Back, route cho remote, khởi động renderer và preset Vite, bật sẵn - và tắt từng mặc định bạn không cần.
group: Guide
order: 1.5
---

`@tv-ui/app` chứa những gì mọi ứng dụng dựng bằng tv-ui cần quanh các màn hình của nó: stage phủ kín cửa sổ trên TV, máy tính hay điện thoại, trình duyệt được thiết lập cho ứng dụng canvas, thanh cuộn mặc định, trả tiêu điểm khi Back, route cho remote, khởi động renderer và preset Vite. Một ứng dụng dùng tất cả chỉ với vài dòng và chỉ giữ màn hình, dữ liệu và route của riêng nó. Mọi phần đều không phụ thuộc renderer, đi qua hợp đồng adapter, trừ hai hàm khởi động, mỗi adapter một hàm. Mỗi phần là một subpath riêng, nên ứng dụng chỉ trả cho những gì nó import.

## Cài đặt

```bash
pnpm add @tv-ui/app @tv-ui/component @tv-ui/block solid-js
```

Sau đó cài adapter, như một bước riêng. Với `@tv-ui/adapter-solidtv`:

```bash
pnpm add @tv-ui/adapter-solidtv @solidtv/solid@^2.0.0-1 @solidtv/renderer
```

Với `@tv-ui/adapter-tvstack`, xem [trang của adapter](/docs/adapter-tvstack). Có route thì thêm `@solidjs/router` và `@solidjs/web`.

## Bắt đầu

Ngoài các màn hình, ứng dụng chỉ cần bốn tệp.

`vite.config.js`:

```js
import { defineConfig } from "vite";
import { tvApp } from "@tv-ui/app/vite";

export default defineConfig({ plugins: [tvApp({ name: "my-app" })] });
```

`index.html`:

```html
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <title>Ứng dụng của tôi</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./src/main.tsx"></script>
  </body>
</html>
```

`src/router.tsx`, mỗi màn hình một route:

```tsx
import { createRouter } from "@solidjs/router";
import { createNavigation } from "@tv-ui/app/router";
import { Home } from "./screens/Home";
import { Title } from "./screens/Title";

export const nav = createNavigation({ match: (path) => Router.match(path) });

export const Router = createRouter({
  base: nav.root,
  scrollRestoration: false,
  routes: [
    { path: "/", component: Home },
    { path: "/title/:id", component: Title, info: { parent: () => "" } },
  ],
});
```

`src/main.tsx`:

```tsx
import { startSolidTV } from "@tv-ui/app/solidtv";
import { darkTheme } from "@tv-ui/component";
import { Router, nav } from "./router";

const { render } = await startSolidTV({ theme: darkTheme });

render(() => (
  <Router>
    {(props) => <nav.Frame theme={darkTheme}>{props.children}</nav.Frame>}
  </Router>
));
```

Một màn hình mở màn hình khác bằng `nav.push(url)`; Back (nút Back của remote, Escape hoặc Backspace mà không block nào nhận) quay lại. Màn hình dàn theo `stage.width` và `stage.height` từ `@tv-ui/app`, không bao giờ cố định 1920x1080.

Với `@tv-ui/adapter-tvstack`, hàm khởi động là `startTvStack`, và ứng dụng không có route đặt màn hình của nó trong `AppFrame`:

```tsx
import { AppFrame } from "@tv-ui/app/frame";
import { startTvStack } from "@tv-ui/app/tvstack";
import { darkTheme } from "@tv-ui/component";
import { Home } from "./Home";

const { render } = await startTvStack({ theme: darkTheme });

render(() => (
  <AppFrame theme={darkTheme}>
    <Home />
  </AppFrame>
));
```

`apps/ott` (có route, đủ mọi mặc định) và `apps/tvstack` (một màn hình trên `@tv-ui/adapter-tvstack`) trong repository được dựng theo cách này.

## Các mặc định

Từng mặc định, việc nó làm, và cách tắt. Hai cột adapter cho biết nó chạy ở đâu.

| Mặc định | Việc nó làm | Ở đâu | Tắt | solidtv | tvstack |
| --- | --- | --- | --- | --- | --- |
| Stage | 1920x1080 trở lên trên TV hoặc máy tính (cửa sổ rộng hay cao thì stage lớn theo), vừa với điện thoại trên điện thoại hoặc máy tính bảng (nửa pixel CSS cho mỗi pixel stage, tối thiểu 960x540), kèm giới hạn số pixel của canvas ở đó; trên TV canvas tối đa 1920x1080 pixel thiết bị, dù TV báo tỉ lệ pixel nào. Đọc một lần: TV không làm gì khi đổi kích thước. | `stage` từ `@tv-ui/app` | Truyền `stage` của bạn cho hàm khởi động | có | có |
| Tải lại khi đổi kích thước | Trên máy tính, ứng dụng khởi động lại khi cửa sổ đổi kích thước hoặc mức zoom; trên điện thoại chỉ khi xoay máy. | `setupBrowser` | `browser: { reloadOnResize: false }` (dùng cùng `createViewport` từ `@tv-ui/app/viewport` và extension `liveViewport` của adapter để đổi kích thước trực tiếp) | có | có |
| Phím remote | Mũi tên, Space, Enter và Backspace không bao giờ cuộn trang hay quay lại trang trước. | `setupBrowser` | `browser: { remoteKeys: false }` | có | có |
| Chế độ nhập | `<html data-input="key">` sau một phím remote, `pointer` sau khi dùng chuột; con trỏ ẩn ở chế độ phím. | `setupBrowser`, CSS của preset | `browser: { inputMode: false }` (giữ con trỏ chuột hiện khi dùng mũi tên/Enter trong ứng dụng máy tính) | có | có |
| Con lăn | Con lăn và trackpad cuộn canvas, không bao giờ cuộn trang; `preventZoom: true` còn chặn zoom trang trên `Ctrl+wheel` để canvas tự zoom. | `setupBrowser` | `browser: { wheel: false }` | có | có |
| Cùng tồn tại với DOM | Bỏ qua `keydown`, `wheel` và con trỏ khi phần tử đích khớp `ignoreTarget` (ví dụ trình soạn thảo DOM nằm trong `[data-tv-ui-ignore]`). | `setupBrowser`, `usePointer`, hàm khởi động | Tắt mặc định; bật bằng `ignoreTarget: true`, bộ chọn CSS hoặc hàm kiểm tra | có | có |
| Con trỏ | Chuột, remote có con trỏ và ngón tay: hover, click, con lăn. | hàm khởi động | `pointer: false` | có | có |
| Nhãn nằm giữa | Chữ hoa của mỗi dòng chữ nằm ở giữa dòng, nên nhãn nằm giữa theo chiều dọc trong nút, tag hay tab, ở mọi cỡ, trên cả hai adapter. | hàm khởi động (`solidTVRendererOptions`: `textBaselineMode: "cap"`); @tv-stack/renderer tự vẽ như vậy | Tự khởi động renderer của @solidtv/solid với `textBaselineMode` khác | có | có |
| Phông chữ | Phông của theme (Roboto) được tải trước khi ứng dụng vẽ: atlas MSDF trên WebGL, web font trên Canvas2D. | hàm khởi động, preset | `fonts` (hoặc `fontUrl`) cho phông của bạn; `tvApp({ font: false })` | có | có |
| Theme và khung | Theme, một box cỡ stage màu nền của theme, phím Back. | `AppFrame`, `nav.Frame` | Truyền `theme`; bỏ `onBack` | có | có |
| Thanh cuộn | Mọi danh sách mà block hay màn hình cuộn đều vẽ thanh cuộn trên máy tính (kéo được bằng cách nhấn) và trên màn hình cảm ứng (hiện khi đang cuộn); TV không có. | `AppFrame` với `defaultScrollBar()` | `scrollBar={null}`; `showScrollBars={false}` ẩn chúng lúc chạy (`createScrollBarSetting()` giữ lựa chọn của người dùng) | có | có |
| Trả tiêu điểm và vị trí cuộn | Quay lại một màn hình thì khôi phục tiêu điểm cùng vị trí cuộn và mục đã nhớ của mọi danh sách trên màn hình (mọi dãy thẻ, danh sách dọc và cả trang), hiện ngay ở khung hình đầu tiên không có hoạt ảnh cuộn hay tiêu điểm, kể cả dãy thẻ cửa sổ hóa và dãy thẻ tải thêm nhiều trang. | `nav.Frame` (`useFocusMemory`) | Dùng `AppFrame` với `onBack` của bạn | có | có |
| Route cho remote | Mỗi màn hình một mục lịch sử: Back của remote và Back của trình duyệt là một bước; Back từ deep link mở `info.parent` của route; trang 404 của host tĩnh quay về qua `?route=`. | `createNavigation` | Không import `@tv-ui/app/router` | có | có |
| Liên kết | Một [`Link`](/base/link) có đường dẫn của chính ứng dụng đi tới đó như một màn hình trên ngăn xếp (`push`), nên Back quay về. | `nav.Frame` (một `LinkProvider`) | Đặt `LinkProvider` của bạn bên trong khung | có | có |
| Hiện tiêu điểm | Tiêu điểm rơi xa được cuộn vào tầm nhìn, và mục mà một cú click focus nhưng bị danh sách che ở mép được cuộn vừa đủ để hiện đầy đủ; lưới dài chỉ tạo các hàng gần tầm nhìn, dãy thẻ dài chỉ tạo các thẻ gần tầm nhìn; `listState` và `restoreList` giúp bộ nhớ tiêu điểm khôi phục vị trí cuộn của mọi danh sách khi nhấn Back. | extension `reveal` | `off: ["reveal"]` | có | có |
| Hover, cuộn, kéo | Kiểu hover; con lăn và thanh cuộn cuộn danh sách; nhấn kéo hoặc vuốt để kéo mọi danh sách cuộn được, có hay không có thanh cuộn (một hàng chip, một rail). | extension `hover`, `scroll`, `dragScroll` | `off: ["hover", "scroll", "dragScroll"]` | có | có |
| Mục hiện gần nhất | Sau khi con trỏ cuộn một danh sách, phím đi vào nó, hay phím mũi tên dọc theo nó, dừng ở mục đang hiện thay vì cuộn về. | extension `nearestVisible` | `off: ["nearestVisible"]` | có | có |
| Viền tiêu điểm theo chế độ nhập | Viền tiêu điểm ẩn khi đang dùng con trỏ và hiện lại ở phím tiếp theo. | extension `focusVisible` | `off: ["focusVisible"]` | có | có |
| Cắt chữ chính xác | Văn bản bị cắt bởi `maxLines` (tiêu đề một thẻ) giữ mọi ký tự còn vừa trước `…`, không chỉ các từ trọn vẹn, được đo một lần mỗi khi thay đổi bằng font của renderer. | extension `truncate` | `off: ["truncate"]` | có | có |
| Cảm ứng | Trên mọi thiết bị có màn hình cảm ứng: chạm là nhấn, không có hover; vuốt là cuộn và trôi; trang không bao giờ trượt hay phóng to. | extension `touch`, CSS của preset | `off: ["touch"]` | có | có |
| Trang | Không zoom hay cuộn trang, canvas nhận mọi cử chỉ, body cố định trên điện thoại, base của bản build cho `appRoot()`, và WebGL hoặc phương án Canvas2D cho `@solidtv/renderer`. | `tvApp` | `tvApp({ html: false })` | có | có |
| Router gọn | Client server-functions của router (khoảng 13 KB) được thay bằng một module rỗng: ứng dụng trên host tĩnh không có server. | `tvApp` | Tự alias `@solidjs/web/server-functions` | có | có |
| URL gốc | `APP_BASE`, nếu không thì `<BASE_PATH>/apps/<name>/preview/` trong bản build của trang docs, nếu không thì tương đối, để bản build chạy được từ bất kỳ thư mục nào (tệp cục bộ trên TV). | `tvApp` | `base` trong cấu hình Vite của bạn được ưu tiên | có | có |

Với `@tv-ui/adapter-tvstack`, `startTvStack` lấy đúng các extension đó từ các subpath cùng tên của adapter (`tvStackDefaults(off)`), với cùng các tùy chọn `off`, `extensions` và `add`. Các extension khác của adapter (`overlay`, `image`, `clipboard`, `motion`, `right-click`, `paste-files`, `live-viewport`) do ứng dụng tự thêm: `startTvStack({ add: [overlay, image] })`, như trên `@tv-ui/adapter-solidtv`.

`off` bỏ một extension nhưng mã của nó vẫn nằm trong bundle. Để bỏ cả số byte, tự liệt kê các extension: `startSolidTV({ extensions: [focusScope, reveal] })` chỉ import những cái đó.

Tiêu điểm không bao giờ phóng to: các mặc định chỉ vẽ viền tiêu điểm của theme. Ứng dụng muốn phóng to thì đặt `focus.scale` trong theme của nó.

## Chi phí

Theo [kiểm tra kích thước](https://github.com/tv-stack/tv-ui/blob/main/scripts/size-check.mjs), đã gzip, chỉ tính mã của kit (Solid, router và renderer không tính), so với một ứng dụng có một Button có style:

| Import | Thêm |
| --- | --- |
| `@tv-ui/app` (`stage`, `setupBrowser`) | khoảng 0,6 KB |
| `@tv-ui/app/frame` (`AppFrame`, thanh cuộn) | khoảng 2,4 KB |
| `@tv-ui/app/router` (`createNavigation`, khung, bộ nhớ tiêu điểm) | khoảng 4,2 KB |
| `@tv-ui/app/solidtv` (mọi extension mặc định) và khung | khoảng 9,5 KB |
| `@tv-ui/app/tvstack` (mọi extension mặc định) và khung, so với một ứng dụng có một Input có style trên `@tv-ui/adapter-tvstack` | khoảng 7,4 KB |
| `@tv-ui/app/fps` ([bộ đếm FPS](/docs/fps) tùy chọn, kể cả biểu đồ), so với khung | khoảng 1,1 KB |

Ứng dụng không import gì từ `@tv-ui/app` thì không trả gì: các ứng dụng tối giản của kit không chứa mã của nó, và kiểm tra kích thước bắt buộc điều đó.

## Kiểm tra

Mở mọi màn hình ở 1920x1080, ở cửa sổ thấp (1280x720), trên điện thoại cầm dọc và ngang, và trên máy tính bảng: mỗi màn hình cuộn được đến cuối bằng mọi cách nhập, hoặc vừa khung. Quay lại từ một thẻ ở xa và thấy đúng thẻ đó có tiêu điểm ngay ở khung hình đầu tiên. Tải lại ở một deep link và nhấn Back cho đến màn hình đầu tiên.

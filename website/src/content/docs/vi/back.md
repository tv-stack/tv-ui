---
title: Quay lại
description: Quay lại hoạt động thế nào trên mọi nền tảng một ứng dụng tv-ui chạy - phím Back của remote trên LG webOS và Samsung Tizen, Escape và Backspace, nút Back của trình duyệt, nút lùi của chuột, phím tắt trên máy tính, cử chỉ Back trên điện thoại - qua một đường duy nhất từ @tv-ui/app/router - lớp đang mở đóng trước, rồi màn hình lùi lại, và ở màn hình đầu ứng dụng TV thoát.
group: Guide
order: 1.55
---

Mỗi nền tảng có cách quay lại riêng: phím Back của remote, Escape trên bàn phím, nút Back của trình duyệt, nút lùi của chuột, cử chỉ Back trên điện thoại. Trong một ứng dụng dùng `@tv-ui/app/router` (`createNavigation` và `nav.Frame`, xem [Ứng dụng mới](/docs/new-app)), mỗi cách ấy là một lần Back, và mọi lần Back đi cùng một đường:

1. Điều khiển đang có focus, giữ lại phím mà nó dùng: một ô đang nhập giữ Backspace và đóng bàn phím của nó khi Back.
2. Lớp đang mở: dialog, sheet, menu, popover, trình xem hay trình phát toàn màn hình vẽ bằng `Layer`. Nó đóng lại và trả focus về chỗ đã mở nó.
3. Màn hình: `nav.back()` về mục lịch sử trước, hoặc về `info.parent` của route khi đang ở mục ứng dụng được mở (một deep link). Focus trở về đúng thẻ đã mở màn hình, ngay khung hình đầu.
4. Ở màn hình đầu: `exit` (xem dưới). Ứng dụng TV thoát; ở nơi khác phím được để lại, không xử lý.

Không cần nối gì: `nav.Frame` làm việc này. Không có gì chạy mỗi khung hình, và TV chỉ tốn một phép kiểm tra cho mỗi phím.

## Nền tảng

| Nền tảng | Cách quay lại | Ở màn hình đầu |
| --- | --- | --- |
| LG webOS | Phím Back của remote (`GoBack`, mã 461; engine cũ chỉ gửi mã). | `webOS.platformBack()` (`PalmSystem.platformBack()` khi không có webOSTV.js): về nơi đã mở ứng dụng. |
| Samsung Tizen | Phím Return của remote (`XF86Back`, mã 10009). Không cần `tizen.tvinputdevice.registerKey`. Phím Exit do TV xử lý và đóng ứng dụng. | `tizen.application.getCurrentApplication().exit()`. |
| Android TV, Fire TV, các box khác | Back như shell hay trình duyệt của ứng dụng gửi vào trang: Escape (shell điện thoại của `tvs`), `GoBack` hoặc `BrowserBack`. | Để lại không xử lý: shell đóng ứng dụng. |
| Trình duyệt trên máy tính | Escape; Backspace (không khi đang gõ chữ); nút Back của trình duyệt; Alt+Left, và Cmd+[ hoặc Cmd+Left trên Mac (không khi đang gõ chữ); nút lùi của chuột. | Không làm gì: ứng dụng ở lại màn hình đầu. |
| Trình duyệt trên điện thoại, máy tính bảng | Nút hoặc cử chỉ Back của Android, vuốt từ mép của iOS: nút Back của trình duyệt (`popstate`). | Trình duyệt rời trang của ứng dụng, như với mọi trang web. |
| Ứng dụng máy tính (`tvs build mac`, `windows`, `linux`) | Escape, Backspace, Alt+Left, Cmd+[ và Cmd+Left, nút lùi của chuột: không có thanh trình duyệt, ứng dụng tự nghe các phím này. | Không làm gì. |
| Ứng dụng điện thoại (`tvs build android`, `ios`) | Nút hoặc cử chỉ Back của Android, shell của ứng dụng gửi vào trang thành Escape; trên iOS là vuốt từ mép trái, gửi cùng cách. | Android: để lại không xử lý, nên shell đóng ứng dụng. iOS: không làm gì (ứng dụng iOS không tự đóng). |

Nút Back của chính trình duyệt (nút bấm, cử chỉ trên điện thoại, phím tắt của nó) dời lịch sử trước khi ứng dụng nghe thấy. Khi đó frame gửi Back xuống cùng đường: nếu một lớp hay một màn hình nhận nó, router tiến lên lại, nên màn hình và URL giữ nguyên, chỉ lớp đóng lại; nếu nó tới `nav.back()`, router hiện mục mà trình duyệt đã lùi tới. Nút lùi của chuột và các phím tắt trên máy tính được nhận trước khi trình duyệt xử lý, và nếu trình duyệt vẫn lùi thì bước đó bị giữ lại trong 500 ms, nên một lần bấm là một bước.

### LG webOS: `disableBackHistoryAPI`

Đặt `"disableBackHistoryAPI": true` trong `appinfo.json` của ứng dụng (gói webOS của CLI `tvs` đặt sẵn, trừ khi `webos.disableBackHistoryAPI` là `false`). Không có nó, webOS tự lùi lịch sử của trang khi bấm Back, cùng lúc với Back của ứng dụng: một lần bấm lùi hai bước, và ở màn hình đầu webOS không chuyển phím cho ứng dụng.

### Samsung Tizen

Phím Return tới trang mà không cần `registerKey` (chỉ các phím media và phím màu cần). Giữ `hwkey-event="enable"` trong `config.xml` (gói Tizen của CLI `tvs` đặt sẵn).

## Tùy chọn

```tsx
import { createNavigation } from "@tv-ui/app/router";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  // Hỏi trước khi rời: mở dialog riêng của ứng dụng và nhận phím.
  exit: () => (setAskExit(true), true),
  // Để nút lùi của chuột và Alt+Left cho trình duyệt.
  backButtons: false,
});
```

| Tùy chọn | Tác dụng | Mặc định |
| --- | --- | --- |
| `exit` | Được gọi khi Back ở màn hình đầu (không có mục nào ứng dụng thêm và không có `info.parent`). Trả về `true` khi đã nhận phím. `false` để phím lại không xử lý ở mọi nơi. | `exitApp`: `platformBack` của webOS, `exit` của Tizen, nơi khác không làm gì (phím đi tiếp) |
| `backButtons` | Nút lùi của chuột (`mouse`) và các phím tắt Back trên máy tính (`shortcuts`), gửi xuống cùng đường. `false`, hoặc `{ mouse: false }` và `{ shortcuts: false }`, để chúng cho trình duyệt. | bật cả hai |

`exitApp`, `sendBack` (gửi Back xuống đường focus dưới dạng phím Escape, trả về có gì nhận nó không) và `listenBackButtons` được export từ `@tv-ui/app/back` cho ứng dụng không dùng router: `onBack` của `AppFrame` trả về `false` ở màn hình đầu, và ứng dụng gọi `exitApp()` ở đó.

## Trong một component

Một lớp tự đóng khi Back (`onBack` của `Layer`, mà Dialog, Sheet, Menu, Popover và Select dùng): Back, Escape và Backspace không kèm phím bổ trợ, còn lại bên trong nó, sẽ đóng nó. Một màn hình có bước riêng trước khi rời (ô tìm kiếm xóa chữ, trình phát ẩn thanh điều khiển trước) nhận phím trong `onKeyDown` và trả về `true`; phần còn lại đi tiếp tới frame. Đừng bao giờ gọi `history.back()` từ một màn hình: `nav.back()` giữ số mục mà ứng dụng đã thêm.

## Kiểm tra

Trên mọi nền tảng: mở một thẻ, mở một dialog trên màn hình đó, bấm Back một lần (dialog đóng, màn hình giữ nguyên), bấm lần nữa (màn hình lùi lại và thẻ đã mở nó có focus), rồi bấm ở màn hình đầu (ứng dụng TV thoát). Trong trình duyệt làm lại với nút Back của nó và với nút lùi của chuột. Bộ kiểm thử tính năng dùng chung chạy các spec này trên cả hai adapter (`back:` trong `test/features.tsx`).

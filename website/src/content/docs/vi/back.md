---
title: Quay lại
description: Quay lại hoạt động thế nào trên mọi nền tảng một ứng dụng tv-ui chạy - phím Back của remote trên LG webOS và Samsung Tizen, Escape và Backspace, nút Back của trình duyệt, nút lùi của chuột, phím tắt trên máy tính, cử chỉ Back trên điện thoại - qua một đường duy nhất từ @tv-ui/app/router - lớp đang mở đóng trước, rồi màn hình lùi lại, và ở màn hình đầu ứng dụng TV hỏi rồi mới thoát.
group: Guide
order: 1.55
---

Mỗi nền tảng có cách quay lại riêng: phím Back của remote, Escape trên bàn phím, nút Back của trình duyệt, nút lùi của chuột, cử chỉ Back trên điện thoại. Trong một ứng dụng dùng `@tv-ui/app/router` (`createNavigation` và `nav.Frame`, xem [Ứng dụng mới](/docs/new-app)), mỗi cách ấy là một lần Back, và mọi lần Back đi cùng một đường:

1. Điều khiển đang có focus, giữ lại phím mà nó dùng: một ô đang nhập giữ Backspace và đóng bàn phím của nó khi Back.
2. Lớp đang mở: dialog, sheet, menu, popover, trình xem hay trình phát toàn màn hình vẽ bằng `Layer`. Nó đóng lại và trả focus về chỗ đã mở nó.
3. Màn hình: `nav.back()` về mục lịch sử trước, hoặc về `info.parent` của route khi đang ở mục ứng dụng được mở (một deep link). Focus trở về đúng thẻ đã mở màn hình, ngay khung hình đầu.
4. Ở màn hình đầu: ứng dụng TV hỏi trước khi thoát ([xem dưới](#hỏi-trước-khi-thoát)), rồi gọi `exit`; ở nơi khác phím được để lại, không xử lý.

Không cần nối gì: `nav.Frame` làm việc này. Không có gì chạy mỗi khung hình, và TV chỉ tốn một phép kiểm tra cho mỗi phím.

## Nền tảng

| Nền tảng | Cách quay lại | Ở màn hình đầu |
| --- | --- | --- |
| LG webOS | Phím Back của remote (`GoBack`, mã 461; engine cũ chỉ gửi mã). | Hỏi, rồi `webOS.platformBack()` (`PalmSystem.platformBack()` khi không có webOSTV.js): về nơi đã mở ứng dụng. |
| Samsung Tizen | Phím Return của remote (`XF86Back`, mã 10009). Không cần `tizen.tvinputdevice.registerKey`. Phím Exit do TV xử lý và đóng ứng dụng. | Hỏi, rồi `tizen.application.getCurrentApplication().exit()`. |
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

## Hỏi trước khi thoát

Back ở màn hình đầu của ứng dụng TV mở một câu hỏi trước khi ứng dụng rời đi: một [Alert Dialog](/components/alert-dialog) với dáng mặc định, một khung tối bo góc có tiêu đề và mô tả căn giữa (mô tả dài xuống dòng, mỗi dòng căn giữa), và hai nút cạnh nhau bên dưới, cùng nhau rộng bằng khung: **Cancel** bên trái màu xám, **Exit** bên phải màu chữ của giao diện (nền trắng chữ tối trên giao diện tối). Không có thanh kéo, trên TV, máy tính hay màn hình cảm ứng. Focus nằm ở Cancel, nên bấm Back thừa một lần không đóng ứng dụng; focus hiện bằng vòng quanh nút, không bao giờ phóng to:

- OK trên Cancel, hoặc Back lần nữa, đóng câu hỏi, và focus trở về chỗ cũ (thẻ trên màn hình đầu).
- Phím phải sang Exit; OK trên đó rời ứng dụng (`exit`).

<tv-preview name="app/back/exitConfirm"></tv-preview>

Nó hiện ở nơi ứng dụng thoát được: trên LG webOS và Samsung Tizen với `exit` mặc định (`canExit()` từ `@tv-ui/app/back`), và ở mọi nơi khi ứng dụng có `exit` riêng. Trong trình duyệt, Back ở màn hình đầu đi tiếp tới trình duyệt, không hỏi. Nó được vẽ phía trên ứng dụng bằng extension `overlay` của adapter, mà `startSolidTV` và `startVieStack` bật sẵn; với adapter không có nó, ứng dụng thoát ngay, như khi `confirmExit: false`.

Chữ của nó mặc định là tiếng Anh. Hãy đưa chúng theo ngôn ngữ của ứng dụng, dạng object hoặc hàm được đọc mỗi lần nó mở, để đổi ngôn ngữ là thấy ngay:

```tsx
import { createNavigation } from "@tv-ui/app/router";
import { t } from "./i18n";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  confirmExit: () => ({
    title: t("exit.title"),
    description: t("exit.description"),
    exit: t("exit.exit"),
    cancel: t("exit.cancel"),
  }),
});
```

| Chữ | Mặc định |
| --- | --- |
| `title` | `Exit` |
| `description` | `Are you sure you want to exit?` |
| `exit` | `Exit` |
| `cancel` | `Cancel` |

Câu hỏi là `ExitConfirm` từ `@tv-ui/app/exit-confirm` (`open`, `onOpenChange`, `onExit`, `text`), cho ứng dụng tự dựng khung của mình.

## Tùy chọn

```tsx
import { createNavigation } from "@tv-ui/app/router";

export const nav = createNavigation({
  match: (path) => Router.match(path),
  // Thoát ngay, không hỏi.
  confirmExit: false,
  // Để nút lùi của chuột và Alt+Left cho trình duyệt.
  backButtons: false,
});
```

| Tùy chọn | Tác dụng | Mặc định |
| --- | --- | --- |
| `exit` | Rời ứng dụng, từ Back ở màn hình đầu (không có mục nào ứng dụng thêm và không có `info.parent`), sau khi câu hỏi được trả lời. Trả về `true` khi đã rời. `false` để phím lại không xử lý ở mọi nơi. | `exitApp`: `platformBack` của webOS, `exit` của Tizen, nơi khác không làm gì (phím đi tiếp) |
| `confirmExit` | Câu hỏi trước `exit`: chữ của nó (object, hoặc hàm được đọc mỗi lần nó mở). `false` thoát ngay. | bật, tiếng Anh, ở nơi ứng dụng thoát được |
| `backButtons` | Nút lùi của chuột (`mouse`) và các phím tắt Back trên máy tính (`shortcuts`), gửi xuống cùng đường. `false`, hoặc `{ mouse: false }` và `{ shortcuts: false }`, để chúng cho trình duyệt. | bật cả hai |

`exitApp`, `canExit`, `sendBack` (gửi Back xuống đường focus dưới dạng phím Escape, trả về có gì nhận nó không) và `listenBackButtons` được export từ `@tv-ui/app/back` cho ứng dụng không dùng router: `onBack` của `AppFrame` trả về `false` ở màn hình đầu, và ứng dụng gọi `exitApp()` ở đó.

## Trong một component

Một lớp tự đóng khi Back (`onBack` của `Layer`, mà Dialog, Sheet, Menu, Popover và Select dùng): Back, Escape và Backspace không kèm phím bổ trợ, còn lại bên trong nó, sẽ đóng nó. Một màn hình có bước riêng trước khi rời (ô tìm kiếm xóa chữ, trình phát ẩn thanh điều khiển trước) nhận phím trong `onKeyDown` và trả về `true`; phần còn lại đi tiếp tới frame. Đừng bao giờ gọi `history.back()` từ một màn hình: `nav.back()` giữ số mục mà ứng dụng đã thêm.

## Kiểm tra

Trên mọi nền tảng: mở một thẻ, mở một dialog trên màn hình đó, bấm Back một lần (dialog đóng, màn hình giữ nguyên), bấm lần nữa (màn hình lùi lại và thẻ đã mở nó có focus), rồi bấm ở màn hình đầu (ứng dụng TV hỏi: Back lần nữa giữ nó mở, Exit thì rời). Trong trình duyệt làm lại với nút Back của nó và với nút lùi của chuột. Bộ kiểm thử tính năng dùng chung chạy các spec này trên cả hai adapter (`back:` trong `test/features.tsx`).

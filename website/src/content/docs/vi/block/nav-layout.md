---
title: NavLayout
description: Khung của một màn hình có menu ở trên hoặc bên trái.
group: Block
order: 46.5
---

`NavLayout` là khung của một màn hình có menu: các hàng của trang với một [TopNav](/blocks/top-nav) phía trên, hoặc một [SideNav](/blocks/side-nav) bên cạnh. Một prop, `position`, dời menu, nên app có thể cho người dùng chọn (một cài đặt giữ trong bộ nhớ của trình duyệt) và mọi màn hình làm theo.

## Import

```tsx
import { NavLayout, navPageWidth } from "@tv-ui/block/nav-layout";
```

## Cách dùng

<tv-preview name="block/nav-layout/usage"></tv-preview>

```tsx
<NavLayout
  position={position()}
  items={[
    { id: "home", label: "Home" },
    { id: "movies", label: "Movies" },
    { id: "search", label: "Search" },
  ]}
  active="home"
  onActivate={showSection}
  start={<Wordmark />}
  end={<Button label="Settings">Settings</Button>}
>
  <HeroBanner autofocus {...hero} />
  <ContentRail title="Popular" items={popular} x={64} />
</NavLayout>;
```

Ở trên, thanh menu là hàng đầu của trang và cuộn đi cùng trang. Bên trái, menu đứng yên và trang cuộn trong cột riêng, rộng `navPageWidth("left", stage.width)` (chiều rộng stage trừ menu thu gọn, 112). Cho các hàng của trang chiều rộng đó:

```tsx
const width = navPageWidth(position(), stage.width);
<HeroBanner width={width} {...hero} />;
```

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `position` | `"top" \| "left"` | `"top"` | Chỗ của menu. |
| `items` | `readonly NavItem[]` | bắt buộc | `{ id, label, icon?, disabled? }` cho mỗi mục. Một `icon` kiểu `NavIcon` (`(p) => <Icon icon={search} color={p.color} size={p.size} />`) vẽ icon vector trước nhãn khi menu ở trên và ở chỗ ký tự khi menu ở bên trái, trên mọi thiết bị dù có font nào. |
| `active` | `string` | | Mục hiện tại. |
| `onActivate` | `(id: string) => void` | | Enter trên một mục. |
| `start` | `Element` | | Logo: trước các tab khi ở trên, phía trên các mục khi ở bên trái. |
| `end` | `Element` | | Các phần tử nhận focus sau các mục (nút cài đặt): ở cuối thanh, hoặc tách riêng dưới các mục. |
| `navRef` | `(node: HostNode) => void` | | List của menu, để biết focus có ở trong menu không. |
| `gap` | `number` | `spacing.md` | Khoảng cách giữa các hàng của trang. |
| `scrollBar` | `ScrollBarFeature` | thanh cuộn mặc định của app | Thanh cuộn của trang, cho con trỏ. |
| `scrollMargin` | `number \| { start?: number; end?: number }` | | Khoảng trang chừa phía trên (`start`) và phía dưới (`end`) hàng có focus khi remote cuộn nó: thấy một phần hàng kế tiếp, chỗ cho tiêu đề của một rail. Cần extension `scrollMargin` của adapter. Xem [Khoảng chừa khi cuộn](/base/list#khoảng-chừa-khi-cuộn). |
| `children` | `Element` | | Các hàng của trang. |
| `first` | `(bar: Element \| undefined) => Element` | | Hàng đầu tiên của trang, được trao thanh menu để tự vẽ đè lên mình: `header` của một [HeroBanner](/blocks/hero), để ảnh của nó chạy lên tới dưới menu. Khi menu ở bên trái, nó không nằm trong trang, và hàng này được trao `undefined`. |

`navPageWidth(position, width)` trả về chiều rộng của trang bên cạnh menu ở `position` trên một stage rộng `width`.

## Focus và phím remote

- **Ở trên**: Up từ hàng đầu lên thanh menu, Down từ thanh menu quay lại; Left và Right đi dọc các tab rồi tới `end`.
- **Bên trái**: Left từ cột đầu của nội dung mở menu (menu nới rộng để hiện nhãn và đẩy trang sang bên), Right quay lại nội dung; Up và Down đi dọc các mục rồi tới `end`, và menu vẫn mở khi `end` có focus.
- Trang cuộn theo focus và kết thúc với khoảng lề hai bên của màn hình (`spacing.xl`) dưới hàng cuối. Với `scrollMargin`, hàng có focus dừng cách đỉnh và đáy màn hình đúng khoảng đó: `scrollMargin={{ start: 96, end: 160 }}` giữ dòng cuối của hàng phía trên và một phần hàng phía dưới trong tầm nhìn.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, các mục của menu và các hàng của trang nhận hover và click như khi đứng riêng; con lăn và thanh cuộn mặc định của app cuộn trang.

## Trợ năng

Các mục của menu đọc nhãn của chúng, mục hiện tại thêm "current", ở cả hai vị trí.

## Theme token

Các token của [TopNav](/blocks/top-nav) và [SideNav](/blocks/side-nav), thêm `spacing.md` và `spacing.xl`.

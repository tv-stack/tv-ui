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
| `rail` | `NavRailFeature` | | Bên trái, một rail mở ra phủ lên trang: `navRail()`. Xem [Rail phủ lên trang](#rail-phủ-lên-trang). |
| `children` | `Element` | | Các hàng của trang. |
| `first` | `(bar: Element \| undefined) => Element` | | Hàng đầu tiên của trang, được trao thanh menu để tự vẽ đè lên mình: `header` của một [HeroBanner](/blocks/hero), để ảnh của nó chạy lên tới dưới menu. Khi menu ở bên trái, nó không nằm trong trang, và hàng này được trao `undefined`. |

`navPageWidth(position, width)` trả về chiều rộng của trang bên cạnh menu ở `position` trên một stage rộng `width`.

## Rail phủ lên trang

`rail={navRail()}` (từ `@tv-ui/block/nav-layout/rail`, tùy chọn: một layout không dùng nó không mang chút mã nào của nó) vẽ menu bên trái thành một rail mở ra phủ lên trang thay vì đẩy trang sang bên.

<tv-preview name="block/nav-layout/railUsage"></tv-preview>

```tsx
import { NavRailButton, navRail } from "@tv-ui/block/nav-layout/rail";

const rail = navRail({
  expandLabel: "Mở rộng menu",
  collapseLabel: "Thu gọn menu",
});

<NavLayout
  position="left"
  rail={rail}
  items={[
    { id: "home", label: "Trang chủ", icon: HomeIcon },
    { id: "search", label: "Tìm kiếm", icon: SearchIcon },
  ]}
  active="home"
  onActivate={showSection}
  start={<LogoMark />}
  end={
    <NavRailButton icon={SettingsIcon} label="Cài đặt" onPress={openSettings} />
  }
>
  <ContentRail autofocus title="Phổ biến" items={popular} x={64} />
</NavLayout>;
```

- **Thu gọn** (mặc định): một cột rộng `SIDE_NAV_WIDTH` (112) màu `colors.surface` với icon của các mục (hãy cho mỗi mục một `icon`; không có thì hiện chữ cái đầu của nhãn), `start` (logo dạng icon) căn giữa phía trên, cả khối căn giữa theo chiều dọc, và một nút thu/mở (mũi tên) ở dưới cùng. Trang nằm bên cạnh, rộng `navPageWidth("left", width)`, như khi không có rail.
- **Mở**: rail rộng ra `openWidth` (360) phủ lên trang, trang không dịch chuyển, và hiện nhãn cạnh icon của mỗi mục; một lớp phủ (`colors.overlay`) làm tối trang. Chiều rộng, nhãn và lớp phủ chạy theo `motion` (tức thì khi giảm chuyển động).
- Rail mở khi focus ở trong nó. Left từ cột đầu của trang, hoặc một cú click hay chạm vào nút thu/mở, mở nó trên mục của mục hiện tại. Right, Back (Escape), OK trên nút thu/mở, hoặc click hay chạm vào lớp phủ trả focus về trang đúng chỗ cũ và đóng rail; cú bấm lên lớp phủ không bấm gì phía sau. Chọn một mục cũng đóng rail: mục hiện tại trả focus về trang, mục khác để focus cho màn hình của mục đó (`autofocus` của nó).
- Các mục là hàng kiểu nút: mục hiện tại màu `colors.secondary`, mục có focus màu focus của theme (không viền, không phóng to), nền đổi màu khi hover và hiệu ứng bấm khi dùng con trỏ. `NavRailButton` vẽ một hàng cùng kiểu cho `end` (nút cài đặt); nó theo rail chứa nó.
- Cần extension `focusScope` của adapter (các hàm khởi động của `@tv-ui/app` bật sẵn): trang và rail mỗi bên là một `FocusScope`, nghe các phím mà nội dung của nó không dùng.
- **Kính mờ**: `navRail({ backdrop: Backdrop })`, với [Backdrop](/components/backdrop) từ `@tv-ui/component/backdrop` và extension `backdrop` của adapter, vẽ rail thành bản làm mờ của trang phía sau với màu phủ của theme (`backdrop.tint`, nếu không có thì `surface` ở 65%) thay cho `surface` đặc; khi phần làm mờ được vẽ, lớp phủ chỉ giữ `backdrop.scrim` (một nửa) độ đậm. Khi GPU không làm mờ được, hoặc quá chậm, rail là màu đặc và lớp phủ đậm như khi không dùng nó. Đừng dùng trên TV. Rail không dùng nó thì không mang chút code nào của Backdrop.

<tv-preview name="block/nav-layout/railFrosted"></tv-preview>

| Tùy chọn | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `openWidth` | `number` | `360` | Chiều rộng của rail khi mở. |
| `expandLabel` | `string` | `"Expand menu"` | Nhãn nút thu/mở khi thu gọn (hiện khi mở, được đọc lên). Một getter theo kịp việc đổi ngôn ngữ. |
| `collapseLabel` | `string` | `"Collapse menu"` | Nhãn nút thu/mở khi mở, và của lớp phủ. |
| `backdrop` | `(props) => Element` | | `Backdrop`: rail dạng kính mờ (ở trên). |

## Focus và phím remote

- **Ở trên**: Up từ hàng đầu lên thanh menu, Down từ thanh menu quay lại; Left và Right đi dọc các tab rồi tới `end`.
- **Bên trái**: Left từ cột đầu của nội dung mở menu (menu nới rộng để hiện nhãn và đẩy trang sang bên), Right quay lại nội dung; Up và Down đi dọc các mục rồi tới `end`, và menu vẫn mở khi `end` có focus.
- **Bên trái, với `rail`**: Left từ cột đầu của nội dung mở rail phủ lên trang, trên mục hiện tại; Up và Down đi dọc các mục, tới `end` rồi tới nút thu/mở; Right, Back hoặc nút thu/mở đóng rail và trả focus về trang.
- Trang cuộn theo focus và kết thúc với khoảng lề hai bên của màn hình (`sideInset` từ `@tv-ui/core`: `spacing.xl` ở bề rộng 1920, `lg` trên máy tính bảng, `spacing.narrow`, 16 px CSS, trên điện thoại) dưới hàng cuối. Với `scrollMargin`, hàng có focus dừng cách đỉnh và đáy màn hình đúng khoảng đó: `scrollMargin={{ start: 96, end: 160 }}` giữ dòng cuối của hàng phía trên và một phần hàng phía dưới trong tầm nhìn.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, các mục của menu và các hàng của trang nhận hover và click như khi đứng riêng; con lăn và thanh cuộn mặc định của app cuộn trang. Với `rail`, nút thu/mở mở và đóng rail, lớp phủ trên trang đóng rail (và không bấm gì phía sau), và các hàng của rail đổi màu nền khi hover, có hiệu ứng bấm và con trỏ dạng tay.

## Trợ năng

Các mục của menu đọc nhãn của chúng, mục hiện tại thêm "current", ở cả hai vị trí.

## Theme token

Các token của [TopNav](/blocks/top-nav) và [SideNav](/blocks/side-nav), thêm `spacing.md` và `spacing.xl`.

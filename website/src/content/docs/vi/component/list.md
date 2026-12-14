---
title: List
description: Danh sách có style với khoảng cách theo theme.
group: Component
order: 24
---

`List` có style là [List](/base/list) của base với khoảng cách `spacing.md` của theme giữa các mục, để các hàng và cột component có style thẳng hàng với phần còn lại của giao diện. Mọi thứ khác, kể cả điều hướng focus và cuộn, là của List base. `VirtualList` là [VirtualList](/base/list) của base với cùng khoảng cách theo theme.

## Import

```tsx
import { List, VirtualList } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/list/usage"></tv-preview>

```tsx
<List autofocus>
  <Button>Play</Button>
  <Button variant="secondary">Add to list</Button>
  <Button variant="ghost">Trailer</Button>
</List>;
```

Một cột cài đặt với khoảng cách tùy chỉnh:

<tv-preview name="component/list/settings"></tv-preview>

```tsx
<List orientation="vertical" gap={8} wrap>
  <Switch label="Autoplay" />
  <Switch label="Subtitles" />
</List>;
```

## Focus cố định và focus mask

Với `fixedFocus`, focus đứng yên ở một chỗ và hàng cuộn bên dưới nó, và một `FocusMask` vẽ vòng focus một lần cho cả hàng thay vì trên từng mục. Trong ví dụ trực tiếp, hàng trên là một List thường: vòng focus chạy theo các ô. Hàng dưới có `fixedFocus={1}` và một `FocusMask`: qua khỏi chỗ thứ hai, vòng focus đứng yên và chỉ các ô di chuyển; gần hai đầu hàng, nơi không cuộn thêm được nữa, vòng focus trượt.

<tv-preview name="component/list/fixedFocus"></tv-preview>

```tsx
import { FocusMask } from "@tv-ui/component/list/focus-mask";

const [place, setPlace] = createSignal<FocusPlace | null>(null);

<Box height={180}>
  <List fixedFocus={1} onFocusPlace={setPlace}>
    {tiles}
  </List>
  <FocusMask place={place()} />
</Box>;
```

- **Vòng focus đứng yên** khi chỗ của focus không đổi, nên nó không trượt hay chớp khi hàng di chuyển. Nó chỉ trượt tới chỗ mới theo `motion` của theme khi chỗ đó đổi: gần đầu hoặc cuối hàng, hoặc khi focus đi vào hàng.
- **Back** đặt nó vào chỗ ngay lập tức, cùng với hàng, không trượt.
- **Nó ôm sát mục**: vòng focus của theme (`focus.ringWidth` màu `colors.ring`) được vẽ ngay bên ngoài mép của mục, không có khe hở, và góc của nó là `radius` của mục (mặc định `radius.md`) cộng độ dày vòng, nên các đường cong đồng tâm. Một block tự truyền bán kính của các mục của nó (các thẻ của `ContentRail`); hãy truyền `radius` khi các mục của bạn có góc khác. Với theme có `focus.ring` là `"inner"`, vòng được vẽ bên trong mục.
- Nó ẩn khi focus ở ngoài hàng và khi con trỏ đang được dùng, và không có gì phóng to.
- Vẽ các mục không có vòng focus riêng (giữ dáng hover của chúng). Đặt mask sau List, trong một box không có `direction`.
- Nó cần tiện ích `fixedFocus` của adapter (`@tv-ui/adapter-solidtv/fixed-focus`, `@tv-ui/adapter-tvstack/fixed-focus`). Xem [Focus cố định](/base/list#focus-cố-định) để biết hàng di chuyển thế nào.

Một block tự vẽ List của nó nhận mask như một tính năng: `<ContentRail fixedFocus={1} focusMask={focusMask()} />` (xem [ContentRail](/blocks/rail#fixed-focus)). `focusMask(options)` nhận các props của `FocusMask` bên dưới trừ `place`, `x`, `y`, `width` và `height`.

| Prop của `FocusMask` | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `place` | `FocusPlace \| null` | bắt buộc | Thứ mà `onFocusPlace` của List đã báo. `null` ẩn mask. |
| `x`, `y` | `number` | `0` | Chỗ List nằm trong box mà mask dùng chung với nó. |
| `width`, `height` | `number` | của mục | Vẽ vòng focus với kích thước này thay vì của mục đang focus. |
| `radius` | `number` | của các mục trong block, nếu không thì `radius.md` | Bán kính góc của các mục: góc ngoài của vòng là giá trị này cộng độ dày vòng. |
| `motion` | `Motion` | `motion` của theme | Cách vòng focus trượt. |

## Props

Cùng các props như [List của base](/base/list) (`orientation`, `selected`, `scroll`, `fixedFocus`, `onFocusPlace`, `wrap`, `onSelectedChange` và mọi prop của Box); `VirtualList` nhận các props của VirtualList base (`each`, `displaySize`, v.v.). Điểm khác duy nhất:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `gap` | `number` | `spacing.md` (24) | Khoảng cách giữa các mục. `gap` được truyền rõ ràng sẽ thắng. |

## Focus và phím remote

- **Ngang** (mặc định): Left và Right di chuyển focus. **Dọc:** Up và Down.
- Các mục bị vô hiệu hóa sẽ bị bỏ qua.
- Phím mà danh sách không dùng được sẽ được chuyển lên phần tử cha, nên một List dọc chứa các List ngang cho cách điều hướng giống như lưới.
- Khi cuộn tới cuối, danh sách chừa sau mục cuối đúng khoảng nó chừa trước mục đầu: xem [Chỗ cuộn dừng lại](/base/list#chỗ-cuộn-dừng-lại).

## Chuột và con trỏ

Giống như [List của base](/base/list#chuột-và-con-trỏ), khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** đánh dấu mục dưới con trỏ; focus và mục được chọn giữ nguyên. Click chuyển focus tới mục và chọn nó, và các phím mũi tên đi tiếp từ đó.
- **Click** bấm mục đó.
- **Con lăn** di chuyển danh sách đang có focus từng bước như các phím mũi tên: lăn xuống và lăn lên là Down và Up; lăn ngang hoặc vuốt trên trackpad là Right và Left. Một danh sách có [Scroll Bar](/components/scroll-bar) thì cuộn theo từng điểm ảnh dưới con lăn.
- Các mục **bị vô hiệu hóa** bỏ qua hover và click, và con lăn đi qua chúng.
- **Tắt con trỏ:** con trỏ tắt cho tới khi ứng dụng gọi [`usePointer`](/base/pointer); `usePointer({ enabled: false })` hoặc một accessor `enabled` sẽ tắt nó trên toàn ứng dụng. Không có công tắc riêng cho từng component: chỉ component bị vô hiệu hóa mới nằm ngoài tầm với của con trỏ.

## Trợ năng

Danh sách không đọc gì; mỗi mục tự đọc chính nó khi nhận focus.

## Adapter

Chạy được trên mọi adapter; điều hướng và cuộn là của adapter, như với [List của base](/base/list#adapter).

## Theme token

`spacing.md`; focus mask: `focus.ringWidth`, `focus.ring`, `colors.ring`, `radius.md`, `motion.duration`, `motion.easing` (nó không dùng `focus.ringOffset`: nó ôm sát mục).

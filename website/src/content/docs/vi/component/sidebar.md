---
title: Sidebar
description: Thanh điều hướng bên có style, có thể thu lại chỉ còn icon.
group: Component
order: 52
---

`Sidebar` là [Sidebar của base](/base/sidebar) với giao diện của theme: một tấm `surface`, trang hiện tại trên nền `secondary` với chữ `foreground`, mục đang focus có màu nền focus của theme (hoặc có viền, với `focusStyle="ring"`). Trên TV nó thường nằm ở mép trái chỉ với icon (`collapsed="auto"`) và mở ra khi focus đi vào từ nội dung.

## Import

```tsx
import { Sidebar, type SidebarGroup, type SidebarItem } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/sidebar/usage"></tv-preview>

```tsx
const groups: SidebarGroup[] = [
  {
    items: [
      { value: "home", label: "Home" },
      { value: "search", label: "Search" },
      { value: "live", label: "Live TV" },
    ],
  },
  {
    label: "Library",
    items: [
      { value: "list", label: "My list" },
      { value: "downloads", label: "Downloads", badge: 3 },
      { value: "kids", label: "Kids", disabled: true },
    ],
  },
];

<Sidebar
  autofocus
  groups={groups}
  defaultValue="home"
  height={840}
  onValueChange={(page) => navigate(page)}
/>;
```

Cho các mục một `icon` từ icon font của bạn; không có icon thì cột icon hiện chữ cái đầu của nhãn.

### Chỉ hiện icon cho tới khi focus đi vào

<tv-preview name="component/sidebar/autoCollapse"></tv-preview>

```tsx
const [page, setPage] = createSignal("home");

<List gap={48} height={840}>
  <Sidebar
    groups={groups}
    value={page()}
    onValueChange={setPage}
    collapsed="auto"
    height={840}
  />
  <Content page={page()} />
</List>;
```

Trái từ nội dung mở sidebar ở trang hiện tại; Phải quay về nội dung và sidebar thu lại thành icon; khi sidebar mở, nội dung bên cạnh dịch sang để nhường chỗ.

### Header, footer và mục lồng nhau

<tv-preview name="component/sidebar/headerFooter"></tv-preview>

```tsx
<Sidebar
  autofocus
  defaultValue="drama"
  width={420}
  height={840}
  header={({ collapsed }) => (
    <Inert height={96} direction="row" align="center" padding={[0, 24]}>
      <Text fontSize={36}>{collapsed() ? "C" : "Cinema"}</Text>
    </Inert>
  )}
  footer={({ onFocusChange }) => (
    <Button variant="ghost" width={404} onFocusChange={onFocusChange}>
      Settings
    </Button>
  )}
  items={[
    { value: "home", label: "Home" },
    {
      value: "movies",
      label: "Movies",
      items: [
        { value: "action", label: "Action" },
        { value: "drama", label: "Drama" },
        { value: "comedy", label: "Comedy" },
      ],
    },
    {
      value: "shows",
      label: "Shows",
      items: [{ value: "new", label: "New episodes" }],
    },
  ]}
/>;
```

Một nhánh mở bằng Phải hoặc OK và đóng bằng Trái; mũi tên sang phải cho biết nhánh đang đóng và mũi tên xuống cho biết nhánh đang mở, vẽ bằng icon vector nên nằm giữa hàng.

### Luôn thu lại

<tv-preview name="component/sidebar/collapsed"></tv-preview>

```tsx
<Sidebar
  autofocus
  collapsed
  groups={groups}
  defaultValue="search"
  height={840}
/>;
```

### Ở mép phải

`side="right"` đảo các phím của nhánh, cho một bảng tuỳ chọn cạnh trình phát:

<tv-preview name="component/sidebar/right"></tv-preview>

```tsx
<List gap={48} height={840}>
  <Player />
  <Sidebar
    side="right"
    width={420}
    height={840}
    defaultValue="audio"
    items={[
      {
        value: "audio",
        label: "Audio",
        items: [
          { value: "en", label: "English" },
          { value: "es", label: "Spanish" },
        ],
      },
      { value: "subs", label: "Subtitles" },
      { value: "episodes", label: "Episodes", badge: 10 },
    ]}
  />
</List>;
```

## Props

Nhận mọi prop của [Sidebar của base](/base/sidebar#props) trừ `itemStyle`, `itemTransition`, `fontFamily`, `fontSize`, `textColor`, `activeTextColor`, `mutedTextColor`, `focusTextColor` và `duration`, cộng thêm `focusStyle` (`"fill"` hoặc `"ring"`, mặc định `focus.buttons` của theme): `items` hoặc `groups`, `value`, `defaultValue`, `onValueChange`, `collapsed`, `onCollapsedChange`, `expanded`, `defaultExpanded`, `onExpandedChange`, `width` (360), `collapsedWidth` (96), `side`, `header`, `footer`, `autofocus`, `item`, `itemHeight`, `indent`, `words`, và các prop của Box như `height`, `color` và `padding`.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| bình thường | Chữ `colors.mutedForeground` trên tấm `colors.surface`. |
| trang hiện tại (`$pressed`) | Nền `colors.secondary`, chữ `colors.foreground`. |
| `$focus` | Nền `colors.focus`, chữ `colors.focusForeground`; với `focusStyle="ring"`, nền `colors.muted` (`secondary` ở trang hiện tại) và vòng `focus.ringWidth` màu `colors.ring` bên ngoài mục. |
| `$disabled` | Độ mờ 40%. |
| thu lại | Chiều rộng thu về `collapsedWidth` và các nhãn mờ dần trong `motion.duration`. |

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **Lên** / **Xuống** | Di chuyển giữa các mục xuyên qua các nhóm. |
| **Home** / **End** | Mục đầu tiên hoặc cuối cùng. |
| **OK** | Đi tới trang, hoặc mở hay đóng một nhánh. |
| **Phải** | Mở một nhánh hoặc đi vào nó; trên mục thường, quay về nội dung. |
| **Trái** | Đóng một nhánh hoặc về mục cha. |

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), dáng của hàng có focus cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy: **hover** đánh dấu một mục, **click** chuyển focus tới nó (mở sidebar `"auto"`) và đi tới trang hoặc mở/đóng nhánh, và **cuộn chuột** di chuyển giữa các mục.

## Cảm ứng

**Chạm** hoạt động như click.

## Trợ năng

Các mục đọc `"Drama, current page"`, `"Movies, expanded"`, `"Downloads, 3"`. `words` dịch câu đọc lên.

## Adapter

Chạy trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) và theme token. Với `@tv-ui/adapter-solidtv`, góc bo được vẽ qua các shader mặc định của @solidtv/solid (`registerDefaultShaders`).

## Theme token

`colors.surface`, `secondary`, `muted`, `foreground`, `mutedForeground`, `ring`; `typography.fontFamily`, `md`; `spacing.xs`, `md`; `radius.md`; `focus.ringWidth`; `motion.duration`, `motion.easing`.

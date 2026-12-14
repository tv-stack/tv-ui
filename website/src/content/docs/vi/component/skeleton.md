---
title: Skeleton
description: Khung giữ chỗ khi tải có style cho chữ, poster, avatar và các hàng đang tải.
group: Component
order: 28
---

`Skeleton` là một khung giữ chỗ khi tải có style, màu secondary của theme: một khối, một hình tròn hoặc một dòng chữ nhấp nháy (hoặc lấp lánh) cho tới khi nội dung tới. `SkeletonText` là một đoạn gồm nhiều dòng. Cả hai được xây dựng trên [Skeleton](/base/skeleton) của base.

Màu này là `skeletonColor(theme)` (từ `@tv-ui/component`): mọi khung giữ chỗ khi tải trong kit đều dùng nó, nên một [Image](/components/image) và một [Card](/blocks/card#loading) hiện cùng màu này khi ảnh của chúng đang tải, và [trạng thái đang tải](/blocks/states) vẽ các hàng của nó bằng màu này. Hãy dùng nó cho khung giữ chỗ của riêng bạn.

## Import

```tsx
import { Skeleton, SkeletonText } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/skeleton/usage"></tv-preview>

```tsx
<Skeleton width={480} height={270} />;
```

### Hình dạng

`rect` (mặc định) có góc bo của theme; `circle` là một avatar có đường kính bằng `width`; `text` là một dòng cao bằng cỡ chữ `size` mà nó đại diện:

<tv-preview name="component/skeleton/shapes"></tv-preview>

```tsx
<Skeleton shape="circle" width={120} />
<Skeleton width={320} height={180} />
<Skeleton shape="text" width={360} />
```

### Chữ

`SkeletonText` giãn các dòng như cỡ chữ, dòng cuối rộng 60%:

<tv-preview name="component/skeleton/text"></tv-preview>

```tsx
<SkeletonText lines={4} width={800} />;
```

### Một thẻ

Trên một bề mặt, `variant="subtle"` giảm một nửa độ đậm:

<tv-preview name="component/skeleton/card"></tv-preview>

```tsx
<Box
  direction="row"
  gap={32}
  align="center"
  padding={32}
  radius={20}
  color="#171717ff"
>
  <Skeleton shape="circle" width={120} variant="subtle" />
  <Box direction="column" gap={16}>
    <Skeleton shape="text" size="lg" width={420} variant="subtle" />
    <SkeletonText lines={2} size="sm" width={520} variant="subtle" />
  </Box>
</Box>;
```

### Shimmer

<tv-preview name="component/skeleton/shimmer"></tv-preview>

```tsx
<Skeleton animation="shimmer" width={320} height={180} />;
```

### Một hàng mà remote di chuyển được

Các khung giữ chỗ `focusable` nhận focus với viền của theme, để người dùng di chuyển dọc hàng trước khi poster tải xong. Poster thay thế khung đang được focus sẽ nhận lại focus:

<tv-preview name="component/skeleton/rail"></tv-preview>

```tsx
<List gap={32}>
  <For each={titles}>
    {(title, i) => (
      <Show
        when={loaded()}
        fallback={
          <Skeleton
            focusable
            label={`Loading ${title}`}
            width={240}
            height={135}
            onFocusChange={(on) => on && setFocused(i())}
          />
        }
      >
        <Button autofocus={focused() === i()} variant="secondary" width={240}>
          {title}
        </Button>
      </Show>
    )}
  </For>
</List>;
```

### Từ khung giữ chỗ tới nội dung

Cho khung giữ chỗ kích thước của nội dung, để không có gì xê dịch khi nội dung tới:

<tv-preview name="component/skeleton/loaded"></tv-preview>

```tsx
<Show when={synopsis()} fallback={<SkeletonText lines={3} width={800} />}>
  <Text fontSize={30} lineHeight={40} width={800}>
    {synopsis()}
  </Text>
</Show>;
```

## Props

### `Skeleton`

Nhận mọi prop của [Skeleton base](/base/skeleton#props) trừ `color`, `highlight` và `style`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `shape` | `"rect" \| "circle" \| "text"` | `"rect"` | Một khối bo góc `radius.md`, một hình tròn (cao bằng `width`), hoặc một dòng cao `typography[size].fontSize` bo góc `radius.sm`. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ mà dòng `text` đại diện. |
| `variant` | `"default" \| "subtle"` | `"default"` | `subtle` đậm một nửa, dùng trên bề mặt. |
| `animation` | `"pulse" \| "shimmer" \| "none"` | `"pulse"` | Xem [Skeleton base](/base/skeleton#hiệu-ứng). |
| `focusable` | `boolean` | `false` | Nhận focus, có viền. |
| `label` | `string` | `"Loading"` | Với `focusable`, thứ được đọc. |
| `width`, `height` | `number` | | Kích thước của khung giữ chỗ. |

### `SkeletonText`

Nhận mọi prop của `Skeleton` trừ `shape`, `height`, `children` và `focusable`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `lines` | `number` | `3` | Số dòng. |
| `width` | `number` | `640` | Độ rộng của mọi dòng. |
| `lastLine` | `number` | `0.6` | Độ rộng của dòng cuối, theo tỉ lệ `width`. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| pulse | `colors.secondary`, độ trong suốt từ 100% xuống 50% rồi trở lại mỗi 2 giây. |
| shimmer | Một dải `colors.foreground` ở 8% đi qua khối. |
| `$focus` (với `focusable`) | Viền `focus.ringWidth` màu `colors.ring`. Không phóng to: kích thước giữ nguyên nên không có gì xung quanh dịch chuyển. Theme có `focus.scale` lớn hơn 1 sẽ làm nó to lên ([Theme](/components/theme)). |
| giảm chuyển động | Shimmer thành nhấp nháy. |

## Focus và phím remote

- Khung giữ chỗ không nhận focus trừ khi có `focusable`. Khi đó chúng là đích focus trong [List](/components/list) của mình: các phím mũi tên di chuyển dọc chúng; Enter không làm gì trừ khi bạn truyền `onPress`.
- Khi nội dung tới, đặt `autofocus` cho phần tử ở chỗ của khung đang được focus.

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), hover lên một khung giữ chỗ focusable sẽ hiện giao diện hover; click sẽ chuyển focus tới nó. Các khung khác bỏ qua con trỏ.

## Trợ năng

Khung giữ chỗ focusable được đọc là `label` của nó: hãy gọi tên phần tử (`"Loading Dune"`). Thông báo cả màn hình đã tải xong bằng `useAnnounce()` thay vì cho từng khung. Pulse được giữ khi chuyển động được giảm; shimmer thành pulse.

## Adapter

Chạy trên mọi adapter. Với `@tv-ui/adapter-solidtv`, góc bo và viền focus được vẽ qua các shader mặc định của @solidtv/solid (`registerDefaultShaders`).

## Theme token

`colors.secondary`, `foreground` (dải shimmer), `ring`; `radius.sm`, `md`, `full`; `typography.sm`, `md`, `lg` (hình dạng `text` và khoảng cách của `SkeletonText`); `focus.ringWidth`, `focus.scale`; `motion.duration`, `motion.easing`, `motion.reduced`.

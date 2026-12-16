---
title: Highlight
description: Ghi chú nổi bật cho văn bản chưa có style với bảy kiểu — highlight, circle, box, bracket, crossed-off, strike-through và underline.
group: Base
order: 54
---

`Highlight` vẽ ghi chú chưa có style quanh hoặc đè lên văn bản thường hay bất kỳ phần tử nào, theo bảy kiểu: `"highlight"`, `"circle"`, `"box"`, `"bracket"`, `"crossed-off"`, `"strike-through"` và `"underline"`. Văn bản thường được đo bằng `measureText` của adapter (tự xuống dòng khi có `width`); phần tử con được đo qua `onLayout`. Hiệu ứng vẽ dần chạy trên đồng hồ khung hình dùng chung, tự huỷ đăng ký khi vẽ xong và bỏ qua ngay khi `animated={false}` hoặc chế độ giảm chuyển động bật.

## Import

```tsx
import { Highlight } from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/highlight/usage"></tv-preview>

```tsx
<Highlight
  type="highlight"
  color="#3b82f655"
  textColor="#fafafaff"
  radius={6}
>
  Highlight
</Highlight>
<Highlight type="circle" color="#f59e0bff" textColor="#fafafaff">
  Circle
</Highlight>
<Highlight type="box" color="#3b82f6ff" textColor="#fafafaff" radius={6}>
  Box
</Highlight>
<Highlight type="bracket" color="#16a34aff" textColor="#fafafaff">
  Bracket
</Highlight>
<Highlight type="crossed-off" color="#dc2626ff" textColor="#fafafaff">
  Crossed-off
</Highlight>
<Highlight type="strike-through" color="#dc2626ff" textColor="#fafafaff">
  Strike-through
</Highlight>
<Highlight type="underline" color="#3b82f6ff" textColor="#fafafaff">
  Underline
</Highlight>
```

### Khoảng đệm, nét vẽ và phần tử tuỳ chỉnh

`children` cũng có thể là bất kỳ phần tử nào: `Highlight` đo khung layout của nó qua `onLayout` rồi vẽ ghi chú xung quanh.

<tv-preview name="base/highlight/options"></tv-preview>

```tsx
<Highlight
  type="bracket"
  brackets="left"
  color="#3b82f6ff"
  strokeWidth={4}
  padding={[6, 14]}
  animated={false}
>
  Left bracket
</Highlight>
<Highlight
  type="underline"
  color="#f59e0bff"
  strokeWidth={5}
  animated={false}
>
  Thick underline
</Highlight>
<Highlight
  type="box"
  color="#3b82f6ff"
  radius={8}
  padding={[6, 12]}
  animated={false}
>
  <Box direction="row" align="center" gap={8}>
    <Box width={12} height={12} radius={6} color="#16a34aff" />
    <Text fontSize={30} lineHeight={40}>
      Custom child
    </Text>
  </Box>
</Highlight>
```

## Props

Nhận mọi prop của [Box](/base/host#box) trừ `children`, `color`, `padding`, `radius`, `direction`, `justify` và `align`, thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string \| Element` | bắt buộc | Văn bản thường hoặc phần tử tuỳ chỉnh cần đánh dấu. |
| `type` | `"highlight" \| "circle" \| "box" \| "bracket" \| "crossed-off" \| "strike-through" \| "underline"` | `"highlight"` | Kiểu ghi chú cần vẽ. |
| `brackets` | `"left" \| "right" \| "both"` | `"both"` | Phía vẽ dấu ngoặc khi `type="bracket"`. |
| `color` | `Color` | `"#ffffff44"` cho `"highlight"`, còn lại `"#ffffffff"` | Màu nền tô hoặc nét vẽ. |
| `strokeWidth` | `number` | `3` | Độ dày nét tính bằng pixel stage cho các kiểu nét vẽ. |
| `padding` | `number \| [v, h] \| [t, r, b, l]` | theo `type` | Khoảng đệm quanh nội dung được đánh dấu. |
| `radius` | `number` | `0` | Bo góc cho nền `"highlight"` và viền `"box"`. |
| `active` | `boolean` | `true` | Hiện hoặc ẩn ghi chú. |
| `animated` | `boolean` | `true` | Chạy hiệu ứng vẽ dần khi bật; `false` vẽ ngay lập tức. |
| `duration` | `number` | `400` | Thời gian vẽ dần, tính bằng mili giây. |
| `delay` | `number` | `0` | Độ trễ trước khi bắt đầu vẽ, tính bằng mili giây. |
| `easing` | `Easing` | `"ease-out"` | Đường cong easing cho hiệu ứng vẽ dần. |
| `textColor` | `Color` | của adapter | Màu chữ khi `children` là văn bản thường. |
| `fontFamily`, `fontSize`, `lineHeight` | `string`, `number`, `number` | `30`, `Math.round(fontSize * 4 / 3)` | Thiết lập phông chữ khi `children` là văn bản thường. |
| `maxLines` | `number` | | Khi có `width` và văn bản thường, giới hạn số dòng xuống dòng. |

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| `active` | Vẽ dần ghi chú từ tiến độ 0 đến 1 trong `duration` sau `delay`, rồi đứng yên. |
| `active={false}` | Chỉ hiển thị nội dung, không có ghi chú và không đăng ký đồng hồ khung hình. |
| giảm chuyển động, `animated={false}` | Vẽ trọn vẹn ngay lập tức, không chạy vòng lặp khung hình. |

## Focus và phím remote

Highlight không nhận focus và không xử lý phím.

## Chuột và con trỏ

Không xử lý con trỏ: hover và click đi xuyên qua.

## Trợ năng

- Không chỉ dựa vào màu sắc hay hình dạng nét để truyền đạt ý nghĩa; hãy giữ văn bản tự nó rõ ràng.
- Tôn trọng giảm chuyển động (qua `reducedMotion` của adapter hoặc `motion.reduced` của theme).

## Adapter

Chạy trên mọi adapter: box, chữ, vùng cắt, `measureText`, `onLayout` và đồng hồ vòng lặp dùng chung. `"circle"` và `"crossed-off"` dùng `HostImage` với `svg` (extension `image` của adapter) để nét vẽ sắc nét theo tỉ lệ điểm ảnh, và tự hạ về các box thường khi adapter không có hình ảnh.

## Theme token

Không có. [Highlight có style](/components/highlight) đọc màu sắc, kiểu chữ, bo góc và chuyển động từ theme.

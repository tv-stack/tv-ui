---
title: Label
description: Nhãn chữ không style, với dấu bắt buộc, chữ phụ, tô sáng chỗ khớp, che giấu và xuống dòng.
group: Base
order: 45
---

`Label` vẽ một đoạn chữ ngắn: tên một trường kèm dấu bắt buộc và gợi ý (`(optional)`), một tiêu đề có phần khớp tìm kiếm được tô sáng, một số dư ẩn sau các dấu chấm, hay một mô tả xuống dòng theo độ rộng và cắt sau vài dòng.

## Import

```tsx
import { Label } from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/label/usage"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Label
    textColor="#fafafaff"
    secondaryColor="#a3a3a3ff"
    requiredColor="#ef4444ff"
    required
    secondary="(work or personal)"
  >
    Email
  </Label>
  <Label textColor="#fafafaff" highlight="exp" highlightBackground="#3b82f688">
    The Expanse: Expedition
  </Label>
  <Label textColor="#a3a3a3ff" width={600} maxLines={2} fontSize={26}>
    A marine biologist and her daughter follow a pod of humpback whales across
    the Pacific, over one long year at sea.
  </Label>
</Box>;
```

`highlight` đánh dấu mọi chỗ khớp, không phân biệt hoa thường, như chuỗi tìm `exp` cho thấy ở đây; với `highlightPrefix`, chỉ chỗ khớp ở ngay đầu chữ mới được tính. `masked` thay chữ bằng `maskChar`, giữ nguyên khoảng trắng.

## Props

Mọi prop của [Box](/base/host#box) trừ `children`, `direction`, `justify` và `align`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | | Chữ. |
| `secondary` | `string` | | Chữ phía sau, màu `secondaryColor`. |
| `required` | `boolean` | `false` | Thêm `requiredMark` sau chữ. |
| `requiredMark` | `string` | `"*"` | Dấu bắt buộc. |
| `highlight` | `string` | | Tô sáng mọi chỗ khớp với chuỗi này. |
| `highlightPrefix` | `boolean` | `false` | Chỉ tính chỗ khớp ở đầu chữ. |
| `caseSensitive` | `boolean` | `false` | Phân biệt hoa thường. |
| `masked` | `boolean` | `false` | Ẩn chữ sau `maskChar`. |
| `maskChar` | `string` | `"•"` | Ký tự che. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Căn các dòng trong `width`. |
| `width` | `number` | | Xuống dòng ở độ rộng này. Không có, mỗi `\n` một dòng. |
| `maxLines` | `number` | | Với `width`, nhiều nhất bấy nhiêu dòng, dòng cuối cắt bằng `…` sau mọi ký tự còn vừa (không bao giờ tách đôi một ký tự). |
| `fontFamily` | `string` | | Font. |
| `fontSize` | `number` | `30` | Cỡ chữ. |
| `lineHeight` | `number` | `fontSize * 4 / 3` | Khoảng cách giữa các dòng. |
| `textColor` | `Color` | | Màu chữ. |
| `secondaryColor` | `Color` | | Màu chữ phụ. |
| `requiredColor` | `Color` | | Màu dấu bắt buộc. |
| `highlightColor` | `Color` | `textColor` | Màu chữ được tô sáng. |
| `highlightBackground` | `Color` | | Nền phía sau chữ được tô sáng. |

`highlightRuns(text, query, options)` và `maskText(text, char)` từ `@tv-ui/core` cho ra các phần tương tự cho chữ của riêng bạn.

## Focus và phím remote

Không có: label không nhận focus.

## Chuột và con trỏ

Tự nó không có.

## Trợ năng

Label chỉ được vẽ, không được đọc. Hãy cho control mà nó đặt tên cùng câu chữ trong `label`, và thêm `", required"` cho trường bắt buộc. Đừng bao giờ đặt giá trị bị che vào label.

## Adapter

Được dựng từ box và text, đo bằng `useMeasureText()`: chạy trên mọi adapter.

## Theme token

Không có. [Label](/components/label) có style đọc theme.

---
title: Collapsible
description: Các mục thu gọn / mở rộng và Accordion có kiểu dáng theo theme với nền focus và hiệu ứng tuỳ chọn.
group: Component
order: 70
---

`Collapsible` và `Accordion` vẽ các mục bảng thuộc tính với dấu đóng mở (icon vector cộng hoặc trừ, nằm giữa nút), vùng phụ bên phải tuỳ chọn, nền focus kiểu nút bấm và chuyển động mờ dần từ `theme.motion`. Xây dựng trên [Collapsible](/base/collapsible) của base.

## Import

```tsx
import { Accordion, Collapsible } from "@tv-ui/component";
// hoặc subpath opt-in:
import { Accordion, Collapsible } from "@tv-ui/component/collapsible";
```

## Cách dùng

<tv-preview name="component/collapsible/usage"></tv-preview>

```tsx
<Box direction="column" gap={16}>
  <Collapsible title="Transform" width={480} defaultOpen autofocus>
    <Text>X: 0, Y: 0, Width: 1920, Height: 1080</Text>
  </Collapsible>
  <Collapsible title="Effects" width={480} variant="bordered">
    <Text>Blur and color grading controls.</Text>
  </Collapsible>
</Box>;
```

### Accordion

Gom nhiều mục thuộc tính với chế độ mở một mục (mặc định) hoặc `multiple`:

<tv-preview name="component/collapsible/accordion"></tv-preview>

```tsx
<Accordion
  width={480}
  defaultValue={["transform"]}
  autofocus
  items={[
    {
      value: "transform",
      label: "Transform",
      content: <Text>Position, size and rotation</Text>,
    },
    {
      value: "appearance",
      label: "Appearance",
      content: <Text>Fill, stroke and opacity</Text>,
    },
    {
      value: "audio",
      label: "Audio",
      content: <Text>Volume and fade curves</Text>,
    },
  ]}
/>;
```

## Props

Mọi prop của [base Collapsible / Accordion](/base/collapsible) ngoại trừ các slot cấp thấp, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | — | Tiêu đề mục (chỉ `Collapsible`), cũng dùng làm `label`. |
| `trailing` | `Element` | — | Phần tử phụ bên phải tiêu đề (`Collapsible`). |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Mật độ chữ tiêu đề. |
| `variant` | `"default" \| "ghost" \| "bordered"` | `"default"` | Kiểu khung hiển thị. |
| `focusStyle` | `"fill" \| "ring"` | `theme.focus.buttons` | Kiểu focus cho tiêu đề (mặc định `"fill"`). |
| `animated` | `boolean` | `true` | Chuyển động hiện nội dung theo `theme.motion`. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Nền `colors.surface` (trong suốt với `ghost`), viền `colors.border` với `bordered`. |
| `$hover` | Nền `colors.muted`. |
| `$focus` | Nền `colors.focus` cùng chữ `colors.focusForeground` (`focusStyle="fill"`), hoặc vòng ngoài `focusRing(theme)` (`"ring"`), `scale: focus.scale` (1). |
| `$disabled` | `alpha: 0.4`. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **OK** / Enter, **Space** | Đóng hoặc mở mục đang focus. |
| **Up** / **Down** | Di chuyển giữa các mục và control đang mở. |
| **Home** / **End** | Nhảy tới tiêu đề đầu hoặc cuối khả dụng trong `Accordion`. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), di chuột làm nổi tiêu đề và click để đóng mở.

## Khả năng tiếp cận

Đọc `"<title>, expanded"` hoặc `"<title>, collapsed"`.

## Adapter

Hoạt động trên mọi adapter.

## Token của theme

`colors.surface`, `colors.background`, `colors.muted`, `colors.border`, `colors.foreground`, `colors.mutedForeground`, `colors.focus`, `colors.focusForeground`, `colors.ring`, `radius.sm`, `spacing.xs`, `spacing.sm`, `typography.sm`, `typography.md`, `typography.lg`, `focus.scale`, `focus.buttons`, `focus.ringWidth`, `focus.ringOffset`, `motion.duration`, `motion.easing`.

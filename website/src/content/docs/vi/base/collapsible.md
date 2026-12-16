---
title: Collapsible
description: Các mục có thể thu gọn / mở rộng và Accordion đơn hoặc đa mục, chưa có kiểu dáng.
group: Base
order: 50
---

`Collapsible` ghép một tiêu đề lấy được focus với phần nội dung có thể đóng mở bằng OK (Enter), Space hoặc click. `Accordion` xếp nhiều mục đóng mở theo chiều dọc trong một danh sách focus với chế độ mở một mục hoặc nhiều mục cùng lúc và điều hướng Home / End. Nội dung khi đóng mặc định bị gỡ khỏi cây để phím mũi tên không đi vào phần tử ẩn.

## Import

```tsx
import { Accordion, Collapsible } from "@tv-ui/base";
// hoặc subpath opt-in:
import { Accordion, Collapsible } from "@tv-ui/base/collapsible";
```

## Cách dùng

<tv-preview name="base/collapsible/usage"></tv-preview>

```tsx
<Collapsible
  width={480}
  defaultOpen
  autofocus
  label="Transform"
  triggerHeight={56}
  trigger={(s) => <Text>{`${s.open ? "–" : "+"}  Transform`}</Text>}
>
  <Text>Position, scale and rotation controls.</Text>
</Collapsible>;
```

### Accordion

`Accordion` quản lý danh sách các mục đang mở theo chiều dọc. Đặt `multiple` để mở nhiều mục cùng lúc:

<tv-preview name="base/collapsible/accordion"></tv-preview>

```tsx
<Accordion
  width={480}
  gap={12}
  defaultValue={["transform"]}
  autofocus
  triggerHeight={54}
  renderTrigger={(item, s) => (
    <Text>{`${s.open ? "–" : "+"}  ${item.label}`}</Text>
  )}
  items={[
    {
      value: "transform",
      label: "Transform",
      content: <Text>X: 0, Y: 0, Scale: 100%</Text>,
    },
    {
      value: "effects",
      label: "Effects",
      content: <Text>Blur: 0px, Opacity: 100%</Text>,
    },
    { value: "audio", label: "Audio", content: <Text>Gain: 0 dB</Text> },
  ]}
/>;
```

## Props

### Collapsible

Mọi prop của [Box](/base/host#box) ngoại trừ `children` và `direction`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `open` | `boolean` | — | Trạng thái mở được kiểm soát. |
| `defaultOpen` | `boolean` | `false` | Trạng thái mở ban đầu khi không kiểm soát. |
| `onOpenChange` | `(open: boolean) => void` | — | Gọi khi tiêu đề đóng mở. |
| `disabled` | `boolean` | `false` | Ngăn đóng mở và làm mờ tiêu đề. |
| `label` | `string` | `""` | Nhãn hỗ trợ đọc màn hình cho tiêu đề. |
| `words` | `CollapsibleWords` | `{ expanded: "expanded", collapsed: "collapsed" }` | Từ trạng thái nối sau `label`. |
| `trigger` | `Element \| ((state: CollapsibleTriggerState) => Element)` | — | Nội dung tiêu đề hoặc hàm vẽ theo trạng thái. |
| `triggerStyle` | `BoxStyleSheet` | — | Bảng kiểu cho focusable tiêu đề. |
| `triggerTransition` | `BoxProps["transition"]` | — | Chuyển động của tiêu đề. |
| `triggerHeight` | `number` | — | Chiều cao tiêu đề. |
| `contentProps` | `OmitProps<BoxProps, "children">` | — | Prop thêm cho hộp bọc nội dung. |
| `motion` | `Motion` | — | Chuyển động mờ dần tuỳ chọn cho nội dung (tôn trọng giảm chuyển động). |
| `unmountOnClose` | `boolean` | `true` | Gỡ phần tử bên trong khi đóng. |
| `onTriggerKeyDown` | `(event: HostKeyEvent) => boolean \| void` | — | Xử lý phím trước khi Space đóng mở. |
| `autofocus` | `boolean` | `false` | Focus vào tiêu đề khi gắn. |

### Accordion

Mọi prop của [Box](/base/host#box) ngoại trừ `children` và `direction`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `readonly AccordionItem[]` | — | Các mục gồm `value`, `label`, `trailing`, `disabled` và `content`. |
| `value` | `readonly string[]` | — | Danh sách mục đang mở được kiểm soát. |
| `defaultValue` | `readonly string[]` | `[]` | Danh sách mục mở ban đầu. |
| `onValueChange` | `(value: string[]) => void` | — | Gọi khi bất kỳ mục nào đổi trạng thái. |
| `multiple` | `boolean` | `false` | Cho phép mở nhiều mục cùng lúc. |
| `collapsible` | `boolean` | `true` | Ở chế độ mở một mục, cho phép đóng mục đang mở. |
| `renderTrigger` | `(item: AccordionItem, state: CollapsibleTriggerState) => Element` | — | Hàm vẽ tiêu đề cho từng mục. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Các khoá cơ sở trong `triggerStyle`. |
| `$focus` | Khi tiêu đề đang giữ focus. |
| `$pressed` | Khi mục đang mở. |
| `$disabled` | Khi `disabled` là true. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **OK** / Enter, **Space** | Đóng hoặc mở tiêu đề đang focus. |
| **Up** / **Down** | Di chuyển giữa các tiêu đề và control đang mở trong `Accordion`. |
| **Home** / **End** | Nhảy tới tiêu đề đầu hoặc cuối khả dụng trong `Accordion`. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), click vào tiêu đề sẽ focus và đóng mở mục đó.

## Khả năng tiếp cận

Mỗi tiêu đề đọc `"<label>, expanded"` hoặc `"<label>, collapsed"` qua `collapsibleLabel`.

## Adapter

Hoạt động trên mọi adapter. Tôn trọng `reducedMotion` khi đặt `motion`.

## Token của theme

Không có. [Collapsible](/components/collapsible) có kiểu dáng đọc từ theme.

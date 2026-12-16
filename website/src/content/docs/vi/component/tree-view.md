---
title: Tree View
description: Cây phân cấp theo theme cho danh sách lớp, mục lục và tệp với chọn nhiều mục và nút thao tác cuối hàng.
group: Component
order: 72
---

`TreeView` vẽ cây phân cấp cho lớp, rãnh hoặc tệp với nền surface và nền chọn theo theme, nền focus kiểu nút bấm (không phóng to), thụt lề và vùng nút phụ cuối hàng tuỳ chọn. Xây dựng trên [Tree View](/base/tree-view) của base.

## Import

```tsx
import { TreeView } from "@tv-ui/component";
// hoặc subpath opt-in:
import { TreeView } from "@tv-ui/component/tree-view";
```

## Cách dùng

<tv-preview name="component/tree-view/usage"></tv-preview>

```tsx
const [selected, setSelected] = createSignal("title");
<TreeView
  width={380}
  items={layers}
  value={selected()}
  onValueChange={setSelected}
  defaultExpanded={["scene"]}
  autofocus
/>;
```

### Chọn nhiều mục và nút thao tác cuối hàng

Dùng `selectionMode="multiple"` cùng `trailing` cho cây lớp trong trình dựng có nút khoá hoặc ẩn/hiện:

<tv-preview name="component/tree-view/multiAndTrailing"></tv-preview>

```tsx
<TreeView
  width={420}
  size="sm"
  items={layers}
  selectionMode="multiple"
  selected={selected()}
  onSelectedChange={setSelected}
  defaultExpanded={["scene"]}
  trailingWidth={84}
  autofocus
  trailing={(item) => (
    <Button size="sm" variant="ghost" onPress={() => toggleLock(item.value)}>
      {locked().includes(item.value) ? "Locked" : "Lock"}
    </Button>
  )}
/>;
```

## Props

Mọi prop của [base Tree View](/base/tree-view) ngoại trừ các prop kiểu hàng và màu chữ cấp thấp, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Mật độ cỡ chữ và chiều cao hàng. |
| `focusStyle` | `"fill" \| "ring"` | `theme.focus.buttons` | Kiểu focus cho hàng (mặc định `"fill"`). |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Hàng trong suốt (hoặc `colors.muted` khi chọn) trong khung `colors.surface`. |
| `$hover` | Nền `colors.surface` (hoặc `colors.secondary` khi chọn). |
| `$focus` | Nền `colors.focus` với chữ `colors.focusForeground` (`"fill"`), hoặc vòng ngoài `focusRing(theme)` (`"ring"`), `scale: focus.scale` (1). |
| `$disabled` | `alpha: 0.4`. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Di chuyển giữa các hàng đang hiển thị. |
| **Right** | Mở nhánh, đi vào mục con đầu hoặc sang các nút `trailing`. |
| **Left** | Đóng nhánh đang mở hoặc quay về hàng cha. |
| **OK** / Enter | Chọn hàng đang focus. |
| **Space** | Đóng mở nhánh. |
| **Home** / **End** | Nhảy tới hàng đầu hoặc cuối khả dụng. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), click dấu đóng mở để bung/thu nhánh, click vào hàng để chọn (`Ctrl`/`Cmd` bật tắt, `Shift` chọn dải ở chế độ `"multiple"`), và click trực tiếp vào nút cuối hàng.

## Khả năng tiếp cận

Đọc `"<label>, level <N>, expanded/collapsed, selected"`.

## Adapter

Hoạt động trên mọi adapter.

## Token của theme

`colors.surface`, `colors.muted`, `colors.secondary`, `colors.foreground`, `colors.mutedForeground`, `colors.focus`, `colors.focusForeground`, `colors.ring`, `radius.sm`, `radius.md`, `spacing.xs`, `spacing.md`, `typography.sm`, `typography.md`, `typography.lg`, `focus.scale`, `focus.buttons`, `focus.ringWidth`, `focus.ringOffset`, `motion.duration`, `motion.easing`.

---
title: Split Pane
description: Khung chia hai vùng có kiểu dáng theo theme, thanh nắm ở giữa và con trỏ kéo đổi kích thước.
group: Component
order: 69
---

`SplitPane` xếp hai vùng song song hoặc trên dưới với thanh chia theo theme và vạch nắm ở giữa. Kéo bằng chuột hiển thị `col-resize` hoặc `row-resize`; khi focus thanh chia có thể điều chỉnh bằng phím mũi tên. Xây dựng trên [Split Pane](/base/split-pane) của base.

## Import

```tsx
import { SplitPane } from "@tv-ui/component";
// hoặc subpath opt-in:
import { SplitPane } from "@tv-ui/component/split-pane";
```

## Cách dùng

<tv-preview name="component/split-pane/usage"></tv-preview>

```tsx
const [size, setSize] = createSignal(280);
<SplitPane
  width={760}
  height={260}
  size={size()}
  onSizeChange={setSize}
  minSize={140}
  maxSize={560}
  autofocus
  first={
    <Box width={760} height={260} padding={20} color={theme.colors.surface}>
      <Text>{`Layers (${size()}px)`}</Text>
    </Box>
  }
  second={
    <Box width={760} height={260} padding={20} color={theme.colors.muted}>
      <Text>Stage</Text>
    </Box>
  }
/>;
```

### Chia dọc

Đặt `orientation="vertical"` để chia theo chiều dọc (ví dụ khung xem trước phía trên thanh thời gian):

<tv-preview name="component/split-pane/vertical"></tv-preview>

```tsx
<SplitPane
  orientation="vertical"
  width={720}
  height={320}
  defaultSize={170}
  minSize={90}
  minSecondSize={90}
  autofocus
  first={
    <Box width={720} height={320} padding={20} color={theme.colors.surface} />
  }
  second={
    <Box width={720} height={320} padding={20} color={theme.colors.muted} />
  }
/>;
```

## Props

Mọi prop của [base Split Pane](/base/split-pane) ngoại trừ `handleStyle` và `handle`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `handleColor` | `Color` | `colors.border` | Màu nền thanh chia lúc bình thường. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Nền `handleColor` (`colors.border`), vạch nắm `colors.mutedForeground`. |
| `$hover` | Nền `colors.mutedForeground`. |
| `$focus` | Nền `colors.focus`, vạch nắm `colors.focusForeground`, `scale: focus.scale` (1). |
| `$pressed` | Nền `colors.ring`, vạch nắm `colors.focusForeground`. |
| `$disabled` | `alpha: 0.4`. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Left** / **Right** | Đổi kích thước hai vùng ngang theo `step` (`16` px). |
| **Up** / **Down** | Đổi kích thước hai vùng dọc theo `step` (`16` px). |
| **Shift** + mũi tên, **Page Up** / **Page Down** | Đổi kích thước theo `largeStep` (`64` px). |
| **Home** / **End** | Nhảy tới kích thước nhỏ nhất hoặc lớn nhất cho phép. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), di chuột lên hiện `col-resize` hoặc `row-resize`, và kéo sẽ giữ con trỏ đổi kích thước trên toàn canvas cho tới khi thả (cần extension `desktop` của adapter).

## Khả năng tiếp cận

Đọc `"<label>, <N>%"` khi focus và sau mỗi bước bàn phím.

## Adapter

Hoạt động trên mọi adapter.

## Token của theme

`colors.border`, `colors.mutedForeground`, `colors.focus`, `colors.focusForeground`, `colors.ring`, `spacing.xs`, `focus.scale`.

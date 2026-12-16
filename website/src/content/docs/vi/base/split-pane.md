---
title: Split Pane
description: Khung chia hai vùng có thể kéo đổi kích thước bằng con trỏ hoặc phím mũi tên, chưa có kiểu dáng.
group: Base
order: 49
---

`SplitPane` chia một hộp thành hai vùng có cắt biên ngăn cách bởi thanh chia lấy được focus. Kéo thanh chia bằng con trỏ sẽ hiển thị con trỏ `col-resize` hoặc `row-resize` và thay đổi kích thước mượt mà; khi focus vào thanh chia có thể điều chỉnh bằng phím mũi tên, Shift+mũi tên, Page Up / Page Down, Home và End.

## Import

```tsx
import { SplitPane } from "@tv-ui/base";
// hoặc subpath opt-in:
import { SplitPane } from "@tv-ui/base/split-pane";
```

## Cách dùng

<tv-preview name="base/split-pane/usage"></tv-preview>

```tsx
const [size, setSize] = createSignal(260);
<SplitPane
  width={760}
  height={260}
  size={size()}
  onSizeChange={setSize}
  minSize={140}
  maxSize={560}
  handleSize={10}
  autofocus
  handleStyle={{
    color: "#3f3f46ff",
    $focus: { color: "#3b82f6ff" },
    $pressed: { color: "#3b82f6ff" },
  }}
  first={
    <Box width={760} height={260} padding={20}>
      <Text>{`Left pane (${size()}px)`}</Text>
    </Box>
  }
  second={
    <Box width={760} height={260} padding={20}>
      <Text>Right pane</Text>
    </Box>
  }
/>;
```

### Chia dọc

Đặt `orientation="vertical"` để xếp hai vùng trên dưới với thanh chia `row-resize`:

<tv-preview name="base/split-pane/vertical"></tv-preview>

```tsx
<SplitPane
  orientation="vertical"
  width={720}
  height={320}
  defaultSize={160}
  minSize={80}
  minSecondSize={80}
  handleSize={10}
  autofocus
  first={<Box width={720} height={320} />}
  second={<Box width={720} height={320} />}
/>;
```

## Props

Mọi prop của [Box](/base/host#box) ngoại trừ `children` và `direction`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Trục chia (`col-resize` hoặc `row-resize`). Đọc một lần. |
| `size` | `number` | — | Kích thước được kiểm soát của vùng thứ nhất (pixel sân khấu). |
| `defaultSize` | `number` | một nửa | Kích thước ban đầu khi không kiểm soát. |
| `onSizeChange` | `(size: number) => void` | — | Gọi khi kéo hoặc bước bằng bàn phím. |
| `minSize` | `number` | `0` | Kích thước tối thiểu của vùng thứ nhất. |
| `maxSize` | `number` | `Infinity` | Kích thước tối đa của vùng thứ nhất. |
| `minSecondSize` | `number` | `0` | Kích thước tối thiểu giữ cho vùng thứ hai. |
| `handleSize` | `number` | `8` | Độ dày của thanh chia (pixel sân khấu). |
| `step` | `number` | `16` | Số pixel mỗi lần nhấn phím mũi tên. |
| `largeStep` | `number` | `64` | Số pixel khi nhấn Shift+mũi tên hoặc Page Up / Page Down. |
| `disabled` | `boolean` | `false` | Tắt khả năng đổi kích thước và làm mờ thanh chia. |
| `label` | `string` | `"Resize pane"` | Nhãn hỗ trợ đọc màn hình cho thanh chia. |
| `first` | `Element` | — | Nội dung vùng thứ nhất (trái hoặc trên). |
| `second` | `Element` | — | Nội dung vùng thứ hai (phải hoặc dưới). |
| `handleStyle` | `BoxStyleSheet` | — | Bảng kiểu cho focusable của thanh chia. |
| `handle` | `(state: SplitPaneHandleState) => Element` | — | Phần tử tuỳ chỉnh bên trong thanh chia. |
| `autofocus` | `boolean` | `false` | Lấy focus vào thanh chia khi gắn lên cây. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Các khoá cơ sở trong `handleStyle`. |
| `$hover` | Khi con trỏ di qua thanh chia. |
| `$focus` | Khi thanh chia giữ focus. |
| `$pressed` | Khi đang kéo thanh chia. |
| `$disabled` | Khi `disabled` là true. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Left** / **Right** | Thu nhỏ hoặc mở rộng vùng đầu theo `step` (`orientation="horizontal"`). |
| **Up** / **Down** | Thu nhỏ hoặc mở rộng vùng đầu theo `step` (`orientation="vertical"`). |
| **Shift** + mũi tên, **Page Up** / **Page Down** | Đổi kích thước theo `largeStep`. |
| **Home** / **End** | Nhảy tới `minSize` hoặc kích thước lớn nhất cho phép. |

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy, di chuột lên thanh chia sẽ hiện con trỏ `col-resize` (ngang) hoặc `row-resize` (dọc). Nhấn kéo giữ con trỏ đó qua `useCursor()` tới khi thả, nếu có extension `desktop` của adapter.

## Khả năng tiếp cận

Thanh chia đọc tên kèm phần trăm kích thước hiện tại (ví dụ `"Inspector splitter, 30%"`), và đọc lại khi điều chỉnh bằng phím.

## Adapter

Hoạt động trên mọi adapter. Dùng `bounds` tuỳ chọn (từ extension `overlay`) khi có để tính toạ độ sân khấu chính xác khi kéo nhanh, và tự dự phòng bằng độ lệch cục bộ nếu không có.

## Token của theme

Không có. [Split Pane](/components/split-pane) có kiểu dáng đọc từ theme.

---
title: Tree View
description: Cây phân cấp chưa có kiểu dáng với đóng mở nhánh, chọn đơn/đa mục, thụt lề và vùng nút thao tác cuối hàng.
group: Base
order: 52
---

`TreeView` hiển thị cây phân cấp xây trên `flattenTree` từ `@tv-ui/core`. Hỗ trợ đóng mở nhánh, chọn một hoặc nhiều mục (gồm Ctrl/Cmd để bật tắt và Shift để chọn dải), thụt lề theo cấp, vùng nút phụ cuối hàng (như ẩn/hiện hoặc khoá lớp) và thanh cuộn tuỳ chọn, đồng thời giữ nguyên danh tính hàng khi dữ liệu thay đổi.

## Import

```tsx
import { TreeView } from "@tv-ui/base";
// hoặc subpath opt-in:
import { TreeView } from "@tv-ui/base/tree-view";
```

## Cách dùng

<tv-preview name="base/tree-view/usage"></tv-preview>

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

### Vùng nút phụ cuối hàng

Truyền `trailing` để vẽ các nút thao tác ở cuối mỗi hàng (đi tới bằng **Right** / **Left** hoặc click trực tiếp):

<tv-preview name="base/tree-view/trailing"></tv-preview>

```tsx
<TreeView
  width={420}
  items={layers}
  defaultValue="bg"
  defaultExpanded={["scene"]}
  trailingWidth={72}
  autofocus
  trailing={(item) => (
    <Button label={`Toggle ${item.label}`} onPress={() => toggle(item.value)} />
  )}
/>;
```

## Props

Mọi prop của [Box](/base/host#box) ngoại trừ `children`, `direction` và `selected`, cộng thêm:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `readonly TreeViewItem[]` | — | Dữ liệu cây (`value`, `label`, `icon`, `disabled`, `items`). |
| `selectionMode` | `"single" \| "multiple" \| "none"` | `"single"` | Chế độ chọn mục. |
| `value` | `string` | — | Giá trị được chọn ở chế độ `"single"`. |
| `defaultValue` | `string` | — | Giá trị chọn ban đầu ở chế độ `"single"`. |
| `onValueChange` | `(value: string) => void` | — | Gọi khi mục chọn thay đổi ở chế độ đơn. |
| `selected` | `readonly string[]` | — | Danh sách mục chọn được kiểm soát ở chế độ `"multiple"`. |
| `defaultSelected` | `readonly string[]` | — | Danh sách mục chọn ban đầu. |
| `onSelectedChange` | `(selected: string[]) => void` | — | Gọi với mảng mục chọn mới. |
| `expanded` | `readonly string[]` | — | Các nhánh đang mở được kiểm soát. |
| `defaultExpanded` | `readonly string[]` | nhánh cha của mục chọn đầu | Các nhánh mở ban đầu. |
| `onExpandedChange` | `(expanded: string[]) => void` | — | Gọi khi đóng mở nhánh. |
| `indent` | `number` | `24` | Số pixel thụt lề mỗi cấp. |
| `rowHeight` | `number` | `fontSize * 1.8` | Chiều cao mỗi hàng. |
| `width` | `number` | `320` | Chiều rộng danh sách cây. |
| `trailingWidth` | `number` | `64` | Chiều rộng dành cho vùng `trailing`. |
| `itemStyle` | `StyleFor<TreeViewItemState>` | — | Bảng kiểu hoặc hàm theo trạng thái hàng. |
| `expandMark` | `(expanded: boolean, color) => Element` | glyph `+` hoặc `–` | Vẽ dấu của một hàng có con, đang mở hay đóng. Tree View có kiểu dáng vẽ icon mũi tên. |
| `renderItem` | `(item: TreeViewItem, state: Accessor<TreeViewItemState>) => Element` | — | Hàm vẽ nội dung hàng tuỳ chỉnh. |
| `trailing` | `(item: TreeViewItem, state: Accessor<TreeViewItemState>) => Element` | — | Các nút thao tác cuối hàng tuỳ chọn. |
| `scrollBar` | `ScrollBarFeature \| null` | — | Thanh cuộn tuỳ chọn khi đặt `height`. |
| `autofocus` | `boolean` | `false` | Focus vào cây khi gắn. |

## Trạng thái

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Các khoá cơ sở trong `itemStyle`. |
| `$focus` | Áp dụng lên hàng đang focus. |
| `$pressed` | Áp dụng lên các hàng đang được chọn. |
| `$disabled` | Áp dụng lên mục bị tắt. |

## Focus và phím remote

| Phím | Hành động |
| --- | --- |
| **Up** / **Down** | Di chuyển giữa các hàng đang hiển thị. |
| **Right** | Mở nhánh đang đóng; đi xuống mục con đầu (hoặc sang các nút `trailing` nếu có). |
| **Left** | Đóng nhánh đang mở, hoặc nhảy lên hàng cha. |
| **OK** / Enter | Chọn hàng đang focus. |
| **Space** | Đóng mở nhánh. |
| **Home** / **End** | Nhảy tới hàng đầu hoặc cuối khả dụng. |

## Chuột và con trỏ

Với [`usePointer`](/base/pointer), click dấu `+` / `–` sẽ đóng mở nhánh mà không đổi mục chọn; click vào hàng để chọn (`Ctrl`/`Cmd` để bật tắt ở chế độ `"multiple"`, `Shift` để chọn theo dải).

## Khả năng tiếp cận

Mỗi hàng đọc tên, cấp độ, trạng thái nhánh và trạng thái chọn (ví dụ `"Intro Scene, level 1, expanded, selected"`).

## Adapter

Hoạt động trên mọi adapter. Truyền `scrollBar()` cùng extension `scroll` khi cuộn với `height` cố định.

## Token của theme

Không có. [Tree View](/components/tree-view) có kiểu dáng đọc từ theme.

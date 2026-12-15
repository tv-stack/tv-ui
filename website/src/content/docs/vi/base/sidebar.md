---
title: Sidebar
description: Thanh điều hướng bên không style, có nhóm, mục lồng nhau và chế độ chỉ hiện icon.
group: Base
order: 32
---

`Sidebar` là thanh điều hướng bên không style: các mục của ứng dụng chia nhóm dưới tiêu đề, trang hiện tại được đánh dấu, và các nhánh mở ngay tại chỗ để hiện các mục con. Trên TV nó thường nằm ở mép trái, thu hẹp chỉ còn icon khi người dùng xem nội dung, và mở ra khi focus đi vào (`collapsed="auto"`). Lên và Xuống di chuyển giữa các mục xuyên qua các nhóm, Phải mở một nhánh hoặc rời sidebar về nội dung, và focus đi vào ở trang hiện tại. Bạn tự cho nó giao diện; [Sidebar](/components/sidebar) trong `@tv-ui/component` là cùng thanh đó với giao diện của theme.

Việc trải phẳng cây các nhánh đang mở (`flattenTree`, `treePath`) và câu đọc lên (`treeItemLabel`) là hàm thuần trong `@tv-ui/core`.

## Import

```tsx
import {
  Sidebar,
  type SidebarGroup,
  type SidebarItem,
  type SidebarItemState,
  type SidebarProps,
} from "@tv-ui/base";
```

## Cách dùng

<tv-preview name="base/sidebar/usage"></tv-preview>

```tsx
const groups: SidebarGroup[] = [
  {
    items: [
      { value: "home", label: "Home" },
      { value: "search", label: "Search" },
    ],
  },
  {
    label: "Library",
    items: [
      { value: "list", label: "My list" },
      { value: "downloads", label: "Downloads", badge: 3 },
    ],
  },
];

<Sidebar
  autofocus
  groups={groups}
  defaultValue="home"
  width={360}
  height={840}
  color="#171717ff"
  itemStyle={{
    width: 320,
    direction: "row",
    align: "center",
    radius: 12,
    color: "#00000000",
    border: { width: 0, color: "#3b82f6ff" },
    $pressed: { color: "#262626ff" },
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
  textColor="#a3a3a3ff"
  activeTextColor="#fafafaff"
  mutedTextColor="#737373ff"
/>;
```

Truyền `items` cho một danh sách không có tiêu đề, hoặc `groups` cho nhiều nhóm có tiêu đề. OK hoặc click trên một mục biến nó thành trang hiện tại và gọi `onValueChange`; sidebar không tự điều hướng. Mục không có `icon` hiện chữ cái đầu của nhãn trong cột icon.

### Chỉ hiện icon cho tới khi focus đi vào

Với `collapsed="auto"`, sidebar chỉ hiện cột icon (`collapsedWidth`) và mở rộng tới `width` khi focus đi vào, các nhãn hiện dần trong `duration`. Nội dung bên cạnh dịch sang để nhường chỗ. Trái từ nội dung đi vào sidebar ở trang hiện tại; Phải từ một mục thường quay về nội dung và thu sidebar lại.

<tv-preview name="base/sidebar/autoCollapse"></tv-preview>

```tsx
const [page, setPage] = createSignal("home");

<List gap={48} height={840}>
  <Sidebar
    groups={groups}
    value={page()}
    onValueChange={setPage}
    collapsed="auto"
    width={360}
    collapsedWidth={96}
    height={840}
    itemStyle={(s) => ({ ...item, width: s.collapsed ? 96 : 340 })}
  />
  <Content page={page()} />
</List>;
```

`collapsed={true}` luôn giữ chế độ chỉ icon; `onCollapsedChange` báo các thay đổi của sidebar `"auto"`, chẳng hạn để làm mờ nội dung khi nó mở.

### Mục lồng nhau, header và footer

Một mục có `items` là một nhánh: Phải hoặc OK mở nó tại chỗ, Trái đóng nó hoặc quay về mục cha. Các nhánh phía trên trang hiện tại mở sẵn (`defaultExpanded`). `header` và `footer` thêm nội dung phía trên và phía dưới các mục, trong cùng cột: Lên từ mục đầu tiên tới được một điểm focus trong header.

<tv-preview name="base/sidebar/nested"></tv-preview>

```tsx
<Sidebar
  autofocus
  defaultValue="drama"
  width={420}
  height={840}
  itemStyle={{ ...item, width: 400 }}
  header={() => (
    <Inert height={96} direction="row" align="center" padding={[0, 28]}>
      <Text fontSize={36}>Cinema</Text>
    </Inert>
  )}
  footer={({ onFocusChange }) => (
    <Button label="Settings" onFocusChange={onFocusChange}>
      <Text fontSize={30}>Settings</Text>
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

Nội dung không có điểm focus (logo, tiêu đề) đặt trong một `Inert`, để phím mũi tên đi qua nó trên mọi adapter. Hãy truyền `onFocusChange` của context cho các điểm focus trong header hoặc footer, để sidebar `"auto"` vẫn mở khi chúng có focus.

### Ở mép phải

`side="right"` đảo các phím của nhánh: Trái mở nhánh, Phải đóng nhánh, và Trái từ một mục thường quay về nội dung.

## Props

Nhận các prop của Box trừ `children`, `direction` và `width` (vị trí, `height`, `color`, `padding`, `radius`), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `items` | `SidebarItem[]` | | Các mục, trong một nhóm không tiêu đề. |
| `groups` | `SidebarGroup[]` | | Hoặc các nhóm mục, mỗi nhóm có `label` tuỳ chọn. |
| `value` | `string` | | Trang hiện tại dạng controlled: `value` của mục đang hoạt động. |
| `defaultValue` | `string` | | Trang hiện tại ban đầu khi uncontrolled. |
| `onValueChange` | `(value: string) => void` | | Được gọi với mục được chọn bằng OK hoặc click. |
| `collapsed` | `boolean \| "auto"` | `false` | Chỉ hiện icon: không bao giờ, luôn luôn, hoặc cho tới khi focus đi vào. |
| `onCollapsedChange` | `(collapsed: boolean) => void` | | Được gọi khi sidebar `"auto"` mở hoặc thu lại. |
| `expanded` | `string[]` | | Các nhánh đang mở, dạng controlled. |
| `defaultExpanded` | `string[]` | các nhánh phía trên trang hiện tại | Các nhánh mở ban đầu. |
| `onExpandedChange` | `(expanded: string[]) => void` | | Được gọi khi một nhánh mở hoặc đóng. |
| `width` | `number` | `360` | Chiều rộng khi mở. |
| `collapsedWidth` | `number` | `96` | Chiều rộng khi chỉ hiện icon. |
| `side` | `"left" \| "right"` | `"left"` | Mép màn hình mà nó nằm. |
| `header`, `footer` | `(context: SidebarSlotContext) => Element` | | Phía trên và dưới các mục; context có `collapsed()` và `onFocusChange`. |
| `autofocus` | `boolean` | `false` | Nhận focus khi mount, ở trang hiện tại. |
| `itemStyle` | `BoxStyleSheet \| (state: SidebarItemState) => BoxStyleSheet` | | Khung của từng mục; `$pressed` là trang hiện tại. |
| `itemTransition` | `BoxProps["transition"]` | | Transition của từng mục. |
| `expandMark` | `(expanded: boolean, color) => Element` | glyph `+` hoặc `–` | Vẽ dấu của một mục có con, đang mở hay đóng. Sidebar có kiểu dáng vẽ icon mũi tên. |
| `item` | `(item, state: Accessor<SidebarItemState>) => Element` | icon, nhãn, badge, dấu nhánh | Vẽ nội dung một mục. |
| `words` | `TreeWords` | tiếng Anh | Các từ dùng khi đọc một mục. |
| `fontFamily`, `fontSize`, `textColor`, `activeTextColor`, `mutedTextColor` | | `fontSize` 30 | Chữ của nội dung mặc định; `mutedTextColor` cho tiêu đề và badge. |
| `focusTextColor` | `Color` | như khi không focus | Chữ của mục đang focus khi giao diện focus hiện: chữ trên màu nền focus. |
| `itemHeight` | `number` | `fontSize * 2` | Chiều cao một mục. |
| `iconWidth` | `number` | `collapsedWidth` | Cột icon: phần hiện ra khi thu lại. |
| `indent` | `number` | `32` | Độ thụt vào của mục con. |
| `duration` | `number` | `200` | Số mili giây để các nhãn hiện dần và mờ dần. |

`SidebarItem`: `value`, `label`, `icon` (một glyph; mặc định là chữ cái đầu của nhãn), `badge`, `disabled`, `items` (các mục con).

`SidebarItemState`: `active`, `focused`, `disabled`, `depth`, `hasChildren`, `expanded`, `collapsed`.

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$pressed` | Mục của trang hiện tại. |
| `$focus` | Mục đang focus. |
| `$disabled` | Mục bị vô hiệu hoá: bị phím mũi tên bỏ qua. |

Khi thu lại, các nhãn mờ dần và các nhánh hiện như đang đóng; trang hiện tại vẫn giữ dấu.

## Focus và phím remote

| Phím | Tác dụng |
| --- | --- |
| **Lên** / **Xuống** | Mục bật trước hoặc sau, xuyên qua các nhóm; tiêu đề được bỏ qua. |
| **Home** / **End** | Mục bật đầu tiên hoặc cuối cùng. |
| **OK** / **Enter** | Mục thường trở thành trang hiện tại; nhánh thì mở hoặc đóng. |
| **Phải** | Nhánh đang đóng thì mở; nhánh đang mở thì đi tới mục con đầu tiên; mục thường thì rời sidebar về nội dung. |
| **Trái** | Nhánh đang mở thì đóng; mục con thì về mục cha. |
| **Back** | Để cho ứng dụng xử lý. |

Với `side="right"`, Trái và Phải đổi chỗ cho nhau. Focus đi vào sidebar ở trang hiện tại.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), trạng thái `focused` của mỗi hàng cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Hover** gán `$hover` cho một mục; focus vẫn ở chỗ cũ. Click chuyển focus tới mục, làm sidebar `"auto"` mở ra.
- **Click** trên mục thường biến nó thành trang hiện tại; trên nhánh thì mở hoặc đóng nhánh.
- **Cuộn chuột** trên sidebar di chuyển giữa các mục.
- **Bị vô hiệu hoá:** mục bị vô hiệu hoá bỏ qua hover và click.

## Cảm ứng

**Chạm** hoạt động như click. Một cú vuốt bắt đầu trên sidebar sẽ cuộn trang.

## Trợ năng

Một mục đọc nhãn, rồi badge, trạng thái nhánh và việc nó có phải trang hiện tại: `"Movies, collapsed"`, `"Downloads, 3"`, `"Drama, current page"`. Truyền `words` (`current`, `expanded`, `collapsed`) cho ngôn ngữ khác.

## Adapter

Chạy trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) (`Box`, `List`, `Focusable`, `Text`) và `useFocus`.

## Theme token

Không có: giao diện đến từ các prop.

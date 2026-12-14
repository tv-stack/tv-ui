---
title: Label
description: Chữ cho form, chú thích và danh sách, với chữ phụ, phần tô sáng, che giấu và xuống dòng.
group: Component
order: 65
---

`Label` là chữ theo kiểu chữ của theme: tên một trường trong form kèm `(optional)` hoặc dấu `*` bắt buộc, một chú thích, một kết quả tìm kiếm có phần khớp được tô sáng, một số dư ẩn sau các dấu chấm, một tóm tắt phim cắt còn hai dòng. Nó được xây dựng trên [Label](/base/label) của base.

Label là chữ, không phải control: nó không nhận focus và không được đọc. Prop `label` của chính control mới là thứ trình đọc màn hình đọc.

## Import

```tsx
import { Label } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/label/usage"></tv-preview>

```tsx
<Label>This is a label</Label>;
```

### Chữ phụ và trường bắt buộc

`secondary` thêm một ghi chú sau chữ, màu `colors.mutedForeground`; `required` thêm dấu `*` màu `colors.destructive` (`requiredMark` để đổi nó):

<tv-preview name="component/label/secondary"></tv-preview>

```tsx
<Box direction="column" gap={24}>
  <Label secondary="(optional)">Company address</Label>
  <Label required>Email address</Label>
  <Label required secondary="(minimum 8 characters)">
    Password
  </Label>
</Box>;
```

### Kích thước và chữ mờ

`size` chọn cỡ chữ `sm`, `md` (mặc định) hoặc `lg` của theme; `muted` vẽ chữ màu `colors.mutedForeground`:

<tv-preview name="component/label/sizes"></tv-preview>

```tsx
<Box direction="column" gap={16}>
  <Label size="lg">Large: a screen title</Label>
  <Label>Medium: the default</Label>
  <Label size="sm">Small: a caption</Label>
  <Label size="sm" muted>
    Small and muted: a hint
  </Label>
</Box>;
```

`textColor`, `secondaryColor` và `requiredColor` đặt màu bất kỳ.

### Căn lề

Với `width`, `align` đặt mỗi dòng ở đầu, giữa hoặc cuối:

<tv-preview name="component/label/align"></tv-preview>

```tsx
<Box direction="column" gap={8} width={752} padding={16}>
  <Label width={720}>Aligned to the start</Label>
  <Label width={720} align="center">
    Centered
  </Label>
  <Label width={720} align="end">
    Aligned to the end
  </Label>
</Box>;
```

### Xuống dòng và giới hạn dòng

Với `width`, chữ xuống dòng ở khoảng trắng. `maxLines` giữ bấy nhiêu dòng và kết thúc dòng cuối bằng `…`, sau mọi ký tự còn vừa, nên không để lại khoảng trống trước nó: tóm tắt phim trên một thẻ:

<tv-preview name="component/label/wrap"></tv-preview>

```tsx
<Box direction="row" gap={64}>
  <Label width={560}>{synopsis}</Label>
  <Label width={560} maxLines={2} muted>
    {synopsis}
  </Label>
</Box>;
```

Không có `width`, label là một dòng cho mỗi `\n`.

### Tô sáng kết quả tìm kiếm

`highlight` đánh dấu mọi chỗ khớp với chuỗi tìm, không phân biệt hoa thường, trên nền màu ring nhạt: kết quả tìm kiếm cho thấy phần nào khớp. Hãy gõ vào ô nhập:

<tv-preview name="component/label/highlight"></tv-preview>

```tsx
const [query, setQuery] = createSignal("exp");

<Box direction="column" gap={32}>
  <Input label="Search" value={query()} onValueChange={setQuery} width={560} />
  <Box direction="column" gap={12}>
    <For each={results}>{(r) => <Label highlight={query()}>{r}</Label>}</For>
  </Box>
</Box>;
```

`highlightPrefix` chỉ đánh dấu chỗ khớp ở ngay đầu; `caseSensitive` phân biệt hoa thường:

<tv-preview name="component/label/prefix"></tv-preview>

```tsx
<Box direction="column" gap={12}>
  <Label highlight="Space" highlightPrefix>
    Space Explorers
  </Label>
  <Label highlight="Space" highlightPrefix>
    Lost in Space
  </Label>
</Box>;
```

### Che giấu

`masked` ẩn chữ sau các dấu chấm (`maskChar` để đổi), giữ nguyên khoảng trắng và chữ phụ, cho một số dư hay số tài khoản trên màn hình dùng chung:

<tv-preview name="component/label/masked"></tv-preview>

```tsx
const [hidden, setHidden] = createSignal(true);

<Box direction="row" gap={32} align="center">
  <Box direction="column" gap={8} width={360}>
    <Label size="sm" muted>
      Gift card balance
    </Label>
    <Label size="lg" masked={hidden()} secondary="USD">
      9,182.50
    </Label>
  </Box>
  <Focusable
    label={hidden() ? "Show balance" : "Hide balance"}
    onPress={() => setHidden(!hidden())}
    style={iconButton}
  >
    <Icon icon={hidden() ? eye : eyeOff} />
  </Focusable>
</Box>;
```

### Chữ trạng thái

Một label màu trạng thái cho biết việc gì đó diễn ra thế nào:

<tv-preview name="component/label/status"></tv-preview>

```tsx
<Box direction="column" gap={12}>
  <Label textColor="#16a34aff">Connected to Wi-Fi</Label>
  <Label textColor="#f59e0bff">Update available</Label>
  <Label textColor={theme.colors.destructive}>Sign-in failed</Label>
</Box>;
```

Label nhận mọi ngôn ngữ mà font của app có: tô sáng và xuống dòng làm việc theo ký tự, nên tiếng Việt (`Phim hành động`), tiếng Trung hay emoji đều được khớp và cắt trọn vẹn.

## Props

Mọi prop của [Label base](/base/label), cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `children` | `string` | bắt buộc | Chữ. |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Cỡ chữ của theme. |
| `muted` | `boolean` | `false` | Chữ màu `colors.mutedForeground`. |
| `secondary` | `string` | | Ghi chú sau chữ, màu `colors.mutedForeground`. |
| `required` | `boolean` | `false` | Một dấu sau chữ, màu `colors.destructive`. |
| `requiredMark` | `string` | `"*"` | Dấu bắt buộc. |
| `highlight` | `string` | | Đánh dấu mọi chỗ khớp với nó. |
| `highlightPrefix` | `boolean` | `false` | Chỉ chỗ khớp ở đầu. |
| `caseSensitive` | `boolean` | `false` | Phân biệt hoa thường. |
| `masked` | `boolean` | `false` | Ẩn chữ sau `maskChar`. |
| `maskChar` | `string` | `"•"` | Ký tự che mỗi ký tự. |
| `width` | `number` | | Xuống dòng ở độ rộng này; `align` đặt các dòng trong đó. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Vị trí mỗi dòng trong `width`. |
| `maxLines` | `number` | | Với `width`: dòng cuối được giữ kết thúc bằng `…`. |
| `textColor`, `secondaryColor`, `requiredColor` | `Color` | từ theme | Màu bất kỳ. |
| `highlightColor`, `highlightBackground` | `Color` | foreground, ring ở 45% | Chữ được tô sáng và nền phía sau nó. |

## Focus và phím remote

Label không nhận focus và không xử lý phím.

## Chuột và con trỏ

Label không nhận input con trỏ.

## Trợ năng

Label chỉ được vẽ, không được đọc: trên TV, trình đọc màn hình đọc control đang được focus. Hãy cho mỗi control một `label` cùng chữ với text bên cạnh nó ([Input](/components/input) có style tự vẽ và đọc label của nó). Đừng bao giờ đặt giá trị bị che vào label của control: hãy đọc `"Balance hidden"` thay vào đó.

## Adapter

Chạy trên mọi adapter: text, box và phép đo chữ của adapter, quyết định chỗ xuống dòng.

## Theme token

`colors.foreground`, `mutedForeground`, `destructive`, `ring` (tô sáng, ở 45%); `typography.fontFamily`, `sm`, `md`, `lg`.

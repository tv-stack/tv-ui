---
title: Input
description: Ô nhập văn bản không style, và trạng thái ô nhập để tự xây ô của riêng bạn.
group: Base
order: 15
---

`Input` là một ô nhập văn bản không style: một điểm dừng focus sẽ chỉnh sửa văn bản khi người dùng bấm Enter hoặc click vào nó. Nó vẽ giá trị, placeholder, con trỏ nhập (caret) nhấp nháy và vùng chọn, cuộn để giữ caret trong tầm nhìn, và nhận văn bản từ remote, bàn phím, bàn phím ảo của nền tảng, chuột và cảm ứng: chạm để chỉnh sửa, kéo hoặc nhấn giữ để chọn. Bạn tự cho nó giao diện. `createTextField` là cùng trạng thái và hành vi đó nhưng không có phần tử nào, để vẽ một ô nhập theo cách của riêng bạn.

Bản thân các quy tắc chỉnh sửa (di chuyển theo ký tự và theo từ, xóa, bộ lọc, định dạng, hoàn tác, ngắt dòng) là các hàm thuần trong `@tv-ui/core`, không có Solid bên trong: `editText`, `textKeyAction`, `filterEdit`, `applyFormat`, `wrapLines` và các hàm lịch sử.

## Import

```tsx
import {
  Input,
  createTextField,
  type InputProps,
  type TextField,
  type TextFieldProps,
} from "@tv-ui/base";
```

Các menu là module tùy chọn (opt-in): ứng dụng không import chúng thì không phải mang chúng theo. Mỗi menu là một extension bạn đưa vào `extensions` của ô nhập:

```tsx
import { contextMenu } from "@tv-ui/base/input/context-menu";
import { touchMenu } from "@tv-ui/base/input/touch-menu";
import { tokens, createTokenTable } from "@tv-ui/base/input/tokens";
// The menu both share, to draw or reuse on its own:
import { EditMenu, createEditMenu } from "@tv-ui/base/input/edit-menu";
```

## Cách dùng

Các ví dụ cho ô nhập một giao diện để khung và focus của nó hiện rõ:

<tv-preview name="base/input/usage"></tv-preview>

```tsx
<Input
  label="Name"
  placeholder="Enter your name"
  fontSize={30}
  textColor="#fafafaff"
  placeholderColor="#a3a3a3ff"
  caretColor="#3b82f6ff"
  style={{
    width: 720,
    padding: [12, 20],
    color: "#262626ff",
    radius: 12,
    border: { width: 2, color: "#404040ff" },
    $focus: { border: { width: 4, color: "#3b82f6ff" } },
  }}
/>;
```

Ở dạng controlled, nơi sở hữu giữ giá trị (`field` dưới đây là giao diện ở trên):

<tv-preview name="base/input/controlled"></tv-preview>

```tsx
const [name, setName] = createSignal("Grace");

<List orientation="vertical" gap={24}>
  <Input label="Name" value={name()} onValueChange={setName} style={field} />
  <Text>{`${name().length} characters`}</Text>
</List>;
```

Dạng che, cho mật khẩu: mọi ký tự được vẽ bằng `maskChar`, sao chép và cắt bị từ chối. Click vào bất kỳ đâu trong ô để đặt caret:

<tv-preview name="base/input/masked"></tv-preview>

```tsx
<Input label="Password" masked defaultValue="password123" style={field} />;
```

Nhiều dòng: Enter xuống dòng và văn bản tự ngắt theo độ rộng của ô. Ô hiện `rows` dòng và lớn tới `maxRows`, sau đó cuộn:

<tv-preview name="base/input/multiline"></tv-preview>

```tsx
<Input
  label="Notes"
  multiline
  rows={2}
  maxRows={5}
  defaultValue="Enter breaks the line; the field grows up to five lines."
  style={{ ...field, width: 900 }}
/>;
```

### Menu chuột phải

`contextMenu()` cho ô nhập một menu khi nhấp chuột phải: Cut, Copy, Paste và Select all, chỉ những mục áp dụng được. Ô chỉ đọc có Copy và Select all; ô bị che không bao giờ có Cut hay Copy. Nhấp phải bên ngoài vùng chọn thì caret chuyển tới đó trước; bên trong thì vùng chọn được giữ nguyên. Menu nhận focus của remote: các phím mũi tên di chuyển trong menu, OK để chọn, Back hoặc Escape để đóng, và nhấp vào bất kỳ chỗ nào khác cũng đóng nó. Phím ContextMenu và Shift+F10 mở menu tại caret.

<tv-preview name="base/input/contextMenuUsage"></tv-preview>

```tsx
import { contextMenu } from "@tv-ui/base/input/context-menu";

<List orientation="vertical" gap={24}>
  <Input
    label="Title"
    defaultValue="Right-click the text"
    extensions={[contextMenu()]}
    style={field}
  />
  <Input
    label="Code"
    readOnly
    defaultValue="TV-2048"
    extensions={[contextMenu()]}
    style={field}
  />
</List>;
```

Menu cần lớp overlay và nhấp chuột phải của adapter; xem [Adapter](#adapter). `extensions` được đọc một lần, khi ô nhập được tạo.

Các mục của riêng bạn đứng trước các mục có sẵn. Mỗi mục nhận ngữ cảnh của menu: ô nhập, `index` của ký tự dưới con trỏ, và việc nó có nằm `inSelection` hay không. `labels` đổi tên (hoặc dịch) các mục có sẵn, và `look` tạo kiểu cho menu (`fontSize`, `textColor`, `color`, `focusColor`, `focusTextColor`, `border`, `radius`, `padding`, `itemHeight`, `itemPadding`):

<tv-preview name="base/input/contextMenuItems"></tv-preview>

```tsx
<Input
  label="Title"
  defaultValue="the last of us"
  extensions={[
    contextMenu({
      items: ({ field }) => [
        {
          id: "upper",
          label: "Uppercase",
          onSelect: () => field.setValue(field.value().toUpperCase()),
        },
      ],
      labels: { selectAll: "Select everything" },
    }),
  ]}
  style={field}
/>;
```

Để hiện một menu của riêng bạn, trả về `true` từ `onOpen`: menu của kit sẽ không mở, và ngữ cảnh cho bạn biết vị trí (`x`, `y` trên stage), những lệnh áp dụng được (`commands`), và chạy giúp bạn một lệnh (`run("copy")`). `render` giữ hành vi của kit nhưng vẽ menu theo cách của bạn, với các prop của `EditMenu`. `enabled: false`, hoặc một accessor, tắt menu:

<tv-preview name="base/input/contextMenuOwn"></tv-preview>

```tsx
const [opened, setOpened] = createSignal("Right-click the field");

<List orientation="vertical" gap={24}>
  <Input
    label="Title"
    defaultValue="Night of the comet"
    extensions={[
      contextMenu({
        onOpen: ({ index, inSelection, commands }) => {
          setOpened(
            `At character ${index}${inSelection ? ", in the selection" : ""}: ${commands.join(", ")}`,
          );
          return true;
        },
      }),
    ]}
    style={field}
  />
  <Text>{opened()}</Text>
</List>;
```

### Menu chỉnh sửa khi chạm

`touchMenu()` hiện cùng menu đó dưới dạng một thanh phía trên vùng chọn bằng cảm ứng. Sau khi nhấn giữ chọn một từ, nó có Cut, Copy, Paste và Select all (những mục áp dụng được); sau khi nhấn giữ trên khoảng trắng hoặc trong ô trống, nó có Paste và Select all. Thanh tạm lánh đi khi ngón tay còn chạm (kéo tay nắm, cuộn) và quay lại phía trên vùng chọn khi nhấc ngón tay. Chạm vào vùng chọn sẽ gọi nó lại. Thanh biến mất, cùng các tay nắm, khi bất kỳ thứ gì khác thay đổi vùng chọn: một phím, việc gõ, một lần chạm chỗ khác. Nó nhận các tùy chọn như `contextMenu` trừ `onOpen`, và có thể dùng cả hai cùng lúc:

<tv-preview name="base/input/touchMenuUsage"></tv-preview>

```tsx
import { contextMenu } from "@tv-ui/base/input/context-menu";
import { touchMenu } from "@tv-ui/base/input/touch-menu";

<Input
  label="Title"
  defaultValue="Long-press a word"
  extensions={[contextMenu(), touchMenu()]}
  style={field}
/>;
```

### Dán ảnh và tệp

`onPaste` nhận mọi lần dán trước khi chèn. Với adapter có chuyển tệp, đối số thứ hai chứa những gì đi kèm văn bản: `data.files`, mỗi tệp có `name`, `type` (kiểu MIME), `size` và `data` (đối tượng riêng của nền tảng: một `File` trong trình duyệt). Trả về `true` để nhận lần dán: không gì được chèn. Lần dán chỉ có tệp không đổi giá trị, trừ khi bạn tự chèn gì đó.

<tv-preview name="base/input/pasteFiles"></tv-preview>

```tsx
const [files, setFiles] = createSignal(
  "Paste an image or a file into the field",
);

<List orientation="vertical" gap={24}>
  <Input
    label="Message"
    placeholder="Paste here"
    onPaste={(_, data) => {
      if (!data?.files.length) return;
      setFiles(
        data.files
          .map((f) => `${f.name} (${f.type}, ${f.size} bytes)`)
          .join(", "),
      );
      return true;
    }}
    style={field}
  />
  <Text>{files()}</Text>
</List>;
```

### Nhấp nháy con trỏ

`caretBlink` là thời gian mỗi pha nhấp nháy, tính bằng mili giây, hoặc `false` để con trỏ đứng yên. Thay đổi có hiệu lực ngay cả với ô đang nhấp nháy. [Input](/components/input#nhấp-nháy-con-trỏ) có style lấy giá trị mặc định cho cả ứng dụng từ theme.

<tv-preview name="base/input/caretBlink"></tv-preview>

```tsx
<List orientation="vertical" gap={24}>
  <Input
    label="Steady"
    caretBlink={false}
    defaultValue="A caret that does not blink"
    style={field}
  />
  <Input
    label="Slow"
    caretBlink={1000}
    defaultValue="A second per phase"
    style={field}
  />
</List>;
```

### Token nội dòng

`tokens()` từ `@tv-ui/base/input/tokens` đặt các token nguyên khối vào văn bản: một người sau `@`, một tài liệu, một thẻ, mỗi cái được vẽ thành một chip. Mỗi token là một ký tự của giá trị (thuộc vùng dùng riêng của Unicode), và một **bảng token** tạo bằng `createTokenTable()` cho biết mỗi ký tự đại diện cho token nào. Vì chỉ là một ký tự, token là nguyên khối: caret bước qua nó, vùng chọn lấy trọn nó hoặc không lấy gì, và Backspace xóa trọn nó. Ô nhập chừa chỗ cho chip trong văn bản và vẽ chip ở đó, cuộn và cắt cùng văn bản.

- **Chèn:** một ký tự kích hoạt (`char`, mặc định `"@"`) gợi ý token từ `suggest(query)` khi truy vấn được gõ (trả về promise cũng được). Lên và Xuống di chuyển giữa các gợi ý, Enter hoặc Tab chèn một token (kèm một khoảng trắng sau nó), Escape đóng gợi ý. Nhấp hoặc chạm cũng chèn được.
- **Kích hoạt:** các phím mũi tên chọn token trước khi bước qua nó. Khi token đang được chọn, OK hoặc Enter gọi `onActivate(token, index)`, và nhấp hoặc chạm vào chip cũng vậy.
- **Xem trước:** `preview(token)` trả về một đoạn văn bản hoặc một element, hiện phía trên chip khi con trỏ nằm trên nó hoặc token đang được chọn.
- **Giao diện:** `look` (`fontSize`, `textColor`, `color`, `selectedColor`, `radius`, `padding`, và `menuColor`, `activeColor`, `menuTextColor`, `border` cho phần gợi ý và phần xem trước), hoặc `render` để tự vẽ chip với các prop của `TokenChip` (`token`, `width`, `height`, `selected`).

<tv-preview name="base/input/tokensUsage"></tv-preview>

```tsx
import {
  createTokenTable,
  tokens,
  type TextToken,
} from "@tv-ui/base/input/tokens";

const people: TextToken[] = [
  { id: "1", label: "Ada Lovelace", kind: "person" },
  { id: "2", label: "Alan Turing", kind: "person" },
  { id: "3", label: "Grace Hopper", kind: "person" },
];
const table = createTokenTable();
const [opened, setOpened] = createSignal("Type @ and a name");

<List orientation="vertical" gap={24}>
  <Input
    label="Message"
    defaultValue={`Ask ${table.charFor(people[0]!)} `}
    extensions={[
      tokens({
        table,
        triggers: [
          {
            char: "@",
            suggest: (q) =>
              people.filter((p) =>
                p.label.toLowerCase().includes(q.toLowerCase()),
              ),
          },
        ],
        onActivate: (token) => setOpened(`Opened ${token.label}`),
        preview: (token) => `${token.label}, person ${token.id}`,
      }),
    ]}
    style={{ ...field, width: 900 }}
  />
  <Text>{opened()}</Text>
</List>;
```

`derive` biến văn bản được gõ thành token: mỗi quy tắc có một `pattern` và trả về `token(match)`, hoặc `null` để giữ nguyên văn bản. Một kết quả khớp trở thành token khi ký tự tiếp theo được gõ (khoảng trắng, dấu câu), nên nó không bao giờ thay đổi ngay dưới caret. Văn bản được dán hoặc khôi phục ở chỗ khác được chuyển đổi ngay. `TokenText` hiển thị một giá trị cùng các token của nó bên ngoài ô nhập, trên một dòng:

<tv-preview name="base/input/tokensDerive"></tv-preview>

```tsx
import {
  TokenText,
  createTokenTable,
  toMarkup,
  tokens,
} from "@tv-ui/base/input/tokens";

const table = createTokenTable();
const [value, setValue] = createSignal("");

<List orientation="vertical" gap={24}>
  <Input
    label="Post"
    placeholder="Type #news and a space"
    onValueChange={setValue}
    extensions={[
      tokens({
        table,
        derive: [
          {
            pattern: /#(\w+)/,
            token: (m) => ({ id: m[1]!, label: `#${m[1]}`, kind: "tag" }),
          },
        ],
      }),
    ]}
    style={{ ...field, width: 900 }}
  />
  <Text>{toMarkup(value(), table) || "Saved as: (empty)"}</Text>
  <TokenText value={value()} table={table} fontSize={30} />
</List>;
```

**Lưu, khôi phục và gửi.** Giá trị chứa các ký tự dùng riêng chỉ có nghĩa khi đi kèm bảng của nó, nên hãy lưu nó qua các hàm của `@tv-ui/core/text-tokens`, vốn không dùng Solid:

```ts
import {
  fromMarkup,
  fromSegments,
  toMarkup,
  toSegments,
  tokensToText,
} from "@tv-ui/core/text-tokens";

toSegments(value, table); // ["Ask ", { id: "1", label: "Ada Lovelace", kind: "person" }, " "]
fromSegments(saved, table); // the value again, its tokens added to table
toMarkup(value, table); // "Ask @[Ada Lovelace](person:1) "
fromMarkup(markup, table, (t) => directory.get(t.id) ?? null);
tokensToText(value, table); // "Ask Ada Lovelace "
```

`toSegments` giữ `data` của mỗi token (là JSON nếu dữ liệu của bạn là JSON); `toMarkup` ghi `@[label](kind:id)`, thoát các ký tự `]` và `)`. `fromMarkup` có thể tra lại từng token, hoặc trả về `null` để giữ nhãn của nó dưới dạng văn bản. Hãy dùng chung một bảng cho các ô nhập và view hiển thị cùng các token: sao chép rồi dán giữa chúng vẫn giữ token, còn một ký tự token mà bảng không biết (từ ứng dụng khác) sẽ bị bỏ, nên văn bản từ bên ngoài không thể giả mạo token.

**Ô nhập nào chứa được token.** `tokenSupport(props)` cho biết lý do một ô không chứa được, hoặc `null`: ô bị che (giá trị bị ẩn), ô có `format` hoặc `pattern` (chúng định dạng lại hoặc kiểm tra từng ký tự, mà token thì không phải ký tự thường), và ô có `inputMode` khác `"text"` hoặc `"search"`. `tokens()` trên một ô như vậy không làm gì ngoài cảnh báo trong console. Một token được tính là một ký tự với `maxLength`.

Phần gợi ý và phần xem trước được vẽ trong overlay của adapter, và xem trước khi lướt qua cần `onHover`: với `@tv-ui/adapter-solidtv`, hãy thêm `overlay` và `hover` (xem [Adapter](#adapter)). Thiếu chúng thì token vẫn chèn được từ bàn phím, vẫn được vẽ và chỉnh sửa.

### Ô nhập của riêng bạn trên `createTextField`

Một mã PIN bốn chữ số được vẽ thành các ô vuông. Trạng thái ô nhập lo các phím, bàn phím của nền tảng, bộ lọc và giá trị; phần hiển thị chỉ việc vẽ:

<tv-preview name="base/input/custom"></tv-preview>

```tsx
function Pin(props: TextFieldProps & { label: string }) {
  const measure = useMeasureText();
  const pin = createTextField(
    merge(props, { maxLength: 4, pattern: /^\d*$/, inputMode: "numeric" }),
    {
      measure: (t) => measure(t, { fontSize: 40 }),
      width: () => 0,
      lineHeight: () => 52,
      rows: () => 1,
      maskChar: () => "•",
    },
  );
  return (
    <Focusable
      label={`${props.label}, ${pin.value().length} of 4 digits`}
      direction="row"
      gap={16}
      onPress={() => pin.startEditing()}
      onKeyDown={pin.onKeyDown}
      onPointerDown={() => (pin.startEditing(), true)}
      onFocusChange={pin.onFocusChange}
    >
      <Repeat count={4}>
        {(i) => (
          <Box width={72} height={88} justify="center" align="center">
            <Text fontSize={40}>{pin.value()[i] ?? ""}</Text>
          </Box>
        )}
      </Repeat>
    </Focusable>
  );
}
```

## Props

`Input` nhận mọi prop của [Focusable](/base/host#focusable) trừ `children`, `onPress`, `onKeyDown`, `onPointerDown`, `onPointerMove`, `onPointerUp` và `onContextMenu` (`label`, `disabled`, `autofocus`, `onFocusChange`, `style`, `width`, `padding` và các prop khác), mọi prop của `createTextField` bên dưới, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `prefix`, `suffix` | `Element` | | Vẽ bên trong ô, trước và sau văn bản. |
| `fontFamily` | `string` | của adapter | Font của văn bản. |
| `fontSize` | `number` | `30` | Cỡ chữ. |
| `lineHeight` | `number` | `fontSize * 4 / 3` | Chiều cao một dòng, và của vùng văn bản trong ô một dòng. |
| `textColor` | `Color` | của adapter | Màu của giá trị. |
| `placeholderColor` | `Color` | | Màu của placeholder. |
| `caretColor` | `Color` | | Màu của caret. |
| `selectionColor` | `Color` | | Màu tô vùng chọn, phía sau văn bản. |
| `handleColor` | `Color` | `caretColor` | Màu các tay nắm vùng chọn mà một lần chọn bằng cảm ứng hiện ra dưới văn bản. |
| `caretWidth` | `number` | `3` | Độ rộng của caret, nằm giữa ranh giới giữa hai ký tự. |
| `textAlign` | `"start" \| "center"` | `"start"` | Vị trí của văn bản một dòng trong vùng của nó. Khi căn giữa, caret, vùng chọn và chỗ một cú nhấp hay chạm rơi vào đều dời theo; dòng dài hơn vùng thì bắt đầu ở đầu vùng và cuộn. Ô nhiều dòng luôn bắt đầu ở đầu vùng. |
| `caretBlink` | `number \| false` | `500` | Số mili giây mỗi pha nhấp nháy, hoặc `false` để caret đứng yên. |
| `maskChar` | `string` | `"•"` | Ký tự dùng để vẽ giá trị bị che. |
| `rows` | `number` | `3` | Số dòng một ô nhiều dòng hiện. |
| `maxRows` | `number` | `rows` | Ô nhiều dòng lớn dần theo văn bản tới bấy nhiêu dòng, sau đó cuộn. |
| `invalid` | `boolean` | `false` | Đọc giá trị là không hợp lệ. |
| `description` | `string` | | Được đọc sau giá trị: một gợi ý, hoặc điều gì đang sai. |
| `fieldRef` | `(field: TextField) => void` | | Nhận trạng thái và thao tác của ô nhập. |

Khi không có `height`, ô cao bằng các dòng của nó cộng padding theo chiều dọc.

### `createTextField(props, view, options?)`

Trạng thái và hành vi của một ô nhập văn bản, không có phần tử nào. Hãy gọi nó bên trong một component. `props` (`TextFieldProps`, mà `Input` cũng nhận):

| Prop | Kiểu | Mô tả |
| --- | --- | --- |
| `value` | `string` | Giá trị controlled. Ô chỉ thay đổi khi bạn cập nhật nó từ `onValueChange`. |
| `defaultValue` | `string` | Giá trị ban đầu khi uncontrolled. |
| `onValueChange` | `(value, unformatted) => void` | Mỗi lần chỉnh sửa; khi có `format`, tham số thứ hai là giá trị không có định dạng. |
| `placeholder` | `string` | Hiện khi giá trị trống. |
| `disabled` | `boolean` | Không focus, không chỉnh sửa. |
| `readOnly` | `boolean` | Có caret và vùng chọn, có thể sao chép, từ chối chỉnh sửa. |
| `masked` | `boolean` | Mật khẩu: được vẽ che đi, từ chối sao chép và cắt, dùng bàn phím mật khẩu. |
| `maxLength` | `number` | Văn bản gõ và dán bị cắt cho vừa. Đếm ký tự như người đọc thấy, nên một emoji là một ký tự. |
| `pattern` | `RegExp` | Mọi giá trị phải khớp với nó (kiểm tra cả giá trị: `/^\d*$/`); chỉnh sửa làm sai mẫu sẽ bị từ chối. |
| `allow` | `(value) => boolean` | Chỉnh sửa làm nó trả về false sẽ bị từ chối. |
| `format` | `string \| NumberFormat` | Định hình giá trị khi gõ: `9` một chữ số, `A` một chữ cái, `*` một chữ cái hoặc chữ số, `\` giữ nguyên ký tự kế tiếp, phần còn lại được chèn sẵn cho bạn; hoặc `{ type: "number", separator?, decimal?, decimals?, negative? }`. |
| `inputMode` | `"text" \| "numeric" \| "decimal" \| "email" \| "tel" \| "url" \| "search"` | Bàn phím ảo cần yêu cầu. Mặc định: theo `format`, nếu không thì `"text"`. |
| `multiline` | `boolean` | Nhiều dòng: Enter xuống dòng, Up và Down di chuyển giữa các dòng. |
| `clearOnEscape` | `boolean` | Back hoặc Escape xóa giá trị trước khi kết thúc chỉnh sửa. |
| `onSubmit` | `(value) => void` | Enter khi đang chỉnh sửa một dòng (Ctrl+Enter với nhiều dòng); sau đó kết thúc chỉnh sửa. |
| `onEditingChange` | `(editing) => void` | Bắt đầu hoặc kết thúc chỉnh sửa. |
| `onPaste` | `(text, data?) => boolean \| void` | Văn bản được dán trước khi chèn; trả về `true` để không chèn gì. `data.files` chứa ảnh và tệp được dán, nếu adapter có chuyển chúng (xem [Dán ảnh và tệp](#dán-ảnh-và-tệp)). |
| `extensions` | `TextFieldExtension[]` | Tính năng tùy chọn: `contextMenu()`, `touchMenu()`, `tokens()`. Được đọc một lần, khi ô nhập được tạo. |

`view` (`TextFieldView`) cho ô nhập biết văn bản được bố trí ra sao: `measure(text)` là độ rộng một đoạn văn bản theo font của ô (lấy từ [`useMeasureText`](/base/host#dịch-vụ)), `width()` là độ rộng vùng văn bản (0 khi không bao giờ cuộn), `lineHeight()`, `rows()` số dòng hiện cùng lúc, `maskChar()` và `margin()` tùy chọn, khoảng chừa giữa caret và mép khi cuộn. `options.caretBlink` là một accessor cho pha nhấp nháy tính bằng mili giây, hoặc `false`. `options.origin` là một accessor cho vị trí bắt đầu của vùng văn bản trong node (padding và tiền tố): các menu dùng nó để tự đặt vị trí.

Nó trả về một `TextField`:

| Thành phần | Mô tả |
| --- | --- |
| `value()`, `selection()`, `editing()` | Giá trị, vùng chọn (`{ anchor, focus }`, chỉ số trong chuỗi) và việc có đang chỉnh sửa hay không. |
| `display()`, `lines()` | Giá trị như được vẽ (che hay không), và chia theo dòng (`{ start, end, text }`). |
| `rows()` | Số dòng cần hiện: chiều cao của ô nhiều dòng tính theo dòng. |
| `caret()`, `selectionRects()` | Hình chữ nhật của caret và của vùng chọn, mỗi dòng một hình, theo tọa độ nội dung. |
| `scroll()` | `{ x, y }` để dời nội dung, giữ caret trong tầm nhìn. |
| `caretOn()` | Caret nhấp nháy có đang ở pha hiện hay không. |
| `startEditing(selection?)`, `stopEditing()` | Bắt đầu chỉnh sửa (caret ở cuối, hoặc theo vùng chọn) và kết thúc. |
| `setValue(value)`, `select(selection?)` | Đặt giá trị như một chỉnh sửa có thể hoàn tác (một nút xóa), và chọn một đoạn hoặc tất cả. |
| `handles()` | `{ start, end }`, hình chữ nhật của caret ở mỗi đầu của vùng chọn tạo bằng cảm ứng, theo tọa độ nội dung, hoặc `null`: chỗ để vẽ các tay nắm vùng chọn. |
| `onKeyDown`, `onPointerDown`, `onPointerMove`, `onPointerUp`, `onFocusChange` | Các trình xử lý cho `Focusable` chứa ô nhập. Các trình xử lý con trỏ nhận điểm theo tọa độ của vùng văn bản (trừ đi padding và tiền tố). |
| `focusable` | Thêm prop cho `Focusable` đó, do các extension điền vào (một `ref`, `onContextMenu`): hãy spread chúng lên nó. |
| `layer` | Những gì một extension vẽ cùng văn bản (chip của token nội dòng): vẽ nó trong vùng văn bản, cuộn cùng văn bản, dưới caret. |
| `indexAt(x, y)` | Chỉ số trong giá trị gần nhất với một điểm theo tọa độ của vùng văn bản. |
| `insert(text, data?)` | Chèn văn bản tại vùng chọn như một lần dán, qua `onPaste` và các bộ lọc. |

#### Extension

`TextFieldExtension` là một hàm `(field, props, place, view) => void` mà ô nhập gọi một lần, khi được tạo. Nó có thể bọc các trình xử lý của ô nhập (`field.onKeyDown = …`, gọi lại trình xử lý mà nó thay thế), thêm prop cho node vào `field.focusable`, và vẽ những thứ của riêng nó (trong một `Overlay`, hoặc cùng văn bản trong `field.layer`). Nó có thể bọc `view.measure` để chừa chỗ trong văn bản, như `tokens` làm. `contextMenu`, `touchMenu` và `tokens` được xây theo cách này, và `createEditMenu(field, props, place, options)` từ `@tv-ui/base/input/edit-menu` cho extension của bạn cùng menu đó, các lệnh và cách đặt vị trí của nó.

## Trạng thái

| Trạng thái | Khi nào |
| --- | --- |
| `$focus` | Ô nhập có focus, dù có đang chỉnh sửa hay không. |
| `$disabled` | `disabled` là true. |

Việc chỉnh sửa không có trạng thái riêng: hãy tạo style từ `onEditingChange`, hoặc đọc `editing()` qua `fieldRef`.

## Focus và phím remote

Khi ô nhập có focus nhưng chưa chỉnh sửa, các phím mũi tên di chuyển focus, và ô nhập là một điểm dừng như một nút.

| Phím | Không chỉnh sửa | Đang chỉnh sửa |
| --- | --- | --- |
| **Enter** / OK | Bắt đầu chỉnh sửa, caret ở cuối. | Một dòng: `onSubmit`, rồi kết thúc chỉnh sửa. Nhiều dòng: xuống dòng; Ctrl+Enter gửi đi. |
| **Back** / **Escape** | Không giữ lại: ứng dụng nhận phím. | Kết thúc chỉnh sửa, giữ giá trị (với `clearOnEscape`, xóa giá trị trước). |
| **Left** / **Right** | Di chuyển focus. | Di chuyển caret. |
| **Up** / **Down** | Di chuyển focus. | Một dòng: di chuyển focus, và kết thúc chỉnh sửa. Nhiều dòng: di chuyển giữa các dòng, giữ nguyên cột của caret; vượt qua dòng đầu hoặc cuối thì di chuyển focus. |
| Một ký tự | Bắt đầu chỉnh sửa và gõ ký tự đó. | Thay vùng chọn bằng ký tự đó. |
| **Backspace**, **Delete** | | Xóa ký tự (hoặc vùng chọn) trước hoặc sau caret. |

Với bàn phím: Shift+mũi tên, Shift+Home và Shift+End để chọn; Ctrl hoặc Alt với các mũi tên, Backspace và Delete làm việc theo từ; Home và End tới hai đầu dòng, Ctrl+Home và Ctrl+End tới hai đầu giá trị; Ctrl+A chọn tất cả; Ctrl+Z, Ctrl+Y và Ctrl+Shift+Z hoàn tác và làm lại (văn bản gõ được hoàn tác theo từng đợt); Ctrl+C, Ctrl+X và Ctrl+V dùng clipboard. Trên Mac, Cmd thay cho Ctrl, và Cmd với các mũi tên tới hai đầu. Tab được để lại cho ứng dụng.

Khi con trỏ đang được dùng với một adapter ẩn dáng focus (`focusVisible` với `@tv-ui/adapter-solidtv`), mục có focus của menu chỉnh sửa cũng không được vẽ. Focus vẫn ở nguyên chỗ, và phím kế tiếp vẽ lại nó (xem [Host components](/base/host#dáng-focus-khi-dùng-con-trỏ)).

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** gán `$hover` cho ô nhập; focus vẫn ở chỗ cũ.
- **Nhấn** focus ô, bắt đầu chỉnh sửa và đặt caret ở ký tự dưới con trỏ, kể cả khi đã cuộn hay ngắt dòng.
- **Kéo** chọn từ chỗ bắt đầu nhấn tới con trỏ, theo cả hai chiều; vượt ra ngoài mép ô thì chọn tới đầu hoặc cuối, và ô một dòng cuộn theo.
- **Shift+click** mở rộng vùng chọn từ điểm neo của nó.
- **Double click** chọn một từ (cả giá trị với ô bị che), và kéo tiếp từ đó mở rộng vùng chọn theo từng từ trọn vẹn. **Triple click** chọn tất cả.
- **Nhấp chuột phải**, với `contextMenu()`: mở menu chỉnh sửa tại con trỏ (xem [Menu chuột phải](#menu-chuột-phải)).
- **Bị vô hiệu hóa:** ô bị vô hiệu hóa bỏ qua hover, nhấn và chạm.

Trong khi đang giữ một lần kéo, rê chuột không đánh dấu component khác.

## Cảm ứng và vùng chọn

Trên điện thoại hoặc màn hình cảm ứng, khi [`usePointer`](/base/pointer) đang chạy:

- **Chạm** focus ô, bắt đầu chỉnh sửa với caret dưới ngón tay, và mở bàn phím ảo. Ô nhập mở phần nhập văn bản của nền tảng ngay trong lúc xử lý cú chạm, đó là lúc iOS Safari và Android Chrome cho phép bàn phím hiện lên. Chạm vào ô đang chỉnh sửa thì di chuyển caret.
- **Chạm hai lần** chọn một từ; **chạm ba lần** chọn tất cả.
- **Nhấn giữ** (nửa giây, `LONG_PRESS` tính bằng mili giây) chọn từ dưới ngón tay, cả giá trị với ô bị che, và hiện một **tay nắm vùng chọn** ở mỗi đầu. Giữ ngón tay và kéo để mở rộng vùng chọn; nhấc tay lên thì bắt đầu chỉnh sửa với vùng chọn đó.
- **Tay nắm:** kéo một tay nắm để dời đầu đó của vùng chọn; đầu kia đứng yên. Một phím, văn bản được gõ hoặc một lần nhấn chuột sẽ ẩn chúng. Vẽ chúng bằng `handleColor`, hoặc từ `handles()` trong một ô nhập của riêng bạn.
- **Cuộn:** ngón tay di chuyển trước khi kịp nhấn giữ là một lần cuộn. Trang cuộn và ô nhập không thay đổi gì.
- **Menu chỉnh sửa**, với `touchMenu()`: một thanh Cut, Copy, Paste và Select all phía trên vùng chọn khi nhấc ngón tay sau lần nhấn giữ (xem [Menu chỉnh sửa khi chạm](#menu-chỉnh-sửa-khi-chạm)).

Vùng chọn luôn khớp với phần nhập văn bản của nền tảng, nên thao tác sao chép, cắt và dán của bàn phím ảo và của hệ thống đều tác động lên nó, và các phím clipboard của chính ô nhập vẫn hoạt động như trước.

## Trợ năng

Các mục của menu chỉnh sửa là điểm dừng focus và đọc nhãn của chúng (`"Copy"`); focus chuyển tới mục đầu tiên khi menu chuột phải mở và trở về ô nhập khi menu đóng. Menu cảm ứng không nhận focus. Một gợi ý đọc nhãn của nó khi con trỏ chuyển focus tới nó. Lời đọc của chính ô nhập đọc giá trị như nó đang có, nên một token được đọc như một ký tự không rõ: để đọc tên người và tài liệu trong đó, hãy đọc `tokensToText(value, table)` bằng [`useAnnounce`](/base/host#dịch-vụ) khi cần, hoặc đặt nó vào `description`.

Khi nhận focus, trình đọc màn hình đọc nhãn, loại ô, trạng thái và giá trị, rồi đến `invalid` và `description`: `"Name, text field, Ada"`, `"Password, password field, 11 characters"` (giá trị bị che không bao giờ được đọc), `"Notes, text area, read only, empty"`. Ô trống thì đọc placeholder. Khi bắt đầu chỉnh sửa, nó đọc `"Editing"`.

## Adapter

Ngoài các host component, `Input` cần ba thứ từ adapter: `onKeyDown` và các trình xử lý con trỏ của `Focusable` (`onPointerDown`, rồi `onPointerMove` và `onPointerUp` cho lần nhấn mà nó nhận), `onLayout` của `Box` (để đặt văn bản vừa giữa tiền tố và hậu tố), và `measureText`. Có thêm `openTextInput` thì việc chỉnh sửa mở phần nhập văn bản của nền tảng: ô nhập đưa cho nó giá trị và vùng chọn, rồi nhận lại những gì bàn phím ảo, bộ gõ (soạn chữ, như tiếng Việt hay tiếng Hàn) hoặc thao tác dán đưa vào. Adapter trả về `null` ở nơi không có thứ đó, và khi đó ô nhập tự nhận phím, với một clipboard của riêng nó.

`@tv-ui/adapter-solidtv` đo bằng số đo font của renderer và mở một DOM `<input>` ẩn, trong suốt (một `<textarea>` cho nhiều dòng) với `inputmode` được yêu cầu, giúp hiện bàn phím ảo trên TV và điện thoại. Nó ánh xạ các phím Back của remote (webOS `GoBack` 461, Tizen `XF86Back` 10009) thành `"Back"`. Con trỏ của nó đưa các lần nhấn, di chuyển và nhả bằng chuột và cảm ứng tới ô nhập, giữ cho việc kéo chọn không cuộn trang, và ngăn canvas của ứng dụng phóng to khi chạm hai lần hoặc hiện menu nhấn giữ của trình duyệt.

Các tính năng tùy chọn cần thêm từ adapter, mỗi thứ đều không bắt buộc trong `HostAdapter`: `Overlay` (một lớp nằm trên ứng dụng, cho các menu) và `bounds(node)` (vị trí của một node trên stage) cho cả hai menu, `onContextMenu` của `Focusable` cho nhấp chuột phải, một `clipboard` (`writeText`, `read`) cho Copy, Cut và Paste của menu, và tệp trong `TextInputSession.onPaste(text, data)` cho tệp được dán. Thiếu chúng thì không có gì hỏng: không menu nào được vẽ, các menu dùng clipboard của riêng chúng, và `onPaste` chỉ nhận văn bản. `@tv-ui/adapter-solidtv` cung cấp mỗi thứ dưới dạng một module tùy chọn, thêm vào bằng `createRendererWith` (hoặc `extendAdapter` với `HostProvider`):

```tsx
import { createRendererWith } from "@tv-ui/adapter-solidtv";
import { clipboard } from "@tv-ui/adapter-solidtv/clipboard";
import { overlay } from "@tv-ui/adapter-solidtv/overlay";
import { pasteFiles } from "@tv-ui/adapter-solidtv/paste-files";
import { rightClick } from "@tv-ui/adapter-solidtv/right-click";

const { render } = createRendererWith([
  overlay,
  rightClick,
  clipboard,
  pasteFiles,
]);
```

- `overlay` vẽ các menu trên một lớp nằm trên node gốc của ứng dụng.
- `hover` báo con trỏ đang ở trên ô nhập tới `onHover`, cho phần xem trước của token.
- `rightClick` biến sự kiện `contextmenu` của trình duyệt thành `onContextMenu` trên ô nhập dưới con trỏ và chặn menu riêng của trình duyệt ở ô đã nhận nó. Nhấn giữ bằng cảm ứng được để lại cho menu cảm ứng.
- `clipboard` sao chép bằng `navigator.clipboard.writeText` và dán bằng `navigator.clipboard.read` (hoặc `readText`). Trình duyệt chỉ cho phép điều này trên trang an toàn (HTTPS hoặc localhost) và có thể hỏi người dùng trước; khi bị từ chối, các menu quay về clipboard của riêng chúng, bên trong ứng dụng.
- `pasteFiles` chuyển các tệp của sự kiện DOM `paste` (`clipboardData.files`) tới `onPaste`. Trình duyệt trên máy tính chuyển ảnh và tệp đã sao chép. Trên điện thoại, lần dán đến từ menu dán hoặc bàn phím của hệ thống, và trình duyệt chỉ chuyển ảnh ở nơi nó hỗ trợ dán ảnh. Trình duyệt TV (webOS, Tizen) không có clipboard tệp: `data.files` luôn trống ở đó. Trình duyệt không bao giờ tiết lộ đường dẫn của tệp, và một số để trống `name` với ảnh được sao chép.

## Theme token

Không có.

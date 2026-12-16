---
title: Input
description: An unstyled text field, and the text-field state to build your own.
group: Base
order: 15
---

`Input` is an unstyled text field: a focus stop that edits text when the user presses Enter or clicks it. It draws the value, the placeholder, a blinking caret and the selection, scrolls to keep the caret in view, and takes text from the remote, a keyboard, the platform's on-screen keyboard, the mouse and touch: a tap edits, a drag or a long press selects. You give it its look. `createTextField` is the same state and behavior without any element, for a field drawn your own way.

The editing rules themselves (moving by character and word, deleting, filters, formats, undo, line wrapping) are plain functions in `@tv-ui/core` with no Solid in them: `editText`, `textKeyAction`, `filterEdit`, `applyFormat`, `wrapLines` and the history helpers.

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

The menus are opt-in modules: an app that does not import them does not ship them. Each is an extension you hand to the field's `extensions`:

```tsx
import { contextMenu } from "@tv-ui/base/input/context-menu";
import { touchMenu } from "@tv-ui/base/input/touch-menu";
import { tokens, createTokenTable } from "@tv-ui/base/input/tokens";
// The menu both share, to draw or reuse on its own:
import { EditMenu, createEditMenu } from "@tv-ui/base/input/edit-menu";
```

## Usage

The examples give the field one look so its frame and focus show:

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

Controlled, the owner holds the value (`field` below stands for the look above):

<tv-preview name="base/input/controlled"></tv-preview>

```tsx
const [name, setName] = createSignal("Grace");

<List orientation="vertical" gap={24}>
  <Input label="Name" value={name()} onValueChange={setName} style={field} />
  <Text>{`${name().length} characters`}</Text>
</List>;
```

Masked, for a password: every character is drawn as `maskChar`, and copy and cut are refused. Click anywhere in it to place the caret:

<tv-preview name="base/input/masked"></tv-preview>

```tsx
<Input label="Password" masked defaultValue="password123" style={field} />;
```

Several lines: Enter breaks the line and the text wraps at the field's width. The field shows `rows` lines and grows to `maxRows`, then scrolls:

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

### Right-click menu

`contextMenu()` gives the field a menu on a right click: Cut, Copy, Paste and Select all, only those that apply. A read-only field offers Copy and Select all; a masked one never offers Cut or Copy. A right click outside the selection moves the caret there first; inside it, the selection stays. The menu takes the remote's focus: the arrows move through it, OK chooses, Back or Escape close it, and so does a click anywhere else. The ContextMenu key and Shift+F10 open it at the caret.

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

The menu needs the adapter's overlay and right clicks; see [Adapters](#adapters). `extensions` is read once, when the field is created.

Items of your own come before the built-in ones. Each gets the menu's context: the field, the `index` of the character under the pointer, and whether it was `inSelection`. `labels` renames (or translates) the built-in items, and `look` styles the menu (`fontSize`, `textColor`, `color`, `focusColor`, `focusTextColor`, `border`, `radius`, `padding`, `itemHeight`, `itemPadding`):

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

To show a menu of your own, return `true` from `onOpen`: the kit's stays closed, and the context tells you where (`x`, `y` on the stage), which commands apply (`commands`), and runs one for you (`run("copy")`). `render` keeps the kit's behavior and draws the menu your own way, with the props of `EditMenu`. `enabled: false`, or an accessor, turns the menu off:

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

### Touch edit menu

`touchMenu()` shows the same menu as a bar above a touch selection. After a long press selects a word, it offers Cut, Copy, Paste and Select all (those that apply); after a long press on a space or in an empty field, Paste and Select all. It steps aside while a finger is down (dragging a handle, scrolling) and comes back above the selection when the finger lifts. A tap on the selection brings it back. It goes, with the handles, when anything else moves the selection: a key, typing, a tap elsewhere. It takes the same options as `contextMenu` except `onOpen`, and the two can be used together:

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

### Pasting images and files

`onPaste` gets every paste before it is inserted. With an adapter that passes files, its second argument holds what came with the text: `data.files`, each with `name`, `type` (a MIME type), `size` and `data` (the platform's own object: a `File` in a browser). Return `true` to take the paste: nothing is inserted. A paste of files alone does not change the value unless you insert something.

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

### Caret blink

`caretBlink` is the time of each blink phase in milliseconds, or `false` for a steady caret. A change reaches a field that is already blinking. The styled [Input](/components/input#caret-blink) takes an app-wide default from the theme.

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

### Inline tokens

`tokens()` from `@tv-ui/base/input/tokens` puts atomic tokens in the text: a person after `@`, a document, a tag, each drawn as a chip. A token is one character of the value (from Unicode's private use area), and a **token table** from `createTokenTable()` says which token each character stands for. Being one character, a token is atomic: the caret steps over it, a selection takes all of it or none, and Backspace deletes it whole. The field makes room for the chip in the text and draws it there, scrolled and clipped with the text.

- **Inserting:** a trigger (`char`, default `"@"`) offers tokens from `suggest(query)` as the query is typed (a promise works too). Up and Down move through them, Enter or Tab inserts one (with a space after it), Escape closes them. A click or a tap inserts one too.
- **Activating:** the arrows select a token before they step past it. With the token selected, OK or Enter calls `onActivate(token, index)`, and so does a click or a tap on its chip.
- **Preview:** `preview(token)` returns a text or an element, shown above the chip while the pointer is on it or the token is selected.
- **Appearance:** `look` (`fontSize`, `textColor`, `color`, `selectedColor`, `radius`, `padding`, and `menuColor`, `activeColor`, `menuTextColor`, `border` for the suggestions and the preview), or `render` to draw the chip yourself with the props of `TokenChip` (`token`, `width`, `height`, `selected`).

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

`derive` turns typed text into tokens: each rule has a `pattern` and returns a `token(match)`, or `null` to leave the text. A match becomes a token once the next character is typed (a space, a punctuation mark), so it never changes under the caret. Text pasted or restored elsewhere is converted at once. `TokenText` shows a value with its tokens outside a field, on one line:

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

**Saving, restoring and submitting.** The value holds private-use characters that only mean something with its table, so save it through the functions of `@tv-ui/core/text-tokens`, with no Solid in them:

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

`toSegments` keeps each token's `data` (JSON when your data is); `toMarkup` writes `@[label](kind:id)`, escaping `]` and `)`. `fromMarkup` can look each token up again, or return `null` to keep its label as text. Share one table between the fields and views that show the same tokens: a copy and a paste between them keeps the tokens, while a token character the table does not know (from another app) is dropped, so text from outside cannot forge a token.

**Which fields can hold tokens.** `tokenSupport(props)` says why a field cannot, or `null`: a masked field (its value is hidden), a field with a `format` or a `pattern` (they reshape or test every character, which a token is not), and a field whose `inputMode` is not `"text"` or `"search"`. `tokens()` on such a field does nothing but warn in the console. A token counts as one character for `maxLength`.

The suggestions and the preview are drawn in the adapter's overlay, and the preview on hover needs `onHover`: with `@tv-ui/adapter-solidtv`, add `overlay` and `hover` (see [Adapters](#adapters)). Without them, tokens still insert from the keyboard, draw and edit.

### Your own field on `createTextField`

A four-digit PIN drawn as boxes. The field state handles the keys, the platform keyboard, the filter and the value; the view only draws:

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

`Input` accepts every [Focusable](/base/host#focusable) prop except `children`, `onPress`, `onKeyDown`, `onPointerDown`, `onPointerMove`, `onPointerUp` and `onContextMenu` (`label`, `disabled`, `autofocus`, `onFocusChange`, `style`, `width`, `padding` and the rest), every `createTextField` prop below, plus:

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `prefix`, `suffix` | `Element` | | Drawn inside the field, before and after the text. |
| `fontFamily` | `string` | adapter's | The text's font. |
| `fontSize` | `number` | `30` | The text's size. |
| `lineHeight` | `number` | `fontSize * 4 / 3` | Height of a line, and of a one-line field's text area. |
| `textColor` | `Color` | adapter's | The value's color. |
| `placeholderColor` | `Color` | | The placeholder's color. |
| `caretColor` | `Color` | | The caret's color. |
| `selectionColor` | `Color` | | The selection's highlight, behind the text. |
| `handleColor` | `Color` | `caretColor` | The selection handles a touch selection shows below the text. |
| `caretWidth` | `number` | `3` | The caret's width, centered on the boundary between two characters. |
| `textAlign` | `"start" \| "center"` | `"start"` | Where a one-line text sits in its area. Centered, the caret, the selection and where a click or a tap lands move with it; a line longer than the area starts at its start and scrolls. A multi-line field always starts at its start. |
| `caretBlink` | `number \| false` | `500` | Milliseconds per blink phase, or `false` for a steady caret. |
| `maskChar` | `string` | `"•"` | What a masked value is drawn with. |
| `rows` | `number` | `3` | Lines a multi-line field shows. |
| `maxRows` | `number` | `rows` | A multi-line field grows with its text up to this many lines, then scrolls. |
| `invalid` | `boolean` | `false` | Announces the value as invalid. |
| `description` | `string` | | Announced after the value: a hint, or what is wrong. |
| `fieldRef` | `(field: TextField) => void` | | Receives the field's state and actions. |

Without `height`, a field is as tall as its lines plus its vertical padding.

### `createTextField(props, view, options?)`

The state and behavior of a text field, without any element. Call it inside a component. `props` (`TextFieldProps`, which `Input` takes too):

| Prop | Type | Description |
| --- | --- | --- |
| `value` | `string` | Controlled value. The field changes only when you update it from `onValueChange`. |
| `defaultValue` | `string` | Initial value when uncontrolled. |
| `onValueChange` | `(value, unformatted) => void` | Every edit; with a `format`, the second argument is the value without it. |
| `placeholder` | `string` | Shown while the value is empty. |
| `disabled` | `boolean` | No focus, no edits. |
| `readOnly` | `boolean` | Caret and selection, can be copied from, refuses edits. |
| `masked` | `boolean` | A password: drawn masked, copy and cut refused, a password keyboard. |
| `maxLength` | `number` | Typed and pasted text is cut to fit. Counts characters as people see them, so an emoji is one. |
| `pattern` | `RegExp` | Every value must match it (test the whole value: `/^\d*$/`); an edit that breaks it is refused. |
| `allow` | `(value) => boolean` | An edit that makes it false is refused. |
| `format` | `string \| NumberFormat` | Shapes the value as it is typed: `9` a digit, `A` a letter, `*` a letter or digit, `\` makes the next character literal, the rest is inserted for you; or `{ type: "number", separator?, decimal?, decimals?, negative? }`. |
| `inputMode` | `"text" \| "numeric" \| "decimal" \| "email" \| "tel" \| "url" \| "search"` | The on-screen keyboard to ask for. Default: from `format`, else `"text"`. |
| `multiline` | `boolean` | Several lines: Enter breaks the line, Up and Down move between lines. |
| `clearOnEscape` | `boolean` | Back or Escape clears a value before it ends editing. |
| `onSubmit` | `(value) => void` | Enter while editing one line (Ctrl+Enter with several); editing then ends. |
| `onEditingChange` | `(editing) => void` | Editing starts or ends. |
| `onPaste` | `(text, data?) => boolean \| void` | Pasted text before it is inserted; return `true` to insert nothing. `data.files` holds pasted images and files, where the adapter passes them (see [Pasting images and files](#pasting-images-and-files)). |
| `extensions` | `TextFieldExtension[]` | Opt-in features: `contextMenu()`, `touchMenu()`, `tokens()`. Read once, when the field is created. |

`view` (`TextFieldView`) tells the field how its text is laid out: `measure(text)` the width of a run of text in the field's font (from [`useMeasureText`](/base/host#services)), `width()` the width of the text area (0 when it never scrolls), `lineHeight()`, `rows()` lines shown at once, `maskChar()` and an optional `margin()` kept between the caret and the edge when it scrolls. `options.caretBlink` is an accessor for the blink phase in milliseconds, or `false`. `options.origin` is an accessor for where the text area starts in the node (the padding and the prefix): the menus place themselves with it.

It returns a `TextField`:

| Member | Description |
| --- | --- |
| `value()`, `selection()`, `editing()` | The value, the selection (`{ anchor, focus }`, string indexes) and whether it is editing. |
| `display()`, `lines()` | The value as drawn (masked or not), and in lines (`{ start, end, text }`). |
| `rows()` | Lines to show: a multi-line field's height in lines. |
| `caret()`, `selectionRects()` | The caret's rectangle and the selection's, one per line, in content coordinates. |
| `scroll()` | `{ x, y }` to move the content by, to keep the caret in view. |
| `caretOn()` | Whether a blinking caret is in its visible phase. |
| `startEditing(selection?)`, `stopEditing()` | Starts editing (the caret at the end, or the selection) and ends it. |
| `setValue(value)`, `select(selection?)` | Sets the value as an undoable edit (a clear button), and selects a range or everything. |
| `handles()` | `{ start, end }`, the caret's rectangle at each end of a selection made by touch, in content coordinates, or `null`: where to draw the selection handles. |
| `onKeyDown`, `onPointerDown`, `onPointerMove`, `onPointerUp`, `onFocusChange` | Handlers for the `Focusable` that holds the field. The pointer handlers take the point in the text area's coordinates (subtract the padding and the prefix). |
| `focusable` | More props for that `Focusable`, which extensions fill in (a `ref`, `onContextMenu`): spread them on it. |
| `layer` | What an extension draws with the text (inline tokens' chips): draw it in the text area, scrolled with the text, under the caret. |
| `indexAt(x, y)` | The value index nearest a point in the text area's coordinates. |
| `insert(text, data?)` | Inserts text at the selection as a paste would, through `onPaste` and the filters. |

#### Extensions

A `TextFieldExtension` is a function `(field, props, place, view) => void` that the field calls once, when it is created. It may wrap the field's handlers (`field.onKeyDown = …`, calling the one it replaced), add props for the node to `field.focusable`, and draw anything of its own (in an `Overlay`, or with the text in `field.layer`). It may wrap `view.measure` to make room in the text, as `tokens` does. `contextMenu`, `touchMenu` and `tokens` are built this way, and `createEditMenu(field, props, place, options)` from `@tv-ui/base/input/edit-menu` gives your own extension the same menu, its commands and its placement.

## States

| State | When |
| --- | --- |
| `$focus` | The field has focus, editing or not. |
| `$disabled` | `disabled` is true. |

Editing has no state of its own: style it from `onEditingChange`, or read `editing()` through `fieldRef`.

## Focus and remote keys

When the field has focus but is not editing, the arrow keys move focus, and the field is a stop like a button.

| Key | Not editing | Editing |
| --- | --- | --- |
| **Enter** / OK | Starts editing, the caret at the end. | One line: `onSubmit`, then ends editing. Several lines: breaks the line; Ctrl+Enter submits. |
| **Back** / **Escape** | Not consumed: the app gets it. | Ends editing, keeping the value (with `clearOnEscape`, clears it first). |
| **Left** / **Right** | Moves focus. | Moves the caret. |
| **Up** / **Down** | Moves focus. | One line: moves focus, and editing ends. Several lines: moves between lines, keeping the caret's column; past the first or last line moves focus. |
| A character | Starts editing and types it. | Replaces the selection with it. |
| **Backspace**, **Delete** | | Deletes the character (or the selection) before or after the caret. |

With a keyboard: Shift+arrows, Shift+Home and Shift+End select; Ctrl or Alt with the arrows, Backspace and Delete works by word; Home and End go to the line's edges, Ctrl+Home and Ctrl+End to the value's; Ctrl+A selects all; Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z undo and redo (typing is undone a run at a time); Ctrl+C, Ctrl+X and Ctrl+V use the clipboard. Cmd stands in for Ctrl on a Mac, where Cmd with the arrows goes to the edges. Tab is left to the app.

While the pointer is in use under an adapter that hides the focus look (`focusVisible` under `@tv-ui/adapter-solidtv`), the focused item of the edit menu is not drawn either. The focus stays where it is, and the next key draws it again (see [Host components](/base/host#the-focus-look-under-the-pointer)).

## Mouse and pointer

With [`usePointer`](/base/pointer) running:

- **Hover** gives the field `$hover`; the focus stays where it is.
- **Press** focuses it, starts editing and places the caret at the character under the pointer, scrolled or wrapped.
- **Drag** selects from where the press started to the pointer, either way; past the field's edge it selects to the start or the end, and a one-line field scrolls with it.
- **Shift+click** extends the selection from its anchor.
- **Double click** selects a word (all of a masked value), and dragging on from it extends the selection a whole word at a time. **Triple click** selects all.
- **Right click**, with `contextMenu()`: opens the edit menu at the pointer (see [Right-click menu](#right-click-menu)).
- **Disabled:** a disabled field ignores hover, presses and touches.

While a drag is held, hover does not mark other components.

## Touch and selection

On a phone or a touch screen, with [`usePointer`](/base/pointer) running:

- **Tap** focuses the field, starts editing with the caret under the finger, and opens the on-screen keyboard. The field opens the platform's text entry while the tap is being handled, which is when iOS Safari and Android Chrome allow a keyboard to come up. A tap on a field that is already editing moves the caret.
- **Double tap** selects a word; **triple tap** selects all.
- **Long press** (half a second, `LONG_PRESS` in milliseconds) selects the word under the finger, the whole value in a masked field, and shows a **selection handle** at each end. Keep the finger down and drag to extend the selection; lifting it starts editing with that selection.
- **Handles:** drag one to move that end of the selection; the other end stays. A key, typed text or a mouse press hides them. Draw them with `handleColor`, or from `handles()` in a field of your own.
- **Scrolling:** a finger that moves before the long press is a scroll. The page scrolls and the field changes nothing.
- **Edit menu**, with `touchMenu()`: a bar of Cut, Copy, Paste and Select all above the selection when a long press lifts (see [Touch edit menu](#touch-edit-menu)).

The selection is kept in step with the platform's text entry, so the on-screen keyboard's and the system's copy, cut and paste act on it, and the field's own clipboard keys work as before.

## Accessibility

The edit menu's items are focus stops that announce their labels (`"Copy"`); focus goes to the first one when the right-click menu opens and back to the field when it closes. The touch menu does not take focus. A suggestion announces its label when the pointer moves focus to it. The field's own announcement reads its value as it is, so a token is read as an unknown character: to read the people and documents in it, announce `tokensToText(value, table)` with [`useAnnounce`](/base/host#services) when it matters, or put it in the `description`.

On focus the announcer reads the label, the kind of field, the state and the value, then `invalid` and the `description`: `"Name, text field, Ada"`, `"Password, password field, 11 characters"` (a masked value is never read), `"Notes, text area, read only, empty"`. An empty field reads its placeholder. Starting to edit announces `"Editing"`.

## Adapters

`Input` needs three things from the adapter beyond the host components: `Focusable`'s `onKeyDown` and pointer handlers (`onPointerDown`, then `onPointerMove` and `onPointerUp` for a press it takes), a `Box`'s `onLayout` (to fit the text between a prefix and a suffix), and `measureText`. With `openTextInput` as well, editing opens the platform's text entry: the field hands it the value and selection, and takes back what the on-screen keyboard, an input method (composing text, such as Vietnamese or Korean) or a paste puts in it. An adapter returns `null` where there is no such thing, and the field takes keys alone, with a clipboard of its own.

`@tv-ui/adapter-solidtv` measures with the renderer's font metrics and opens a hidden, transparent DOM `<input>` (a `<textarea>` for several lines) with the asked-for `inputmode`, which brings up the on-screen keyboard on TVs and phones. It maps the remote's Back keys (webOS `GoBack` 461, Tizen `XF86Back` 10009) to `"Back"`. Its pointer hands mouse and touch presses, moves and releases to the field, keeps a selection drag from scrolling the page, and stops the app's canvas from zooming on a double tap or showing the browser's long-press menu.

The opt-in features need more from the adapter, each optional in `HostAdapter`: `Overlay` (a layer above the app, for the menus) and `bounds(node)` (a node's place on the stage) for both menus, `Focusable`'s `onContextMenu` for right clicks, a `clipboard` (`writeText`, `read`) for the menus' Copy, Cut and Paste, and files in `TextInputSession.onPaste(text, data)` for pasted files. Without them, nothing breaks: no menu is drawn, the menus use a clipboard of their own, and `onPaste` gets text alone. `@tv-ui/adapter-solidtv` ships each as an opt-in module, added with `createRendererWith` (or `extendAdapter` with `HostProvider`):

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

- `overlay` draws the menus on a layer above the app's root node.
- `hover` reports a pointer over the field to `onHover`, for the tokens' preview.
- `rightClick` turns the browser's `contextmenu` event into `onContextMenu` on the field under the pointer and keeps the browser's own menu away from a field that took it. A long press by touch is left to the touch menu.
- `clipboard` copies with `navigator.clipboard.writeText` and pastes with `navigator.clipboard.read` (or `readText`). Browsers allow these only on a secure page (HTTPS or localhost) and may ask the user first; when refused, the menus fall back to their own clipboard, inside the app.
- `pasteFiles` hands the files of a DOM `paste` event (`clipboardData.files`) to `onPaste`. Desktop browsers pass copied images and files. On phones, a paste comes from the system's paste menu or keyboard, and the browser passes an image only where it supports pasting one. TV browsers (webOS, Tizen) have no file clipboard: `data.files` stays empty there. A browser never reveals a file's path, and some leave `name` empty for a copied image.

## Theme tokens

None.

---
title: Checkbox
description: Ô đánh dấu (checkbox) có style.
group: Component
order: 23
---

`Checkbox` là một control đánh dấu có nhãn: một ô vuông có viền, được tô màu `colors.primary` và hiện dấu bên trong khi được chọn, theo sau là nhãn của nó. Nó được xây dựng trên [`createToggle`](/base/toggle) và [Button](/base/button) của base.

## Import

```tsx
import { Checkbox } from "@tv-ui/component";
```

## Cách dùng

<tv-preview name="component/checkbox/usage"></tv-preview>

```tsx
<Checkbox label="Remember me on this TV" defaultPressed />;
```

Ở dạng controlled, ví dụ để thu thập các lựa chọn:

<tv-preview name="component/checkbox/controlled"></tv-preview>

```tsx
const [genres, setGenres] = createSignal<string[]>([]);
const has = (g: string) => genres().includes(g);
const set = (g: string, on: boolean) =>
  setGenres((list) => (on ? [...list, g] : list.filter((x) => x !== g)));

<List orientation="vertical" autofocus>
  <For each={["Drama", "Comedy", "Documentary"]}>
    {(genre) => (
      <Checkbox
        label={genre}
        pressed={has(genre)}
        onPressedChange={(on) => set(genre, on)}
      />
    )}
  </For>
</List>;
```

## Props

Nhận mọi prop của [Button của base](/base/button) trừ `children`, `onPress` và `label`, cùng với:

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `label` | `string` | bắt buộc | Chữ bên cạnh ô, cũng được đọc lên cùng với trạng thái. |
| `pressed` | `boolean` | | Trạng thái controlled: được chọn khi là true. |
| `defaultPressed` | `boolean` | `false` | Trạng thái ban đầu khi uncontrolled. |
| `onPressedChange` | `(pressed: boolean) => void` | | Được gọi với trạng thái tiếp theo mỗi lần bấm. |
| `disabled` | `boolean` | `false` | Độ mờ đục 40%, bỏ qua Enter, hover và click, bị bỏ qua khi điều hướng. |

Trạng thái được chọn dùng cùng tên với [Toggle](/base/toggle) (`pressed`), nên mọi control dạng toggle dùng chung một API.

## Trạng thái

| Trạng thái | Giao diện |
| --- | --- |
| chưa chọn | Ô trong suốt với viền `colors.border` dày 3 px. |
| đã chọn (`$pressed`) | Ô và viền màu `colors.primary`, dấu bên trong màu `colors.primaryForeground`. |
| `$focus` | Cả hàng có nền `colors.surface` và vòng dày `focus.ringWidth` màu `colors.ring`. |
| `$disabled` | Độ mờ đục 40%. |

## Focus và phím remote

- **Enter** chọn hoặc bỏ chọn và gọi `onPressedChange`.
- Dùng một [List](/components/list) dọc để di chuyển giữa các checkbox bằng Up và Down.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) đang chạy:

- **Rê chuột** chỉ đổi sắc nhẹ phần ô vuông (giữ nền của hàng nhãn trong suốt); focus vẫn ở chỗ cũ.
- **Click** chọn hoặc bỏ chọn và gọi `onPressedChange`, cùng con đường với Enter.
- **Bị vô hiệu hóa:** checkbox bị vô hiệu hóa bỏ qua hover và click.
- **Tắt con trỏ:** con trỏ tắt cho tới khi ứng dụng gọi [`usePointer`](/base/pointer); `usePointer({ enabled: false })` hoặc một accessor `enabled` sẽ tắt nó trên toàn ứng dụng. Không có công tắc riêng cho từng component: chỉ component bị vô hiệu hóa mới nằm ngoài tầm với của con trỏ.

## Trợ năng

Khi nhận focus, trình đọc màn hình đọc nhãn và trạng thái: `"Remember me, checked"` hoặc `"Remember me, not checked"`.

## Adapter

Chạy được trên mọi adapter: nó chỉ được dựng từ các [host component](/base/host) và theme token. Với `@tv-ui/adapter-solidtv`, góc bo tròn và viền được vẽ qua các shader mặc định của @solidtv/solid, do ứng dụng đăng ký khi khởi động (`registerDefaultShaders`).

## Theme token

`colors.foreground`, `primary`, `primaryForeground`, `border`, `surface`, `ring`; `typography.fontFamily`, `md` (ô là hình vuông cạnh `md.lineHeight`); `spacing.xs`, `sm`; `radius.sm`, `md`; `focus.ringWidth`.

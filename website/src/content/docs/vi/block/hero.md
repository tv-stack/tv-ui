---
title: HeroBanner
description: Nội dung nổi bật ở đầu màn hình, với các nút của nó, và các slide để chuyển giữa những nội dung nổi bật.
group: Block
order: 43
---

`HeroBanner` hiện một nội dung nổi bật trên khắp phần đầu màn hình: ảnh nền tràn viền dưới một lớp phủ tối, một dòng eyebrow, tiêu đề lớn, một dòng thông tin, phần mô tả ngắn và một hàng nút (thường là các [Button](/components/button)). Các phần phong phú hơn đều là tuỳ chọn (opt-in): dòng xếp hạng với huy hiệu, logo của tiêu đề, các chip, nút tròn có icon, độ tuổi ở cuối hàng nút, và slide với các chấm, ảnh thu nhỏ, vuốt và hẹn giờ. Một banner không dùng phần nào thì không mang theo mã của phần đó.

## Import

```tsx
import { HeroBanner, metaLine } from "@tv-ui/block/hero";
// Các phần opt-in, mỗi phần một subpath:
import {
  HeroAside,
  HeroChip,
  HeroChips,
  HeroLogo,
  HeroRank,
} from "@tv-ui/block/hero/parts";
import { HeroButton } from "@tv-ui/block/hero/button";
import { heroSlides } from "@tv-ui/block/hero/slides";
```

## Cách dùng

<tv-preview name="block/hero/usage"></tv-preview>

```tsx
<HeroBanner
  autofocus
  eyebrow="New season"
  title="The Glass Orchard"
  meta={["2025", "TV-14", "3 seasons", "Drama"]}
  description="Three siblings inherit a failing orchard."
  image={backdropUrl}
  actions={
    <>
      <Button onPress={play}>Play</Button>
      <Button variant="secondary" onPress={openDetails}>
        More info
      </Button>
    </>
  }
/>;
```

`metaLine(facts)` nối các thông tin như banner làm, bỏ qua giá trị rỗng: `metaLine(["2024", undefined, "PG"])` là `"2024 · PG"`.

## Billboard với slide

Banner làm billboard của màn hình Home: dòng xếp hạng có huy hiệu, logo của tiêu đề, các chip, nút có icon, nút tắt tiếng và độ tuổi ở cuối hàng nút, cùng các slide. Phím Xuống đi từ các nút tới hàng ảnh thu nhỏ; OK trên một ảnh, vuốt hoặc kéo sang ngang để chuyển slide; banner tự chuyển sau mỗi 8 giây khi focus ở nơi khác.

<tv-preview name="block/hero/billboard"></tv-preview>

```tsx
const [index, setIndex] = createSignal(0);
const item = () => featured[index()];

<HeroBanner
  autofocus
  accent="#f5a524ff"
  title={item().title}
  image={item().backdrop}
  rank={
    <HeroRank badge="TOP 10" color="#f5a524ff">
      {`#${index() + 1} in Drama today`}
    </HeroRank>
  }
  logo={<HeroLogo src={item().logo} title={item().title} height={160} />}
  meta={[item().year, item().country, item().runtime, item().age]}
  chips={
    <HeroChips>
      <HeroChip icon={star} iconFill iconColor="#f5a524ff">
        {item().rating}
      </HeroChip>
      <HeroChip color="#f5a524ff">4K</HeroChip>
      <HeroChip icon={monitor}>HDR</HeroChip>
      <HeroChip>Multi-language</HeroChip>
      <HeroChip icon={mic}>Dubbed</HeroChip>
    </HeroChips>
  }
  description={item().description}
  descriptionLines={2}
  actions={
    <>
      <HeroButton icon={play} iconFill onPress={watch}>
        Watch now
      </HeroButton>
      <HeroButton variant="secondary" icon={info} onPress={openDetails}>
        Details
      </HeroButton>
      <HeroButton variant="secondary" icon={heart} label="Add to my list" />
    </>
  }
  aside={
    <HeroAside ageRating={item().age}>
      <HeroButton
        variant="secondary"
        icon={muted() ? volumeX : volume2}
        label={muted() ? "Sound on" : "Sound off"}
        onPress={() => setMuted(!muted())}
      />
    </HeroAside>
  }
  slides={heroSlides()}
  thumbnails={featured.map((f) => f.thumbnail)}
  index={index()}
  onIndexChange={setIndex}
  interval={8000}
/>;
```

Các icon là của chính kit, từ `@tv-ui/core/icons` (vẽ bằng ảnh của adapter: `@tv-ui/app` bật sẵn). Banner vẽ slide mà `index` chỉ ra: ứng dụng đưa cho nó tiêu đề, ảnh nền và các phần của slide đó.

## Props

| Prop | Kiểu | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `title` | `string` | bắt buộc | Tiêu đề lớn (tối đa hai dòng), trừ khi có `logo`. |
| `image` | `string` | | URL ảnh nền (16:9). |
| `backdrop` | `Element` | | Vẽ thay cho `image`, dưới lớp phủ: một trailer tắt tiếng, một [LiveTexture](/components/live-texture) của video. |
| `eyebrow` | `string` | | Một dòng ngắn trên tiêu đề, viết hoa. |
| `rank` | `Element` | | Một dòng trên tiêu đề: một `HeroRank`. |
| `logo` | `Element` | | Vẽ thay cho tiêu đề: một `HeroLogo`. |
| `meta` | `readonly string[]` | | Các thông tin trên một dòng, nối bằng " · ". |
| `chips` | `Element` | | Một hàng dưới dòng thông tin: `HeroChips` chứa các `HeroChip`. |
| `description` | `string` | | Kết thúc bằng "…" sau `descriptionLines` dòng. |
| `descriptionLines` | `number` | `3` | |
| `actions` | `Element` | | Các nút, xếp trong một `List` ngang. |
| `aside` | `Element` | | Ở đầu phải của hàng nút, khi đó hàng nút trải hết banner: một `HeroAside`. |
| `accent` | `Color` | `colors.ring` | Chấm hiện tại và khung của ảnh thu nhỏ hiện tại. |
| `slides` | `HeroSlidesFeature` | | `heroSlides()`: chấm, ảnh thu nhỏ, vuốt và hẹn giờ. Chỉ đọc một lần. |
| `index` | `number` | | Slide đang hiện (controlled). |
| `defaultIndex` | `number` | `0` | Slide hiện đầu tiên khi không có `index`. |
| `onIndexChange` | `(index: number) => void` | | Được gọi với slide mà ảnh thu nhỏ, cú vuốt hoặc hẹn giờ chuyển tới. |
| `count` | `number` | số `thumbnails` | Số slide. |
| `thumbnails` | `readonly string[]` | | Mỗi slide một ảnh (16:9), vẽ thành một hàng ảnh thu nhỏ nhận focus. |
| `interval` | `number` | tắt | Chuyển sang slide kế sau mỗi chừng ấy mili giây khi focus không ở trong banner. |
| `autofocus` | `boolean` | `false` | Các nút nhận focus khi banner được mount. |
| `width` | `number` | chiều rộng stage | `useViewport()`: 1920 trên TV, bằng cửa sổ với ứng dụng desktop có stage lớn hơn. |
| `height` | `number` | `640` | |
| `contentWidth` | `number` | `960`, hoặc chiều rộng banner trừ lề khi hẹp hơn | Chiều rộng cột chữ. Trên stage hẹp (của điện thoại), nó co lại cho vừa. |

Không có `slides` thì `index`, `defaultIndex`, `onIndexChange`, `count`, `thumbnails` và `interval` không làm gì. Cột nội dung tựa vào lề dưới của banner: hãy cho banner chiều cao đủ cho các phần của nó (billboard có logo, chip và ảnh thu nhỏ cần khoảng 760 ở 1080p với mô tả hai dòng).

## Các phần

### HeroRank

Một huy hiệu nhỏ màu `color` (mặc định `colors.ring`) và một dòng chữ: `<HeroRank badge="TOP 10">#1 in Action today</HeroRank>`.

### HeroLogo

Ảnh tiêu đề, một ảnh nền trong suốt, được đặt vừa trong `width` x `height` (mặc định 640, hoặc bằng cột chữ khi hẹp hơn, x 200) và tựa vào góc dưới bên trái của khung. Khung giữ nguyên kích thước nên không gì xê dịch khi ảnh tới; ảnh hiện khi đã biết kích thước. Khi adapter không vẽ ảnh, khi không có `src` và khi ảnh lỗi, nó vẽ `title` như banner vẽ. Ảnh SVG được nhận ra qua địa chỉ (`.svg`, `data:image/svg+xml`); với địa chỉ khác thì đặt `svg`.

### HeroChip và HeroChips

Một khung mảnh bo góc nhỏ quanh chữ (`children`), một `icon` vector (với `iconColor` và `iconFill`), một ảnh riêng (`image`, `imageWidth`: dấu của một định dạng âm thanh hay hình ảnh), hoặc cả hai. `color` làm nổi chip: khung và chữ theo màu đó. `HeroChips` xếp chúng thành một hàng. Chip không nhận focus.

### HeroButton

Một nút cao bằng hàng nút: chữ có `icon` phía trước, hoặc chỉ một icon tròn (hãy đặt `label`). `variant` `"primary"` (mặc định) dùng `colors.primary` với chữ `primaryForeground`, tức nền trắng chữ tối ở theme tối; `"secondary"` là nền tối trong suốt. `iconFill` tô kín icon (trái tim khi nội dung đã ở trong danh sách).

### HeroAside

Phần cuối của hàng nút: các phần tử con (control, như nút tắt tiếng tròn) trong một list ngang, rồi `ageRating` sau một vạch chia mảnh.

### heroSlides

`heroSlides({ swipe, dots, label })`: `swipe` (mặc định `true`) chuyển slide khi vuốt hoặc kéo sang ngang; `dots` (mặc định `true`) vẽ mỗi slide một chấm, chấm hiện tại là một viên thuốc dài màu `accent`; `label(index, count)` là điều một ảnh thu nhỏ đọc lên (mặc định "Slide 2 of 5"). Nó cũng giữ ảnh nền trước dưới ảnh kế cho tới khi ảnh kế tải xong, nên không có khung trống giữa các slide.

## Focus và phím remote

- Các nút là một [List](/components/list) ngang: **Trái / Phải** di chuyển giữa chúng, **Enter** nhấn một nút. Có `aside` thì **Phải** từ nút cuối đi tiếp tới các control của nó (nút tắt tiếng).
- Có `slides` và `thumbnails` thì hàng nút và hàng ảnh thu nhỏ là một list dọc: **Xuống** đi tới ảnh thu nhỏ (đúng ảnh của slide hiện tại), **Lên** trở lại nút vừa có focus. **Trái / Phải** di chuyển giữa các ảnh và **Enter** chuyển tới slide đó. Ảnh hiện tại có khung màu accent; ảnh có focus nhận vòng focus của ảnh, không khe hở và không phóng to.
- Hẹn giờ chờ khi focus ở bất cứ đâu trong banner, và khi ngón tay hoặc chuột đang nhấn trên nó. Nó cần `activeNode` và `parentNode` của adapter (extension `focusScope`, bật sẵn với `@tv-ui/app`).
- Đặt banner và các rail bên dưới trong một `List` dọc: **Xuống** đi từ đáy banner tới rail đầu tiên, **Lên** quay lại.

## Chuột và con trỏ

Khi [`usePointer`](/base/pointer) chạy, rê chuột lên một nút hay một ảnh thu nhỏ sẽ hiện kiểu hover của nó, và click sẽ focus rồi nhấn nó. Với `slides`, vuốt ngang trên banner (ngón tay di chuyển hơn 64 pixel, chủ yếu theo chiều ngang) hoặc kéo bằng chuột sẽ chuyển slide: sang trái là slide kế, sang phải là slide trước. Một chuyển động chủ yếu lên xuống được để lại cho trang cuộn; một cú chạm lên ảnh nền không chuyển gì và giữ focus nguyên chỗ.

## Khả năng tiếp cận

Mỗi nút đọc nhãn của chính nó; một `HeroButton` tròn không có chữ nên hãy đặt `label`. Một ảnh thu nhỏ đọc vị trí của nó và có phải slide hiện tại không ("Slide 2 of 5, selected"). Chữ của banner được vẽ ra, không được đọc: hãy đặt cho nút chính một nhãn nêu tên nội dung khi cần, như `label="Play The Glass Orchard"`.

## Theme tokens

`colors.background` (lớp phủ: mười hai dải 7% ở bên trái và 6.5% ở đáy, vì host component không có gradient), `surface` (nền chờ của ảnh nền), `foreground`, `mutedForeground`, `primary` và `primaryForeground` (một `HeroButton` primary), `secondary` (một nút secondary, ở 72%), `ring` (accent mặc định), `focus` và `focusForeground` (nút có focus, chữ của huy hiệu); `typography.lg` (tiêu đề, ×1.6), `md`, `sm`; `spacing.xl` (lề), `md`, `sm`, `xs`; `radius.md`, `sm`; `focus.ringWidth` (vòng và khung của ảnh thu nhỏ); `borderWidth` (khung chip, một nửa).

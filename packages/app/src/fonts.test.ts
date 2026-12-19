import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { keyLabel } from "@tv-ui/core";
import { compactAccentsLayout, vietnameseLayout } from "@tv-ui/core/keyboard-layouts";

interface AtlasChar {
  id: number;
  xadvance: number;
  xoffset: number;
  yoffset: number;
}

const atlas = (path: string): AtlasChar[] => JSON.parse(readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8")).chars;

test("the app's and the previews' MSDF atlases hold the dotted circle and the five tone marks the tone keys show", () => {
  const tones = [vietnameseLayout, compactAccentsLayout].flatMap((layout) => layout.rows.flat().filter((k) => k.action.type === "mark" && k.action.tone));
  const shown = new Set(tones.flatMap((k) => Array.from(keyLabel(k)).map((c) => c.codePointAt(0)!)));
  expect([...shown].sort((a, b) => a - b)).toEqual([0x300, 0x301, 0x303, 0x309, 0x323, 0x25cc]);
  for (const path of ["../fonts/Roboto-Regular.json", "../../../website/public/fonts/Roboto-Regular.json"]) {
    const chars = atlas(path);
    const of = (id: number) => chars.find((c) => c.id === id);
    const circle = of(0x25cc)!;
    const o = of(0x6f)!;
    // As wide as `o`, so a mark centered over it is centered over the circle.
    expect(circle.xadvance).toBe(o.xadvance);
    for (const id of [0x300, 0x301, 0x303, 0x309, 0x323]) {
      const mark = of(id)!;
      expect(mark.xadvance).toBe(0);
      // Back over the circle drawn before it: within the circle's advance.
      expect(mark.xoffset).toBeLessThan(0);
      expect(mark.xoffset).toBeGreaterThan(-circle.xadvance);
    }
    // The dot goes below the circle, the others above it.
    expect(of(0x323)!.yoffset).toBeGreaterThan(circle.yoffset);
    for (const id of [0x300, 0x301, 0x303, 0x309]) expect(of(id)!.yoffset).toBeLessThan(circle.yoffset);
  }
});

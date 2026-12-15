// Writes the cards' images to public/img (git-ignored): 40 gradients with some grain, as PNG, so the
// comparison needs no network.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const dir = new URL("../public/img/", import.meta.url);
const COUNT = 40;
const W = 216;
const H = 284;
if (!existsSync(new URL(`${COUNT - 1}.png`, dir))) {
  mkdirSync(dir, { recursive: true });
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body) >>> 0, body.length + 4);
    return out;
  };
  for (let n = 0; n < COUNT; n++) {
    const raw = Buffer.alloc((W * 3 + 1) * H);
    const hue = (n / COUNT) * Math.PI * 2;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        for (let c = 0; c < 3; c++) {
          const wave = Math.sin(hue + c * 2.1 + (x / W) * 1.5) * 0.5 + 0.5;
          raw[y * (W * 3 + 1) + 1 + x * 3 + c] = 30 + 190 * wave * (1 - (y / H) * 0.7) + ((x * 7 + y * 13) % 5);
        }
    const head = Buffer.alloc(13);
    head.writeUInt32BE(W, 0);
    head.writeUInt32BE(H, 4);
    head.set([8, 2, 0, 0, 0], 8);
    writeFileSync(new URL(`${n}.png`, dir), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
  }
}

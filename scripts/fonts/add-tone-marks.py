"""Adds what the Vietnamese keyboard's tone keys draw to a Roboto font of the kit and its MSDF atlas.

The tone keys show their mark alone on a dotted circle (U+25CC plus U+0301, U+0300, U+0309, U+0303
or U+0323). Roboto has the five combining marks but no dotted circle, and the atlases hold neither.
This script, run on a folder holding `Roboto-Regular.woff`, `.json` and `.png`:

- draws the dotted circle in the woff (`uni25CC`, as wide as `o`, a ring of ten dots as tall as `o`, none at the top or the bottom),
  under Roboto's Apache 2.0 license like the rest of the font, and gives it the top and bottom
  anchors of Roboto's mark-to-base lookups, so a browser's shaping (Canvas2D text) puts each mark
  centered above it, or the dot below it;
- adds the circle and the five marks to the MSDF atlas, made by msdf-bmfont-xml with the atlas's
  own settings and put in free space of its texture. An MSDF layout places no mark by anchors, so
  each mark's `xoffset` and `yoffset` are where the anchors put it after a dotted circle.

It changes nothing when the font already has U+25CC. Needs fontTools, Pillow and zopfli (`pip
install fonttools pillow zopfli`) and npx. Usage: python3 scripts/fonts/add-tone-marks.py packages/app/fonts
"""

import json
import math
import os
import subprocess
import sys
import tempfile

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, sfnt
from PIL import Image

# The woffs are packed with zopfli, as they came: zlib alone makes them about 700 bytes larger.
try:
    import zopfli  # noqa: F401

    sfnt.USE_ZOPFLI = True
except ImportError:
    print("zopfli is not installed: the woff is packed with zlib, about 700 bytes larger")

CIRCLE = 0x25CC
MARKS = [0x0301, 0x0300, 0x0309, 0x0303, 0x0323]
NAME = "uni25CC"
DOTS = 10
KAPPA = 0.5523


def draw_circle(pen, cx, cy, r):
    """One dot, clockwise (TrueType's outer direction), as four cubic arcs."""
    k = r * KAPPA
    pen.moveTo((cx, cy + r))
    pen.curveTo((cx + k, cy + r), (cx + r, cy + k), (cx + r, cy))
    pen.curveTo((cx + r, cy - k), (cx + k, cy - r), (cx, cy - r))
    pen.curveTo((cx - k, cy - r), (cx - r, cy - k), (cx - r, cy))
    pen.curveTo((cx - r, cy + k), (cx - k, cy + r), (cx, cy + r))
    pen.closePath()


def lookups(font, kind):
    """Each subtable of the GPOS lookups of `kind` (4: mark to base), extensions unwrapped."""
    for lookup in font["GPOS"].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            if lookup.LookupType == 9:
                if sub.ExtensionLookupType == kind:
                    yield sub.ExtSubTable
            elif lookup.LookupType == kind:
                yield sub


def add_circle(font):
    """Draws the circle as wide as `o` and as tall as its bowl, and anchors the marks on it."""
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    o = cmap[ord("o")]
    advance = font["hmtx"][o][0]
    bp = BoundsPen(gs)
    gs[o].draw(bp)
    _, bottom, _, top = bp.bounds
    cx, cy = advance / 2, (top + bottom) / 2
    outer = (top - bottom) / 2
    dot = round(outer * 0.16)
    ring = outer - dot
    tt = TTGlyphPen(None)
    pen = Cu2QuPen(tt, max_err=1, reverse_direction=False)
    # Half a step round, so no dot is at the top or the bottom, where a mark goes.
    for i in range(DOTS):
        a = math.pi / 2 - 2 * math.pi * (i + 0.5) / DOTS
        draw_circle(pen, round(cx + ring * math.cos(a)), round(cy + ring * math.sin(a)), dot)
    glyph = tt.glyph()
    order = font.getGlyphOrder() + [NAME]
    font["glyf"][NAME] = glyph
    font.setGlyphOrder(order)
    font["glyf"].glyphOrder = order
    glyph.recalcBounds(font["glyf"])
    font["hmtx"][NAME] = (advance, glyph.xMin)
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap[CIRCLE] = NAME
    classes = font["GDEF"].table.GlyphClassDef.classDefs
    classes[NAME] = 1  # a base glyph
    # The anchors: `o`'s height for each class of marks, at the circle's center.
    marks = {cmap[m] for m in MARKS}
    anchored = set()
    for sub in lookups(font, 4):
        covered = sub.MarkCoverage.glyphs
        if not marks & set(covered) or o not in sub.BaseCoverage.glyphs:
            continue
        record = sub.BaseArray.BaseRecord[sub.BaseCoverage.glyphs.index(o)]
        copy = type(record)()
        copy.BaseAnchor = []
        for anchor in record.BaseAnchor:
            new = type(anchor)()
            new.Format = 1
            new.XCoordinate = round(cx)
            new.YCoordinate = anchor.YCoordinate
            copy.BaseAnchor.append(new)
        sub.BaseCoverage.glyphs.append(NAME)
        sub.BaseArray.BaseRecord.append(copy)
        sub.BaseArray.BaseCount = len(sub.BaseArray.BaseRecord)
        anchored |= marks & set(covered)
    if anchored != marks:
        sys.exit(f"no base anchors for {sorted(marks - anchored)}")
    return advance


def mark_shift(font, mark, advance):
    """How far the anchors move `mark` from where it draws after the circle, in font units (y up)."""
    for sub in lookups(font, 4):
        if mark in sub.MarkCoverage.glyphs and NAME in sub.BaseCoverage.glyphs:
            m = sub.MarkArray.MarkRecord[sub.MarkCoverage.glyphs.index(mark)]
            b = sub.BaseArray.BaseRecord[sub.BaseCoverage.glyphs.index(NAME)].BaseAnchor[m.Class]
            return b.XCoordinate - m.MarkAnchor.XCoordinate - advance, b.YCoordinate - m.MarkAnchor.YCoordinate
    sys.exit(f"no anchor for {mark}")


def free_spot(used, size, w, h):
    """The first place of a w by h glyph (and a pixel around it) that overlaps no glyph of the atlas."""
    sw, sh = size
    for y in range(1, sh - h):
        for x in range(1, sw - w):
            if all(x + w + 1 <= ux or ux + uw + 1 <= x or y + h + 1 <= uy or uy + uh + 1 <= y for ux, uy, uw, uh in used):
                return x, y
    return None


def main(folder):
    woff = os.path.join(folder, "Roboto-Regular.woff")
    font = TTFont(woff)
    if CIRCLE in font.getBestCmap():
        print(f"{woff} already has U+25CC")
        return
    advance = add_circle(font)
    font.save(woff)
    with open(os.path.join(folder, "Roboto-Regular.json"), encoding="utf-8") as f:
        atlas = json.load(f)
    page = os.path.join(folder, atlas["pages"][0])
    with tempfile.TemporaryDirectory() as tmp:
        ttf = os.path.join(tmp, "Roboto-Regular.ttf")
        font.flavor = None
        font.save(ttf)
        chars = os.path.join(tmp, "charset.txt")
        with open(chars, "w", encoding="utf-8") as f:
            f.write("".join(chr(c) for c in [CIRCLE] + MARKS))
        size = atlas["info"]["size"]
        rng = atlas["distanceField"]["distanceRange"]
        subprocess.run(
            ["npx", "-y", "msdf-bmfont-xml@2.8.0", "-f", "json", "-o", os.path.join(tmp, "added"), "-i", chars,
             "-s", str(size), "-r", str(rng), "-t", "msdf", "-m", "256,256", "--pot", ttf],
            check=True, stdout=subprocess.DEVNULL, cwd=tmp,
        )
        # The tool names the data after the font's face, beside the texture.
        out = [n for n in os.listdir(tmp) if n.endswith(".json")]
        with open(os.path.join(tmp, out[0]), encoding="utf-8") as f:
            added = json.load(f)
        glyphs = Image.open(os.path.join(tmp, added["pages"][0])).convert("RGBA")
    image = Image.open(page)
    mode = image.mode
    image = image.convert("RGBA")
    used = [(c["x"], c["y"], c["width"], c["height"]) for c in atlas["chars"]]
    scale = size / font["head"].unitsPerEm
    cmap = font.getBestCmap()
    for c in sorted(added["chars"], key=lambda c: -c["height"]):
        spot = free_spot(used, image.size, c["width"], c["height"])
        if spot is None:
            sys.exit(f"no room for U+{c['id']:04X} in {page}")
        x, y = spot
        image.paste(glyphs.crop((c["x"], c["y"], c["x"] + c["width"], c["y"] + c["height"])), (x, y))
        used.append((x, y, c["width"], c["height"]))
        entry = dict(c, x=x, y=y, page=0)
        if c["id"] in MARKS:
            dx, dy = mark_shift(font, cmap[c["id"]], advance)
            entry["xoffset"] = round(c["xoffset"] + dx * scale, 2)
            entry["yoffset"] = round(c["yoffset"] - dy * scale, 2)
            entry["xadvance"] = 0
        atlas["chars"].append(entry)
        atlas["info"]["charset"].append(chr(c["id"]))
    image.convert(mode).save(page, optimize=True)
    with open(os.path.join(folder, "Roboto-Regular.json"), "w", encoding="utf-8") as f:
        json.dump(atlas, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{folder}: U+25CC and {len(MARKS)} marks added")


if __name__ == "__main__":
    for arg in sys.argv[1:]:
        main(arg)

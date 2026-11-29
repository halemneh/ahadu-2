"""
Draws the logo's SVGs from the Ge'ez numeral one, ፩ (U+1369), in a font.

This is how logo.svg, logo-maskable.svg and mark.svg were made, from Noto
Serif Ethiopic Bold, which is under the SIL Open Font License 1.1. The SVGs
are outlines — they do not need the font to display — so this only runs again
if the logo is redrawn. Needs fontTools (`pip install fonttools`):

    python3 tools/brand/outline.py path/to/NotoSerifEthiopic-Bold.ttf

Then render the PNG icons from the new SVGs: node tools/brand/icons.mjs
"""

import os
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

DARK, ACCENT = "#15161a", "#f06449"  # --bg and --accent in tools/shared/tokens.css
PROVENANCE = (
    "The Ge'ez numeral one, ፩ (U+1369), from Noto Serif Ethiopic Bold "
    "(SIL Open Font License 1.1), converted to outlines by tools/brand/README.md."
)


def main(font_path: str, out: str) -> None:
    font = TTFont(font_path)
    glyphs = font.getGlyphSet()
    name = font.getBestCmap()[0x1369]

    bounds = BoundsPen(glyphs)
    glyphs[name].draw(bounds)
    xmin, ymin, xmax, ymax = bounds.bounds
    width, height = xmax - xmin, ymax - ymin

    def path(size: float, height_frac: float) -> str:
        """The glyph scaled to height_frac of size, centred in a size-square box."""
        scale = size * height_frac / height
        tx = size / 2 - (xmin + width / 2) * scale
        ty = size / 2 + (ymin + height / 2) * scale
        pen = SVGPathPen(glyphs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, tx, ty)))
        return pen.getCommands()

    svgs = {
        # The logo: the orange ፩ on the site's dark ground, in a rounded tile.
        "logo.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="አሃዱ">
  <!-- {PROVENANCE} -->
  <rect width="512" height="512" rx="115" fill="{DARK}"/>
  <path fill="{ACCENT}" d="{path(512, 0.62)}"/>
</svg>
""",
        # For launchers that crop to their own shape: full bleed, the mark in
        # the 80% safe zone.
        "logo-maskable.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="አሃዱ">
  <!-- {PROVENANCE} -->
  <rect width="512" height="512" fill="{DARK}"/>
  <path fill="{ACCENT}" d="{path(512, 0.48)}"/>
</svg>
""",
        # The mark alone, in currentColor, for the header beside the name.
        "mark.svg": f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="፩">
  <!-- {PROVENANCE} -->
  <path fill="currentColor" d="{path(512, 0.96)}"/>
</svg>
""",
    }
    for file, svg in svgs.items():
        with open(os.path.join(out, file), "w", encoding="utf-8") as handle:
            handle.write(svg)
        print(f"  tools/brand/{file}")


if __name__ == "__main__":
    main(sys.argv[1], os.path.dirname(os.path.abspath(__file__)))

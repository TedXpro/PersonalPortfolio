"""Draws the word "ቁልፍ" as one shape, so the Qulf page needs no Amharic font until someone chooses Amharic.

Run it from the project folder: python tools/make_qulf_title.py
It prints the viewBox and the path used in src/components/Playground.astro.
Needs fontTools and brotli. The letters are Noto Serif Ethiopic (SIL Open Font License).
"""
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONT = "node_modules/@fontsource-variable/noto-serif-ethiopic/files/noto-serif-ethiopic-ethiopic-wght-normal.woff2"
font = instantiateVariableFont(TTFont(FONT), {"wght": 560})
glyphs, names = font.getGlyphSet(), font.getBestCmap()
path, bounds, x = SVGPathPen(glyphs, lambda v: f"{v:.0f}"), BoundsPen(glyphs), 0
for letter in "ቁልፍ":
    glyph = glyphs[names[ord(letter)]]
    for pen in (path, bounds):
        glyph.draw(TransformPen(pen, (1, 0, 0, -1, x, 0)))
    x += glyph.width
x0, y0, x1, y1 = bounds.bounds
print(f'viewBox="{x0:.0f} {y0:.0f} {x1 - x0:.0f} {y1 - y0:.0f}"')
print(path.getCommands())

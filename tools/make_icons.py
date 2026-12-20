"""Writes the J seals, favicons and sharing image from the marble and the site's own fonts.

    python tools/make_icons.py      (run from the project folder, after npm install)
"""
import io

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

import make_logo

FONTS = "node_modules/@fontsource-variable"


def font(path, weight):
    f = instantiateVariableFont(TTFont(f"{FONTS}/{path}"), {"wght": weight})
    f.flavor = None
    data = io.BytesIO()
    f.save(data)
    return f, data.getvalue()


_, cinzel_ttf = font("cinzel/files/cinzel-latin-wght-normal.woff2", 600)
_, sans_ttf = font("plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2", 600)

# The J, as a flat vector for the browser tab. Bolder than the large version so it survives 16 pixels.
points, width = make_logo.outline(weight=1.5)
scale = 0.5
path = make_logo.svg_path((points - [width / 2, 50]) * scale + 32)
open("public/favicon.svg", "w", encoding="utf-8", newline="\n").write(
    f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f0d898" />
      <stop offset=".5" stop-color="#c5a059" />
      <stop offset="1" stop-color="#e2c27a" />
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="9" fill="#1c1c1e" />
  <path d="{path}" fill="url(#g)" />
</svg>
"""
)

# The marble seals in the header, three times their display size.
for name, dark in (("seal-white", False), ("seal-black", True)):
    make_logo.seal((384, 480), dark, weight=1.45, rim_width=11, fill=0.76).resize((120, 150), Image.LANCZOS).save(f"public/img/{name}.webp", quality=92, method=6)

slab = Image.open("public/img/slab-baked.webp").convert("RGB")


def carve(img, mask, colour=(74, 50, 18)):
    """Cut letters into the stone: a dark gold fill, a shadow above and a lit lip below."""
    d = max(1, img.width // 600)
    soft = mask.filter(ImageFilter.GaussianBlur(d * 0.8))
    lip = ImageChops.subtract(ImageChops.offset(soft, d, d), soft)
    img = Image.composite(Image.new("RGB", img.size, (255, 255, 255)), img, lip.point(lambda v: int(v * 0.8)))
    img = Image.composite(Image.new("RGB", img.size, colour), img, mask)
    inner = ImageChops.multiply(mask, ImageChops.invert(ImageChops.offset(soft, d, d * 2)))
    return Image.composite(Image.new("RGB", img.size, (28, 18, 6)), img, inner.point(lambda v: int(v * 0.75)))


def letters(size, text, px, centre, track=0.0, data=cinzel_ttf):
    mask = Image.new("L", size, 0)
    draw, f = ImageDraw.Draw(mask), ImageFont.truetype(io.BytesIO(data), px)
    widths = [draw.textlength(c, font=f) for c in text]
    x = centre[0] - (sum(widths) + track * px * (len(text) - 1)) / 2
    for c, w in zip(text, widths):
        draw.text((x, centre[1]), c, font=f, fill=255, anchor="ls")
        x += w + track * px
    return mask


make_logo.tile(512, weight=1.1, fill=0.66).save("public/android-chrome-512x512.png", optimize=True)
make_logo.tile(192, weight=1.2, fill=0.66).save("public/android-chrome-192x192.png", optimize=True)
make_logo.tile(180, weight=1.2, fill=0.66).save("public/apple-touch-icon.png", optimize=True)
sizes = [make_logo.tile(px, weight=w, border=False, fill=0.88) for px, w in ((48, 1.35), (32, 1.6), (16, 2.0))]
sizes[0].save("public/favicon.ico", sizes=[(48, 48), (32, 32), (16, 16)], append_images=sizes[1:])

# Sharing image, 1200 by 630.
W, H = 1200, 630
og = slab.resize((1200, 750), Image.LANCZOS).crop((0, 60, W, 60 + H))
for i, line in enumerate(("YOHANNES", "WOLDEYES")):
    og = carve(og, letters((W, H), line, 136, (W / 2, 262 + i * 148), 0.06))
draw, sans = ImageDraw.Draw(og), ImageFont.truetype(io.BytesIO(sans_ttf), 30)
text = "Software engineer, applied AI"
w = draw.textlength(text, font=sans)
draw.rectangle((W / 2 - w / 2 - 30, 486, W / 2 + w / 2 + 30, 552), fill=(248, 247, 244), outline=(197, 160, 89), width=2)
draw.text((W / 2, 519), text, font=sans, fill=(28, 28, 30), anchor="mm")
draw.rectangle((16, 16, W - 17, H - 17), outline=(197, 160, 89), width=2)
og.save("public/og-image.jpg", quality=84, optimize=True, progressive=True)
print("icons and sharing image written")

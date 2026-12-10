"""Generates web icons and the Open Graph image from real ONDA assets (Python 3 + Pillow).

    python3 scripts/seo/make-images.py   (from apps/mobile)

The PNGs land in public/ (git-ignored) and are also embedded as base64 in scripts/seo/images.b64.json,
which is committed: build-seo.cjs writes them into dist, so the export needs no Python or Pillow.
"""
import base64
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

MOBILE = Path(__file__).resolve().parents[2]
REPO = MOBILE.parents[1]
PUBLIC = MOBILE / 'public'
EMBEDDED = {}
LOGO = PUBLIC / 'brand' / 'onda-radio.png'
DESKTOP = REPO / 'docs' / 'screenshots' / 'web-071-desktop-home.jpg'
PHONE = REPO / 'docs' / 'screenshots' / 'android-inicio-oscuro.png'
BG = (11, 19, 38)  # #0B1326
PRIMARY = (34, 212, 236)  # #22D4EC
FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']


def font(size):
    for candidate in FONTS:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size)
    raise SystemExit('No TTF font found; install DejaVu or Liberation fonts.')


def logo_on_bg(size, ratio):
    """Logo centred on the brand background, scaled to `ratio` of the canvas (maskable safe zone: <= 0.8)."""
    canvas = Image.new('RGBA', (size, size), BG + (255,))
    logo = Image.open(LOGO).convert('RGBA')
    logo.thumbnail((int(size * ratio), int(size * ratio)), Image.LANCZOS)
    canvas.alpha_composite(logo, ((size - logo.width) // 2, (size - logo.height) // 2))
    return canvas.convert('RGB')


def rounded(image, radius):
    mask = Image.new('L', image.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, image.width - 1, image.height - 1), radius, fill=255)
    out = Image.new('RGBA', image.size, (0, 0, 0, 0))
    out.paste(image.convert('RGBA'), (0, 0), mask)
    return out


def og_image():
    width, height = 1200, 630
    canvas = Image.new('RGBA', (width, height), BG + (255,))
    desktop = Image.open(DESKTOP).convert('RGB')
    desktop = desktop.resize((760, int(760 * desktop.height / desktop.width)), Image.LANCZOS)
    canvas.alpha_composite(rounded(desktop, 18), (400, 190))
    phone = Image.open(PHONE).convert('RGB')
    phone = phone.resize((int(400 * phone.width / phone.height), 400), Image.LANCZOS)
    canvas.alpha_composite(rounded(phone, 22), (300, 205))
    logo = Image.open(LOGO).convert('RGBA')
    logo.thumbnail((150, 150), Image.LANCZOS)
    canvas.alpha_composite(logo, (60, 40))
    draw = ImageDraw.Draw(canvas)
    title_font = font(46)
    draw.text((230, 70), 'ONDA', font=title_font, fill=(244, 248, 255))
    draw.text((230 + draw.textlength('ONDA', font=title_font), 70), ' · Radio del mundo en vivo', font=title_font, fill=PRIMARY)
    draw.text((60, 260), 'Gratis.', font=font(34), fill=(244, 248, 255))
    draw.text((60, 306), 'Por país,', font=font(26), fill=(166, 184, 208))
    draw.text((60, 340), 'género y', font=font(26), fill=(166, 184, 208))
    draw.text((60, 374), 'mapa.', font=font(26), fill=(166, 184, 208))
    draw.text((60, 560), 'onda.lunalav.pe', font=font(26), fill=PRIMARY)
    return canvas.convert('RGB')


def save(image, relative):
    path = PUBLIC / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)
    size = path.stat().st_size
    assert size < 600_000, f'{relative} is {size} bytes'
    print(f'{relative}: {image.size[0]}x{image.size[1]}, {size // 1024} kB')
    EMBEDDED[relative] = base64.b64encode(path.read_bytes()).decode('ascii')


save(logo_on_bg(192, 0.86), 'icons/icon-192.png')
save(logo_on_bg(512, 0.86), 'icons/icon-512.png')
save(logo_on_bg(512, 0.62), 'icons/maskable-512.png')
save(logo_on_bg(180, 0.8), 'icons/apple-touch-icon.png')
og = og_image()
assert og.size == (1200, 630)
save(og, 'og/onda-og.png')
(MOBILE / 'scripts' / 'seo' / 'images.b64.json').write_text(json.dumps(EMBEDDED, indent=1, sort_keys=True) + '\n')
print('scripts/seo/images.b64.json updated')

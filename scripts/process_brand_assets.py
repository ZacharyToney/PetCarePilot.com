#!/usr/bin/env python3
"""Process Nano-Banana-generated brand assets into app/ + public/brand/.

Run: python3 scripts/process_brand_assets.py
Idempotent: reads from temp_logos_designs/, writes derived assets. Source JPGs are
archived to docs/brand/source/ by a separate step (not here) so reruns stay possible.
"""
from __future__ import annotations
import os
import numpy as np
from PIL import Image, ImageChops, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "docs", "brand", "source")  # originals archived here
APP = os.path.join(ROOT, "app")
BRAND = os.path.join(ROOT, "public", "brand")
FEAT = os.path.join(BRAND, "features")
STEPS = os.path.join(BRAND, "steps")
for d in (BRAND, FEAT, STEPS):
    os.makedirs(d, exist_ok=True)

TEAL = (31, 111, 92)      # #1F6F5C
CREAM = (255, 253, 248)   # #FFFDF8

def src(name: str) -> Image.Image:
    return Image.open(os.path.join(SRC, name)).convert("RGB")

# ---------------------------------------------------------------- logo matte
def mark_matte(img: Image.Image) -> Image.Image:
    """Return an L-mode alpha matte of the teal mark (rejects cream bg + shadow)."""
    hsv = np.asarray(img.convert("HSV")).astype(np.float32)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    hue = (H >= 80) & (H <= 150)          # teal-green band (PIL 0-255 hue units)
    alpha = np.clip((S - 40.0) / (110.0 - 40.0), 0, 1)  # soft edge from saturation
    alpha = alpha * hue * (V < 240)        # drop near-white cream
    return Image.fromarray((alpha * 255).astype(np.uint8), "L")

def trim_to_alpha(matte: Image.Image, pad_frac: float = 0.06) -> Image.Image:
    bbox = matte.point(lambda p: 255 if p > 10 else 0).getbbox()
    m = matte.crop(bbox)
    side = max(m.size)
    pad = int(side * pad_frac)
    canvas = Image.new("L", (side + 2 * pad, side + 2 * pad), 0)
    canvas.paste(m, ((canvas.size[0] - m.size[0]) // 2, (canvas.size[1] - m.size[1]) // 2))
    return canvas

def colorize(matte: Image.Image, rgb) -> Image.Image:
    out = Image.new("RGBA", matte.size, rgb + (0,))
    out.putalpha(matte)
    return out

# ---------------------------------------------------------------- auto-trim white border
def auto_trim(img: Image.Image, tol: int = 18) -> Image.Image:
    bg = Image.new("RGB", img.size, img.getpixel((2, 2)))
    diff = ImageChops.difference(img.convert("RGB"), bg)
    mask = np.asarray(diff).sum(axis=2) > tol
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return img
    return img.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

def save_webp(img: Image.Image, base: str, max_w: int):
    """WebP only (universally supported); keeps the repo lean for flat illustrations."""
    if img.width > max_w:
        h = round(img.height * max_w / img.width)
        img = img.resize((max_w, h), Image.LANCZOS)
    img.convert("RGB").save(base + ".webp", quality=82, method=6)
    return img

# =================================================================== LOGO
print("logo mark ...")
raw_matte = mark_matte(src("d1 pilot paw mark 1:1.jpg"))
matte = trim_to_alpha(raw_matte)
mark_teal = colorize(matte, TEAL)
mark_cream = colorize(matte, CREAM)

# canonical transparent teal mark
sq = 1024
mark_teal.resize((sq, sq), Image.LANCZOS).save(os.path.join(BRAND, "logo-mark.png"))

def icon_master(size: int) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), TEAL + (255,))
    mw = int(size * 0.60)
    m = mark_cream.resize((mw, mw), Image.LANCZOS)
    canvas.alpha_composite(m, ((size - mw) // 2, (size - mw) // 2))
    return canvas

master = icon_master(1024)
print("app icon / apple / favicon ...")
master.resize((512, 512), Image.LANCZOS).convert("RGBA").save(os.path.join(APP, "icon.png"))
master.resize((180, 180), Image.LANCZOS).convert("RGBA").save(os.path.join(APP, "apple-icon.png"))
master.convert("RGBA").save(
    os.path.join(APP, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)]
)

# circular avatar (cream mark on teal disc)
print("avatar ...")
av = 512
av_img = Image.new("RGBA", (av, av), (0, 0, 0, 0))
mask = Image.new("L", (av, av), 0)
ImageDraw.Draw(mask).ellipse((0, 0, av, av), fill=255)
disc = Image.new("RGBA", (av, av), TEAL + (255,))
mw = int(av * 0.58)
disc.alpha_composite(mark_cream.resize((mw, mw), Image.LANCZOS), ((av - mw) // 2, (av - mw) // 2))
av_img.paste(disc, (0, 0), mask)
av_img.save(os.path.join(BRAND, "avatar.webp"))

# marketing lockup (trim to content, keep on cream; resize to a sane width)
print("lockup ...")
lock = auto_trim(src("d1 pilot paw mark horiztonal lock up 16:9.jpg"), tol=22)
if lock.width > 1400:
    lock = lock.resize((1400, round(lock.height * 1400 / lock.width)), Image.LANCZOS)
lock.convert("RGB").save(os.path.join(BRAND, "logo-lockup.webp"), quality=88, method=6)

# =================================================================== OG
print("og ...")
og = src("c OG social share image 16:9.jpg")
og = og.resize((1200, round(1200 * og.height / og.width)), Image.LANCZOS)
top = (og.height - 630) // 2
og = og.crop((0, top, 1200, top + 630))
og.save(os.path.join(APP, "opengraph-image.jpg"), quality=88, optimize=True)
with open(os.path.join(APP, "opengraph-image.alt.txt"), "w") as f:
    f.write("PetCarePilot - an AI that actually knows your pet")

# =================================================================== HERO
print("hero ...")
save_webp(src("d landing hero image 16:9.jpg"), os.path.join(BRAND, "hero"), 1600)
hero_m = src("d landing hero image 9:16.jpg")
hero_m.resize((800, round(800 * hero_m.height / hero_m.width)), Image.LANCZOS).convert("RGB").save(
    os.path.join(BRAND, "hero-mobile.webp"), quality=82, method=6
)

# =================================================================== FEATURES / STEPS / EMPTY
print("features / steps / empty ...")
for fn, out in [("e1 1:1.jpg", "feature-memory"), ("e2 1:1.jpg", "feature-speed"), ("e3 1:1.jpg", "feature-safety")]:
    save_webp(auto_trim(src(fn)), os.path.join(FEAT, out), 800)
for fn, out in [("f1 1:1.jpg", "step-1"), ("f2 1:1.jpg", "step-2"), ("f3 1:1.jpg", "step-3")]:
    save_webp(auto_trim(src(fn)), os.path.join(STEPS, out), 800)
for fn, out in [("g2 1:1.jpg", "empty-timeline"), ("g3 1:1.jpg", "empty-pets")]:
    save_webp(auto_trim(src(fn)), os.path.join(BRAND, out), 800)

print("done")

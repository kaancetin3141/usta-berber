#!/usr/bin/env python3
"""Usta Berber PWA ikonları: koyu zemin, amber makas silueti + 'U' harfi."""
from PIL import Image, ImageDraw, ImageFont
import os

OUT = "/home/z/my-project/usta-berber/public/icons"
os.makedirs(OUT, exist_ok=True)

BG = (12, 10, 9)        # #0c0a09
AMBER = (245, 158, 11)  # #f59e0b
DARK = (28, 20, 8)


def draw_icon(size: int, path: str, maskable: bool = False):
    img = Image.new("RGB", (size, size), BG)
    d = ImageDraw.Draw(img)
    s = size

    # Merkez daire (maskable güvenli alan içinde)
    cx, cy = s * 0.5, s * 0.5
    r = s * (0.36 if maskable else 0.42)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=AMBER)

    # Makas: iki çapraz çizgi + iki halka
    lw = max(4, int(s * 0.045))
    length = r * 0.95
    # çapraz çubuklar
    d.line(
        [(cx - length * 0.72, cy - length * 0.72), (cx + length * 0.55, cy + length * 0.55)],
        fill=DARK, width=lw,
    )
    d.line(
        [(cx + length * 0.72, cy - length * 0.72), (cx - length * 0.55, cy + length * 0.55)],
        fill=DARK, width=lw,
    )
    # halkalar (kesici uçlar)
    ring_r = r * 0.30
    gap = length * 0.80
    for sx in (-1, 1):
        d.ellipse(
            [cx + sx * gap - ring_r, cy + gap - ring_r,
             cx + sx * gap + ring_r, cy + gap + ring_r],
            outline=DARK, width=lw,
        )

    img.save(path, "PNG")
    print(f"OK {path} ({size}x{size})")


draw_icon(192, os.path.join(OUT, "icon-192.png"))
draw_icon(512, os.path.join(OUT, "icon-512.png"))
draw_icon(512, os.path.join(OUT, "icon-maskable-512.png"), maskable=True)

# favicon da üret (32px)
draw_icon(32, "/home/z/my-project/usta-berber/src/app/icon.png")
print("Tamamlandı.")

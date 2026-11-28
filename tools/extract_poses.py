"""Maskot sayfasindan 8 duygu pozunu seffaf PNG/WebP olarak cikarir.

Sayfa duzenli bir izgara DEGIL: satir yukseklikleri farkli ve arada
4 px'lik ayirici cizgiler var. Once cizgileri olcup gercek hucre
sinirlarini buluyoruz, sonra arka plan/golge/etiket temizligi yapiyoruz.

Girdi : magnific_super-excited-kollar-havada_w4fU6zV7EI.png
Cikti : assets/poses/{ad}.png + .webp  (seffaf, 512 px)
"""

import os
import numpy as np
from PIL import Image, ImageDraw

SRC = r"C:\Users\eypal\Downloads\magnific_super-excited-kollar-havada_w4fU6zV7EI.png"
OUT = r"C:\Users\eypal\tars-mascot\assets\poses"

NAMES = [
    ["idle", "happy"],
    ["excited", "thinking"],
    ["confused", "sad"],
    ["hungry", "sleeping"],
]

PAD = 14
MAXSIDE = 512
MARK = 128

os.makedirs(OUT, exist_ok=True)
sheet = Image.open(SRC).convert("RGB")
A = np.asarray(sheet).astype(np.int16)
H, W, _ = A.shape
mx = A.max(axis=2)
mn = A.min(axis=2)
neutral_dark = (mx - mn <= 12) & (mx < 235)


def spans(flags, min_len=2):
    """True olan ardil dizilerin (bas, son) listesi."""
    out, start = [], None
    for i, f in enumerate(flags):
        if f and start is None:
            start = i
        elif not f and start is not None:
            if i - start >= min_len:
                out.append((start, i - 1))
            start = None
    if start is not None and len(flags) - start >= min_len:
        out.append((start, len(flags) - 1))
    return out


line_y = np.array([neutral_dark[y].mean() > 0.97 for y in range(H)])
line_x = np.array([neutral_dark[:, x].mean() > 0.97 for x in range(W)])
dy = spans(line_y, 2)
dx = spans(line_x, 2)
print("yatay cizgiler:", dy)
print("dikey cizgiler :", dx)


def segments(lines, total):
    """Cizgilerin arasindaki hucre araliklari (kenar payi 2 px)."""
    cut, prev = [], 0
    for a, b in lines:
        if a - prev > 100:
            cut.append((prev, a - 1))
        prev = b + 1
    if total - prev > 100:
        cut.append((prev, total - 1))
    return cut


cells_y = segments(dy, H)
cells_x = segments(dx, W)
print("satir araliklari:", cells_y)
print("kolon araliklari:", cells_x)


for r, (y0, y1) in enumerate(cells_y):
    for c, (x0, x1) in enumerate(cells_x):
        name = NAMES[r][c]
        cell = sheet.crop((x0 + 4, y0 + 4, x1 - 4, y1 - 4))
        a = np.asarray(cell).astype(np.int16)
        mx = a.max(axis=2)
        mn = a.min(axis=2)
        bg = ((mx - mn) <= 14) & (mx / 255.0 >= 0.70)

        # .copy() sart: Pillow 13'te fromarray goruntusunde floodfill
        # sessizce hicbir sey yapmiyor
        mask = Image.fromarray(np.where(bg, 255, 0).astype(np.uint8), "L").copy()
        w, h = mask.size
        seeds = [(x, 0) for x in range(0, w, 2)] + [(x, h - 1) for x in range(0, w, 2)]
        seeds += [(0, y) for y in range(0, h, 2)] + [(w - 1, y) for y in range(0, h, 2)]
        for sx, sy in seeds:
            if mask.getpixel((sx, sy)) == 255:
                ImageDraw.floodfill(mask, (sx, sy), MARK, thresh=0)

        kill = np.asarray(mask) == MARK
        alpha = np.where(kill, 0, 255).astype(np.uint8)

        # kenar kalintilari
        alpha[:3, :] = 0
        alpha[-3:, :] = 0
        alpha[:, :3] = 0
        alpha[:, -3:] = 0

        # --- etiketi sil ---
        # Mantik: govde ile yazi arasinda en az 2 bos satirlik bir bosluk var.
        # Alt yaridaki SON bosluktan asagisi yazidir; orasi silinir.
        # (Govde ici satirlarda tamamen bos satir olusmaz, o yuzden guvenli.)
        rows = (alpha > 0).sum(axis=1)
        last_ink = int(np.where(rows > 0)[0][-1]) if rows.any() else -1
        cut = None
        run_start = None
        for y in range(int(h * 0.55), last_ink + 1):
            if rows[y] == 0:
                if run_start is None:
                    run_start = y
            else:
                if run_start is not None and y - run_start >= 2:
                    cut = run_start
                run_start = None
        removed = False
        if cut is not None and last_ink - cut < h * 0.20:
            alpha[cut:, :] = 0
            removed = True
        print(f"  {name}: yazi {'silindi (kesim y=' + str(cut) + ')' if removed else 'YOK'}")

        rgba = np.dstack([np.asarray(cell), alpha])
        img = Image.fromarray(rgba, "RGBA")
        bbox = img.getbbox()
        if bbox:
            x0b, y0b, x1b, y1b = bbox
            img = img.crop((max(0, x0b - PAD), max(0, y0b - PAD),
                            min(img.width, x1b + PAD), min(img.height, y1b + PAD)))

        # tuvali kare yap (farkli pozlar ayni yukseklikte dursun diye degil,
        # sadece tasma payi esit olsun)
        if max(img.size) > MAXSIDE:
            k = MAXSIDE / max(img.size)
            img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)

        png = os.path.join(OUT, name + ".png")
        webp = os.path.join(OUT, name + ".webp")
        img.save(png, optimize=True)
        img.save(webp, quality=88, method=6)
        print(f"     -> {name}  {img.width}x{img.height}  "
              f"png {os.path.getsize(png) // 1024} KB  webp {os.path.getsize(webp) // 1024} KB")

print("BITTI:", OUT)

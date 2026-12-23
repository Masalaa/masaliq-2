"""
Slice the 5 generated MASALIQ studio pouch JPGs and 5 2x2 spice macro sheets
into crisp, transparent, halo-free WebP cutouts under public/spices/{slug}/.
Also saves artifacts/spices_cutout_check.png composited over #0F1311 to inspect.
"""

from __future__ import annotations

from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BRAIN = Path(
    r"C:\Users\vishn\.gemini\antigravity-cli\brain\d0376c3f-97f7-4b9e-a205-cdbee118fe56"
)
ROOT = Path(__file__).resolve().parent.parent
OUT_ROOT = ROOT / "public" / "spices"
ARTIFACTS = ROOT / "artifacts"

POUCH_FILES = {
    "garam-masala": BRAIN / "masaliq_garam_masala_pouch_1797947086390.jpg",
    "turmeric": BRAIN / "masaliq_turmeric_pouch_clean_1797947017228.jpg",
    "chilli": BRAIN / "masaliq_chilli_powder_pouch_1797946999424.jpg",
    "coriander": BRAIN / "masaliq_coriander_powder_pouch_1797947083105.jpg",
    "cardamom": BRAIN / "masaliq_cardamom_pouch_1797946999060.jpg",
}

SHEET_FILES = {
    "garam-masala": (
        BRAIN / "masaliq_spice_sprite_2x2_clean_1797947238903.jpg",
        ["flood", "flood", "flood", "flood"],
    ),
    "turmeric": (
        BRAIN / "turmeric_sprite_sheet_shadowless_1797947241102.jpg",
        ["flood", "matte_powder", "matte", "flood"],
    ),
    "chilli": (
        BRAIN / "chilli_sprite_sheet_2x2_1797947121598.jpg",
        ["flood", "matte", "matte_powder", "flood"],
    ),
    "coriander": (
        BRAIN / "coriander_sprite_sheet_1797947156740.jpg",
        ["matte", "flood", "flood", "matte"],
    ),
    "cardamom": (
        BRAIN / "cardamom_2x2_sprite_sheet_1797947141629.jpg",
        ["flood_shadow", "flood_shadow", "matte_spice", "flood_shadow"],
    ),
}


def cutout_flood_white(img: Image.Image, thresh: int = 238, shadow_clean: bool = False) -> Image.Image:
    """Remove border-connected pure/near-white studio background while keeping interior whites opaque."""
    rgb = np.array(img.convert("RGB"), dtype=np.float32)
    h, w, _ = rgb.shape

    # Distance from pure white + low saturation check (so colored edges aren't eaten)
    luma = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
    chroma = rgb.max(axis=2) - rgb.min(axis=2)
    if shadow_clean:
        is_bg_cand = (luma >= 188) & (chroma <= 24)
    else:
        is_bg_cand = (luma >= thresh) & (chroma <= 22)

    visited = np.zeros((h, w), dtype=bool)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg_cand[y, x] and not visited[y, x]:
                visited[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))

    alpha = (~visited).astype(np.float32)

    # Anti-alias 1.2px edge & compute gentle white-matte color decontamination strictly on edge band
    a_img = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=1.0))
    alpha_soft = np.array(a_img, dtype=np.float32) / 255.0
    # Erode slightly by snapping outer fringe down to prevent white halo on dark obsidian bg
    alpha_soft = np.clip((alpha_soft - 0.18) / 0.72, 0.0, 1.0)

    # Decontaminate mixed white border pixels
    edge_band = (alpha_soft > 0.02) & (alpha_soft < 0.98)
    decon = rgb.copy()
    a_safe = np.maximum(alpha_soft[:, :, None], 0.25)
    decon[edge_band] = np.clip(
        (rgb[edge_band] - (1.0 - alpha_soft[edge_band, None]) * 255.0) / a_safe[edge_band],
        0.0,
        255.0,
    )

    # Extra darken tiny residual neutral-white shadow pixels right along the silhouette
    if shadow_clean:
        soft_shadow = (luma > 180) & (chroma < 22)
        alpha_soft[soft_shadow] = 0.0

    rgba = np.dstack([np.clip(decon, 0, 255), alpha_soft * 255.0]).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def cutout_soft_matte(img: Image.Image, powder_mode: bool = False) -> Image.Image:
    """Color-distance soft matte ideal for loose powder splashes, flakes, mists, and seed scatters."""
    rgb = np.array(img.convert("RGB"), dtype=np.float32)
    diff = 255.0 - rgb
    dist = np.sqrt((diff[:, :, 0] ** 2 + diff[:, :, 1] ** 2 + diff[:, :, 2] ** 2) / 3.0)
    chroma = rgb.max(axis=2) - rgb.min(axis=2)

    if powder_mode:
        # Remove neutral grey/white fringe around saturated turmeric/chilli powder clouds
        color_score = np.minimum(dist, chroma * 1.45)
        alpha = np.clip((color_score - 16.0) / 56.0, 0.0, 1.0)
        alpha = np.where(alpha > 0.78, 1.0, alpha)
    else:
        score = np.maximum(dist, chroma * 0.95)
        alpha = np.clip((score - 14.0) / 46.0, 0.0, 1.0)
        alpha = np.where(alpha > 0.72, 1.0, alpha)

    # Un-premultiply white matte cleanly (avoid bright grey halo on dark obsidian bg)
    a_safe = np.maximum(alpha[:, :, None], 0.28 if powder_mode else 0.18)
    fg = np.clip((rgb - (1.0 - alpha[:, :, None]) * 255.0) / a_safe, 0.0, 255.0)

    fg[alpha < 0.04] = 0.0
    alpha[alpha < 0.04] = 0.0

    rgba = np.dstack([fg, alpha * 255.0]).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def trim_and_resize(im: Image.Image, max_dim: int, pad: int = 12) -> Image.Image:
    arr = np.array(im)
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 12)
    if len(ys) == 0:
        return im
    y1, y2 = max(0, ys.min() - pad), min(im.height, ys.max() + pad + 1)
    x1, x2 = max(0, xs.min() - pad), min(im.width, xs.max() + pad + 1)
    cropped = im.crop((x1, y1, x2, y2))
    w, h = cropped.size
    scale = min(1.0, max_dim / max(w, h))
    if scale < 1.0:
        cropped = cropped.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    return cropped


def main() -> None:
    # Prepare dark #0F1311 verification contact sheet
    sheet_w = 180 + 4 * 160 + 60
    sheet_h = 5 * 190 + 50
    sheet = Image.new("RGB", (sheet_w, sheet_h), (15, 19, 17))
    draw = ImageDraw.Draw(sheet)
    draw.text((16, 12), "MASALIQ Cutout Check on #0F1311 Obsidian (5 real pouches + 20 real spices)", fill=(212, 175, 55))

    total_bytes = 0
    for row_idx, slug in enumerate(POUCH_FILES.keys()):
        out_dir = OUT_ROOT / slug
        out_dir.mkdir(parents=True, exist_ok=True)
        row_y = 42 + row_idx * 190

        # 1) Pouch cutout (preserve white serif typography via flood-fill!)
        p_src = Image.open(POUCH_FILES[slug])
        p_rgba = trim_and_resize(cutout_flood_white(p_src, thresh=236), max_dim=920, pad=16)
        p_out = out_dir / "pouch.webp"
        p_rgba.save(p_out, "WEBP", quality=88, method=5, alpha_quality=95)
        total_bytes += p_out.stat().st_size

        p_thumb = p_rgba.copy()
        p_thumb.thumbnail((150, 172), Image.LANCZOS)
        sheet.paste(p_thumb, (16 + (150 - p_thumb.width) // 2, row_y + (172 - p_thumb.height) // 2), p_thumb)

        # 2) Slice 2x2 spice sheet into 4 quadrants
        s_path, modes = SHEET_FILES[slug]
        s_img = Image.open(s_path).convert("RGB")
        sw, sh = s_img.size
        mx, my = sw // 2, sh // 2
        quads = [
            (0, 0, mx, my),
            (mx, 0, sw, my),
            (0, my, mx, sh),
            (mx, my, sw, sh),
        ]
        for qi, box in enumerate(quads):
            q_im = s_img.crop(box)
            mode = modes[qi]
            if mode == "matte_powder":
                q_rgba = cutout_soft_matte(q_im, powder_mode=True)
            elif mode in ("matte", "matte_spice"):
                q_rgba = cutout_soft_matte(q_im, powder_mode=False)
                if mode == "matte_spice":
                    arr = np.array(q_rgba, dtype=np.float32)
                    l = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]
                    ch = arr[:, :, :3].max(axis=2) - arr[:, :, :3].min(axis=2)
                    arr[(l > 170) & (ch < 20), 3] = 0
                    q_rgba = Image.fromarray(arr.astype(np.uint8), mode="RGBA")
            elif mode == "flood_shadow":
                q_rgba = cutout_flood_white(q_im, thresh=220, shadow_clean=True)
            else:
                q_rgba = cutout_flood_white(q_im, thresh=236, shadow_clean=False)
            q_final = trim_and_resize(q_rgba, max_dim=460, pad=12)
            q_out = out_dir / f"spice-{qi + 1}.webp"
            q_final.save(q_out, "WEBP", quality=88, method=5, alpha_quality=95)
            total_bytes += q_out.stat().st_size

            qt = q_final.copy()
            qt.thumbnail((140, 140), Image.LANCZOS)
            qx = 190 + qi * 160 + (140 - qt.width) // 2
            qy = row_y + (172 - qt.height) // 2
            sheet.paste(qt, (qx, qy), qt)

        print(f"Processed {slug}: pouch + 4 spices saved to {out_dir}")

    check_path = ARTIFACTS / "spices_cutout_check.png"
    sheet.save(check_path)
    print(f"Total cutout assets size: {total_bytes:,} bytes ({total_bytes / 1e6:.2f} MB)")
    print(f"Saved visual check: {check_path}")


if __name__ == "__main__":
    main()

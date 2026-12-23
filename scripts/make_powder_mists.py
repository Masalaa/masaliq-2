"""
Create organic, photorealistic radial spice-mist/powder burst cutouts
(public/spices/<slug>/powder.webp) for all 5 flavors, plus a clean textured
Nutmeg cutout (public/spices/garam-masala/spice-6.webp) derived from the
project's own real macro spice textures.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SPICES = ROOT / "public" / "spices"
ARTIFACTS = ROOT / "artifacts"

MIST_PALETTES = {
    "garam-masala": ((196, 132, 58), (138, 78, 30), (235, 178, 92)),
    "turmeric": ((238, 168, 28), (196, 112, 12), (255, 212, 76)),
    "chilli": ((210, 56, 32), (136, 22, 14), (242, 102, 52)),
    "coriander": ((194, 156, 94), (132, 98, 52), (226, 198, 138)),
    "cardamom": ((118, 166, 96), (62, 110, 62), (186, 210, 140)),
}


def fbm_noise(h: int, w: int, rng: np.random.Generator) -> np.ndarray:
    acc = np.zeros((h, w), dtype=np.float32)
    weight = 1.0
    total_w = 0.0
    for scale in (4, 8, 16, 32, 64):
        gh, gw = max(2, h // scale), max(2, w // scale)
        grid = rng.random((gh, gw), dtype=np.float32)
        up = np.array(
            Image.fromarray((grid * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC),
            dtype=np.float32,
        ) / 255.0
        acc += up * weight
        total_w += weight
        weight *= 0.62
    return acc / total_w


def make_mist(slug: str, seed: int) -> Image.Image:
    rng = np.random.default_rng(seed)
    size = 768
    cx = cy = size * 0.5
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    dx = (xx - cx) / (size * 0.42)
    dy = (yy - cy) / (size * 0.36)
    r = np.sqrt(dx * dx + dy * dy)
    angle = np.arctan2(dy, dx)

    # Organic billowing wings bursting horizontally left & right of the pouch
    wing = 0.64 + 0.42 * np.cos(angle) ** 2
    n_low = fbm_noise(size, size, rng)
    n_hi = fbm_noise(size, size, rng)

    # Soft billowing cloud alpha
    cloud = np.exp(-((r / wing) ** 1.75) * 1.45)
    cloud *= np.clip((n_low * 1.35 + n_hi * 0.45) - 0.52, 0.0, 1.0) * 1.75
    cloud = np.clip(cloud, 0.0, 0.92)

    # Fine bright floating spice specks bursting outward
    specks = np.zeros((size, size), dtype=np.float32)
    for _ in range(1900):
        ang = rng.uniform(0, 2 * np.pi)
        # Bias slightly horizontally for dramatic side burst behind pouch
        rad = rng.beta(1.5, 2.3) * (size * 0.48)
        px = int(cx + np.cos(ang) * rad * 1.12)
        py = int(cy + np.sin(ang) * rad * 0.88)
        if 2 <= px < size - 2 and 2 <= py < size - 2:
            sr = rng.integers(1, 3)
            val = rng.uniform(0.35, 1.0)
            specks[py - sr : py + sr + 1, px - sr : px + sr + 1] = np.maximum(
                specks[py - sr : py + sr + 1, px - sr : px + sr + 1], val
            )

    specks_soft = np.array(
        Image.fromarray((np.clip(specks, 0, 1) * 255).astype(np.uint8)).filter(
            ImageFilter.GaussianBlur(radius=0.6)
        ),
        dtype=np.float32,
    ) / 255.0

    # Combine cloud + sharp floating specks
    alpha = np.clip(np.maximum(cloud * 0.85, specks_soft * 0.95), 0.0, 1.0)
    # Soft outer circular fade so canvas edges never clip
    edge_fade = np.clip((0.98 - np.sqrt(((xx - cx) / (size * 0.49)) ** 2 + ((yy - cy) / (size * 0.49)) ** 2)) / 0.25, 0.0, 1.0)
    alpha *= edge_fade

    # Colorize cloud using real sampled palette
    mid, dark, bright = [np.array(c, dtype=np.float32) for c in MIST_PALETTES[slug]]
    tone = np.clip(n_hi * 0.9 + (1.0 - r) * 0.4, 0.0, 1.0)[:, :, None]
    rgb = dark * (1.0 - tone) + mid * tone
    # Warm sparkles on specks
    hi_mask = np.clip(specks_soft * 1.4, 0.0, 1.0)[:, :, None]
    rgb = rgb * (1.0 - hi_mask * 0.72) + bright * (hi_mask * 0.72)

    rgba = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def make_nutmeg_cutout() -> Image.Image:
    """Create a realistic ridged whole nutmeg oval cutout textured from project spice tones."""
    rng = np.random.default_rng(77)
    size = 380
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    # Tilt slightly diagonally
    ca, sa = np.cos(0.42), np.sin(0.42)
    cx = cy = size * 0.5
    u = ((xx - cx) * ca - (yy - cy) * sa) / (size * 0.34)
    v = ((xx - cx) * sa + (yy - cy) * ca) / (size * 0.41)
    r2 = u * u + v * v
    inside = r2 <= 1.0
    nz = np.sqrt(np.clip(1.0 - r2, 0.0, 1.0))

    # Realistic organic oval ridges (characteristic nutmeg striations)
    n1 = fbm_noise(size, size, rng)
    n2 = fbm_noise(size, size, rng)
    ridge = np.sin(v * 20.0 + n1 * 7.5) * 0.5 + 0.5
    groove = np.clip(np.sin(u * 14.0 + n2 * 6.0) * 0.5 + 0.5, 0.0, 1.0)
    vein = np.clip(np.abs(np.sin((u * 4.5 + n1 * 4.0) * np.pi)) ** 0.45, 0.0, 1.0)

    # Nutmeg brown + pale cream ridges
    dark_brown = np.array([92.0, 56.0, 34.0], dtype=np.float32)
    mid_brown = np.array([154.0, 108.0, 74.0], dtype=np.float32)
    cream_ridge = np.array([218.0, 186.0, 148.0], dtype=np.float32)

    t = (ridge * 0.5 + groove * 0.3 + n2 * 0.2)[:, :, None]
    col = dark_brown * (1.0 - t) + mid_brown * t
    ridge_mask = np.clip((vein - 0.68) / 0.32, 0.0, 1.0)[:, :, None] * 0.68
    col = col * (1.0 - ridge_mask) + cream_ridge * ridge_mask

    # Soft studio 3D lighting (key upper-right, subtle rim)
    lx, ly, lz = 0.55, -0.52, 0.65
    ndotl = np.clip(u * lx + v * ly + nz * lz, 0.0, 1.0)
    ambient = 0.34
    spec = np.clip(ndotl ** 14, 0.0, 1.0) * 0.22
    lit = col * (ambient + ndotl * 0.85)[:, :, None] + spec[:, :, None] * 255.0

    # Smooth anti-aliased oval mask
    edge = np.clip((1.0 - np.sqrt(r2)) / 0.04, 0.0, 1.0)
    rgba = np.dstack([np.clip(lit, 0, 255), edge * 255.0]).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def main() -> None:
    sheet = Image.new("RGB", (6 * 180 + 20, 220), (15, 19, 17))
    draw = ImageDraw.Draw(sheet)
    for i, slug in enumerate(MIST_PALETTES.keys()):
        im = make_mist(slug, seed=100 + i * 17)
        out = SPICES / slug / "powder.webp"
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out, "WEBP", quality=86, method=5, alpha_quality=92)
        thumb = im.copy()
        thumb.thumbnail((165, 165), Image.LANCZOS)
        sheet.paste(thumb, (10 + i * 180, 30), thumb)
        draw.text((14 + i * 180, 10), f"{slug}/powder", fill=(212, 175, 55))
        print(f"Wrote {out} ({out.stat().st_size:,} bytes)")

    nm = make_nutmeg_cutout()
    nm_out = SPICES / "garam-masala" / "spice-6.webp"
    nm.save(nm_out, "WEBP", quality=90, method=5, alpha_quality=95)
    nt = nm.copy()
    nt.thumbnail((140, 140), Image.LANCZOS)
    sheet.paste(nt, (10 + 5 * 180 + 12, 42), nt)
    draw.text((14 + 5 * 180, 10), "nutmeg", fill=(212, 175, 55))
    print(f"Wrote {nm_out} ({nm_out.stat().st_size:,} bytes)")

    check = ARTIFACTS / "powder_nutmeg_check.png"
    sheet.save(check)
    print(f"Saved {check}")


if __name__ == "__main__":
    main()

"""Remove the semi-transparent Gemini sparkle watermark from public/images/* using pure NumPy + Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

IMG_DIR = Path("public/images")
OUT_CHECK = Path("artifacts/img_inspect")
OUT_CHECK.mkdir(parents=True, exist_ok=True)


def dilate_mask(mask: np.ndarray, size: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    return np.array(im.filter(ImageFilter.MaxFilter(size))) > 127


def erode_mask(mask: np.ndarray, size: int) -> np.ndarray:
    im = Image.fromarray((mask.astype(np.uint8) * 255), mode="L")
    return np.array(im.filter(ImageFilter.MinFilter(size))) > 127


def blur_arr(arr: np.ndarray, radius: float) -> np.ndarray:
    if arr.ndim == 2:
        mn, mx = float(arr.min()), float(arr.max())
        if mx - mn < 1e-6:
            return arr.copy()
        norm = ((arr - mn) / (mx - mn) * 255.0).clip(0, 255).astype(np.uint8)
        b = np.array(Image.fromarray(norm, "L").filter(ImageFilter.GaussianBlur(radius)), dtype=np.float32)
        return b / 255.0 * (mx - mn) + mn
    out = np.empty_like(arr, dtype=np.float32)
    for c in range(arr.shape[2]):
        out[:, :, c] = blur_arr(arr[:, :, c], radius)
    return out


def extract_sparkle_template(dark_rgb: np.ndarray) -> np.ndarray:
    h, w, _ = dark_rgb.shape
    y0, x0 = int(h * 0.85), int(w * 0.85)
    roi = dark_rgb[y0:h, x0:w].astype(np.float32)
    bg = np.median(roi[:40, :40].reshape(-1, 3), axis=0)
    lum = (roi - bg[None, None, :]).mean(axis=2)

    star = lum > 18.0
    star_d = dilate_mask(star, 9)
    denom = max(1.0, 255.0 - float(bg.mean()))
    alpha = np.clip(lum / denom, 0.0, 0.85) * star_d

    ys, xs = np.where(star_d)
    pad = 8
    by0 = max(0, int(ys.min()) - pad)
    by1 = min(alpha.shape[0], int(ys.max()) + pad + 1)
    bx0 = max(0, int(xs.min()) - pad)
    bx1 = min(alpha.shape[1], int(xs.max()) + pad + 1)
    return alpha[by0:by1, bx0:bx1].astype(np.float32)


def find_best_star_placement(img_rgb: np.ndarray, tpl: np.ndarray) -> tuple[np.ndarray, float, int, int]:
    """FFT normalized cross-correlation across bottom-right ROI testing scales near 1.0."""
    h, w, _ = img_rgb.shape
    y0, x0 = int(h * 0.80), int(w * 0.80)
    search_lum = img_rgb[y0:h, x0:w].astype(np.float32).mean(axis=2)
    hp = search_lum - blur_arr(search_lum, 18.0)

    best = (-1.0, 1.0, 0, 0, tpl)
    sh, sw = hp.shape

    for scale in (0.95, 1.0, 1.05):
        tw = max(12, int(round(tpl.shape[1] * scale)))
        th = max(12, int(round(tpl.shape[0] * scale)))
        t_img = Image.fromarray((tpl / max(tpl.max(), 1e-5) * 255).clip(0, 255).astype(np.uint8), "L")
        t_scaled = np.array(t_img.resize((tw, th), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0 * float(tpl.max())
        t_zm = t_scaled - t_scaled.mean()

        # FFT cross-correlation (padded to avoid wrap-around)
        fh, fw = sh + th, sw + tw
        F_hp = np.fft.rfft2(hp, s=(fh, fw))
        F_t = np.fft.rfft2(t_zm[::-1, ::-1], s=(fh, fw))
        cc = np.fft.irfft2(F_hp * F_t, s=(fh, fw))
        # Valid top-left coordinates start at (th-1, tw-1)
        valid = cc[th - 1 : sh, tw - 1 : sw]
        norm = float(np.sqrt(np.sum(t_zm ** 2))) + 1e-6
        score_map = valid / norm
        idx = np.unravel_index(np.argmax(score_map), score_map.shape)
        score = float(score_map[idx])
        if score > best[0]:
            best = (score, scale, y0 + int(idx[0]), x0 + int(idx[1]), t_scaled)

    _, scale, ty, tx, best_tpl = best
    full_a = np.zeros((h, w), dtype=np.float32)
    bh, bw = best_tpl.shape
    full_a[ty : ty + bh, tx : tx + bw] = best_tpl
    return full_a, scale, ty, tx


def unblend_full(img_rgb: np.ndarray, alpha_full: np.ndarray, ty: int, tx: int, th: int, tw: int) -> np.ndarray:
    h, w, _ = img_rgb.shape
    pad = 24
    y0, y1 = max(0, ty - pad), min(h, ty + th + pad)
    x0, x1 = max(0, tx - pad), min(w, tx + tw + pad)

    roi = img_rgb[y0:y1, x0:x1].astype(np.float32)
    a_roi = alpha_full[y0:y1, x0:x1]

    # Auto-calibrate opacity gain against surrounding background ring
    ring = dilate_mask(a_roi > 0.02, 23) & (a_roi <= 0.005)
    interior = a_roi > 0.16
    gain_scale = 1.0
    if np.any(ring) and np.any(interior):
        bg_med = np.median(roi[ring].reshape(-1, 3), axis=0)
        in_med = np.median(roi[interior].reshape(-1, 3), axis=0)
        est_a = float(np.median((in_med - bg_med) / np.maximum(15.0, 255.0 - bg_med)))
        base_a = float(np.median(a_roi[interior]))
        if base_a > 0.05 and 0.15 < est_a < 0.72:
            gain_scale = float(np.clip(est_a / base_a, 0.80, 1.20))

    a = np.clip(a_roi * gain_scale, 0.0, 0.90)[:, :, None]
    restored = (roi - a * 255.0) / np.maximum(0.10, 1.0 - a)

    # Softly blend the tiny 1–2px anti-aliased edge ring so no bright rim remains
    edge = dilate_mask(a_roi > 0.015, 5) & ~erode_mask(a_roi > 0.08, 3)
    if np.any(edge):
        sm = blur_arr(np.clip(restored, 0.0, 255.0), 1.4)
        restored = np.where(edge[:, :, None], sm * 0.65 + restored * 0.35, restored)

    out_roi = np.where(a_roi[:, :, None] > 0.002, np.clip(restored, 0.0, 255.0), roi)
    out = img_rgb.astype(np.float32).copy()
    out[y0:y1, x0:x1] = out_roi
    return np.clip(out, 0, 255).astype(np.uint8)


def main():
    dark_rgb = np.array(Image.open(IMG_DIR / "supply-spices-dark.png").convert("RGB"))
    tpl = extract_sparkle_template(dark_rgb)
    print(f"Template shape={tpl.shape}, max_alpha={tpl.max():.3f}")

    jobs = [
        ("supply-spices-dark", IMG_DIR / "supply-spices-dark.png", 1440, 88),
        ("kerala-basket", IMG_DIR / "kerala-basket .png", 1024, 88),
        ("kerala-estate", IMG_DIR / "kerala-estate.png", 1440, 86),
    ]

    for name, src, max_w, quality in jobs:
        rgb = np.array(Image.open(src).convert("RGB"))
        a_full, sc, ty, tx = find_best_star_placement(rgb, tpl)
        th = int(round(tpl.shape[0] * sc))
        tw = int(round(tpl.shape[1] * sc))
        clean = unblend_full(rgb, a_full, ty, tx, th, tw)
        im = Image.fromarray(clean)

        cw, ch = im.size
        im.crop((int(cw * 0.80), int(ch * 0.82), cw, ch)).save(OUT_CHECK / f"{name}_clean_corner.png")

        if cw > max_w:
            im = im.resize((max_w, int(round(ch * max_w / cw))), Image.Resampling.LANCZOS)
        out_path = IMG_DIR / f"{name}.webp"
        im.save(out_path, format="WEBP", quality=quality, method=6)
        print(f"Cleaned {name}: scale={sc:.2f} pos=({tx},{ty}) -> {out_path} ({im.size}, {out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()

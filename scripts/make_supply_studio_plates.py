"""Create crisp, high-contrast 1024x1024 matte-obsidian (#0F1311) studio plates for Screen 4 steps 02-05."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

OUT = Path("public/images")
CHECK = Path("artifacts/img_inspect")
CHECK.mkdir(parents=True, exist_ok=True)
BG = (15, 19, 17)  # #0F1311


def radial_glow_bg(size: int, color: tuple[int, int, int], strength: float = 0.34, cy: float = 0.50) -> Image.Image:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    dist = np.sqrt((xx - 0.5) ** 2 + ((yy - cy) * 1.05) ** 2)
    falloff = np.clip(1.0 - dist / 0.56, 0.0, 1.0) ** 2.1
    arr = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        arr[:, :, c] = BG[c] + (color[c] - BG[c]) * falloff * strength
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def soft_radial_mask(size: int, inner: float = 0.36, outer: float = 0.50) -> np.ndarray:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    dist = np.sqrt((xx - 0.5) ** 2 + (yy - 0.5) ** 2)
    m = np.clip((outer - dist) / max(1e-5, outer - inner), 0.0, 1.0)
    return (m * m * (3.0 - 2.0 * m)).astype(np.float32)


def enhance_pouch(im: Image.Image) -> Image.Image:
    rgba = im.convert("RGBA")
    rgb = rgba.convert("RGB")
    rgb = ImageEnhance.Contrast(rgb).enhance(1.16)
    rgb = ImageEnhance.Color(rgb).enhance(1.18)
    rgb = ImageEnhance.Brightness(rgb).enhance(1.08)
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.4, percent=120, threshold=2))
    out = rgb.convert("RGBA")
    out.putalpha(rgba.getchannel("A"))
    return out


def paste_with_reflection(canvas: Image.Image, pouch: Image.Image, cx: int, bottom_y: int, target_h: int, shadow_alpha: int = 150) -> None:
    w, h = pouch.size
    new_w = int(round(w * target_h / h))
    p = pouch.resize((new_w, target_h), Image.Resampling.LANCZOS)

    # Soft studio floor shadow
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sh_h = max(14, int(target_h * 0.08))
    sh_w = int(new_w * 0.88)
    sh_arr = np.zeros((sh_h, sh_w, 4), dtype=np.uint8)
    yy, xx = np.mgrid[0:sh_h, 0:sh_w].astype(np.float32)
    d = np.sqrt(((xx - sh_w / 2) / (sh_w / 2)) ** 2 + ((yy - sh_h / 2) / (sh_h / 2)) ** 2)
    sh_arr[:, :, 3] = (np.clip(1.0 - d, 0.0, 1.0) ** 2.0 * shadow_alpha).astype(np.uint8)
    shadow.paste(Image.fromarray(sh_arr, "RGBA"), (cx - sh_w // 2, bottom_y - sh_h // 2))
    canvas.alpha_composite(shadow)

    # Subtle glossy dark-slate reflection below pouch
    refl_h = int(target_h * 0.22)
    refl = p.transpose(Image.Transpose.FLIP_TOP_BOTTOM).crop((0, 0, new_w, refl_h))
    r_alpha = np.array(refl.getchannel("A"), dtype=np.float32)
    grad = np.linspace(0.24, 0.0, refl_h, dtype=np.float32)[:, None]
    refl.putalpha(Image.fromarray(np.clip(r_alpha * grad, 0, 255).astype(np.uint8), "L"))
    canvas.alpha_composite(refl, (cx - new_w // 2, bottom_y - 2))

    # Crisp pouch
    canvas.alpha_composite(p, (cx - new_w // 2, bottom_y - target_h))


def build_grades() -> None:
    # Tight vibrant macro crop directly from our 1440x1440 pure-obsidian supply-spices-dark plate!
    src = Image.open(OUT / "supply-spices-dark.webp").convert("RGB")
    # Focus tightly on whole star anise, cinnamon quills, green cardamom pods & glowing turmeric/chilli mound
    crop = src.crop((140, 210, 1140, 1210)).resize((1024, 1024), Image.Resampling.LANCZOS)
    crop = ImageEnhance.Contrast(crop).enhance(1.16)
    crop = ImageEnhance.Color(crop).enhance(1.22)
    crop = ImageEnhance.Brightness(crop).enhance(1.08)
    crop = crop.filter(ImageFilter.UnsharpMask(radius=1.8, percent=135, threshold=2))

    # Feather cleanly into #0F1311
    arr = np.array(crop, dtype=np.float32)
    m = soft_radial_mask(1024, 0.34, 0.49)[:, :, None]
    bg_arr = np.array(BG, dtype=np.float32)[None, None, :]
    out = Image.fromarray(np.clip(arr * m + bg_arr * (1.0 - m), 0, 255).astype(np.uint8), "RGB")
    out.save(OUT / "supply-02-grades.webp", "WEBP", quality=92, method=6)
    out.resize((520, 520), Image.Resampling.LANCZOS).save(CHECK / "plate_02_grades.jpg", quality=90)


def build_packs() -> None:
    bg = radial_glow_bg(1024, (196, 134, 42), strength=0.30, cy=0.56).convert("RGBA")
    p_chilli = enhance_pouch(Image.open("public/spices/chilli/pouch.webp"))
    p_garam = enhance_pouch(Image.open("public/spices/garam-masala/pouch.webp"))
    p_turm = enhance_pouch(Image.open("public/spices/turmeric/pouch.webp"))

    paste_with_reflection(bg, p_chilli, 210, 770, 390, 130)
    paste_with_reflection(bg, p_garam, 495, 790, 510, 155)
    paste_with_reflection(bg, p_turm, 795, 815, 635, 175)

    out = bg.convert("RGB")
    out.save(OUT / "supply-03-packs.webp", "WEBP", quality=92, method=6)
    out.resize((520, 520), Image.Resampling.LANCZOS).save(CHECK / "plate_03_packs.jpg", quality=90)


def build_lots() -> None:
    bg = radial_glow_bg(1024, (212, 168, 55), strength=0.30, cy=0.54).convert("RGBA")
    p_cor = enhance_pouch(Image.open("public/spices/coriander/pouch.webp"))
    p_turm = enhance_pouch(Image.open("public/spices/turmeric/pouch.webp"))
    p_chilli = enhance_pouch(Image.open("public/spices/chilli/pouch.webp"))
    p_card = enhance_pouch(Image.open("public/spices/cardamom/pouch.webp"))
    p_garam = enhance_pouch(Image.open("public/spices/garam-masala/pouch.webp"))

    paste_with_reflection(bg, p_cor, 185, 745, 420, 110)
    paste_with_reflection(bg, p_card, 840, 745, 420, 110)
    paste_with_reflection(bg, p_turm, 330, 775, 505, 140)
    paste_with_reflection(bg, p_chilli, 695, 775, 505, 140)
    paste_with_reflection(bg, p_garam, 512, 810, 610, 185)

    out = bg.convert("RGB")
    out.save(OUT / "supply-04-lots.webp", "WEBP", quality=92, method=6)
    out.resize((520, 520), Image.Resampling.LANCZOS).save(CHECK / "plate_04_lots.jpg", quality=90)


def build_label() -> None:
    bg = radial_glow_bg(1024, (64, 152, 98), strength=0.38, cy=0.50).convert("RGBA")
    # Subtle warm gold highlight behind top emblem
    gold = radial_glow_bg(1024, (218, 178, 72), strength=0.22, cy=0.38).convert("RGBA")
    bg = Image.blend(bg, gold, 0.36)
    p_card = enhance_pouch(Image.open("public/spices/cardamom/pouch.webp"))
    paste_with_reflection(bg, p_card, 512, 800, 650, 180)

    out = bg.convert("RGB")
    out.save(OUT / "supply-05-label.webp", "WEBP", quality=92, method=6)
    out.resize((520, 520), Image.Resampling.LANCZOS).save(CHECK / "plate_05_label.jpg", quality=90)


if __name__ == "__main__":
    build_grades()
    build_packs()
    build_lots()
    build_label()
    for p in sorted(OUT.glob("supply-0*.webp")):
        print(p.name, Image.open(p).size, p.stat().st_size // 1024, "KB")

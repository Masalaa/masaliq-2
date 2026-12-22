"""
Extract scroll-scrubbable WebP frame sets from masala_4k60.mp4 using ffmpeg.

- Trims the static ending from 8.5 s onward (verified via PSNR & logo brightness).
- Extracts 20 fps (171 frames: 0.00 s to 8.50 s inclusive).
- Repairs a baked-in bottom-right delogo smear rectangle in the 4K source frames
  (original masala_4k60.mp4 is never modified).
- Encodes WebP (quality 75) via ffmpeg libwebp at widths 1920, 1280, and 768.
- Writes public/frames/manifest.json and reports exact byte sizes of each set.
- Saves artifacts/watermark-before-after.png for visual verification.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
INPUT_VIDEO = ROOT / "masala_4k60.mp4"
OUT_ROOT = ROOT / "public" / "frames"
ARTIFACTS_DIR = ROOT / "artifacts"

FPS = 20
TRIM_END_SEC = 8.5
# +0.05s ensures the frame at exactly 8.50s is included (171 frames: 0000..0170)
EXTRACT_DURATION_SEC = 8.55
WIDTHS = [1920, 1280, 768]
WEBP_QUALITY = 75

# Measured bounds of the pre-existing baked-in delogo smear in 3840x2160
PATCH_X1, PATCH_Y1, PATCH_X2, PATCH_Y2 = 3404, 1716, 3578, 1898


def smooth_1d(arr: np.ndarray, sigma: float = 18.0) -> np.ndarray:
    k = int(sigma * 3)
    x = np.arange(-k, k + 1, dtype=np.float32)
    w = np.exp(-0.5 * (x / sigma) ** 2)
    w /= w.sum()
    padded = np.pad(arr, ((k, k), (0, 0)), mode="edge")
    out = np.empty_like(arr, dtype=np.float32)
    for c in range(arr.shape[1]):
        out[:, c] = np.convolve(padded[:, c], w, mode="valid")
    return out


def repair_delogo_patch(arr: np.ndarray) -> np.ndarray:
    """Repair the bottom-right delogo blur rectangle on the marble countertop."""
    x1, y1, x2, y2 = PATCH_X1, PATCH_Y1, PATCH_X2, PATCH_Y2
    w, h = x2 - x1, y2 - y1
    out = arr.astype(np.float32).copy()

    # Copy high-frequency marble grain from clean adjacent marble at identical depth (y)
    sx1, sx2 = x2 + 16, x2 + 16 + w
    src_tex = arr[y1:y2, sx1:sx2].astype(np.float32)
    src_low = np.array(
        Image.fromarray(np.clip(src_tex, 0, 255).astype(np.uint8)).filter(
            ImageFilter.GaussianBlur(radius=16)
        ),
        dtype=np.float32,
    )
    src_high = src_tex - src_low

    # Heavily smoothed border strips produce a streak-free Coons illumination patch
    top_row = smooth_1d(arr[y1 - 10 : y1 - 2, x1:x2].mean(axis=0).astype(np.float32), 20)
    bot_row = smooth_1d(arr[y2 + 2 : y2 + 10, x1:x2].mean(axis=0).astype(np.float32), 20)
    left_col = smooth_1d(arr[y1:y2, x1 - 12 : x1 - 2].mean(axis=1).astype(np.float32), 20)
    right_col = smooth_1d(arr[y1:y2, x2 + 2 : x2 + 12].mean(axis=1).astype(np.float32), 20)

    u = np.linspace(0, 1, w, dtype=np.float32)[None, :, None]
    v = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    tl = (top_row[0] + left_col[0]) * 0.5
    tr = (top_row[-1] + right_col[0]) * 0.5
    bl = (bot_row[0] + left_col[-1]) * 0.5
    br = (bot_row[-1] + right_col[-1]) * 0.5
    horiz = (1 - u) * left_col[:, None, :] + u * right_col[:, None, :]
    vert = (1 - v) * top_row[None, :, :] + v * bot_row[None, :, :]
    bilinear = (1 - u) * (1 - v) * tl + u * (1 - v) * tr + (1 - u) * v * bl + u * v * br
    base_low = horiz + vert - bilinear

    # Gently reconnect the faint diagonal marble vein crossing the box
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    vein_y = (1750.0 - y1) + ((1732.0 - 1750.0) / float(w)) * xx
    vein_dist = np.abs(yy - vein_y)
    vein_mask = np.exp(-0.5 * (vein_dist / 1.7) ** 2)[:, :, None]
    # Taper vein gently so it matches the fainter vein on the right side
    vein_taper = (1.0 - 0.35 * u)
    vein_color = np.array([28.0, 27.0, 24.0], dtype=np.float32)[None, None, :]

    synth = np.clip(base_low + src_high * 1.1 + vein_mask * vein_taper * vein_color, 0, 255)

    # Cosine-feathered rectangle mask
    feather = 14
    mx = np.ones(w, dtype=np.float32)
    my = np.ones(h, dtype=np.float32)
    ramp = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, feather, dtype=np.float32))
    mx[:feather] = ramp
    mx[-feather:] = ramp[::-1]
    my[:feather] = ramp
    my[-feather:] = ramp[::-1]
    mask = (my[:, None] * mx[None, :])[:, :, None]

    # Soften repair strength over bright passing spices/cardamom pods (~4.0-5.0s)
    orig_patch = arr[y1:y2, x1:x2].astype(np.float32)
    color_diff = np.linalg.norm(orig_patch - base_low, axis=2, keepdims=True)
    seed_mask = np.clip((color_diff - 26.0) / 30.0, 0.0, 0.85)
    seed_mask = (
        np.array(
            Image.fromarray((seed_mask[:, :, 0] * 255).astype(np.uint8)).filter(
                ImageFilter.GaussianBlur(radius=3)
            ),
            dtype=np.float32,
        )[:, :, None]
        / 255.0
    )

    alpha = mask * (1.0 - seed_mask * 0.72)
    out[y1:y2, x1:x2] = orig_patch * (1.0 - alpha) + synth * alpha
    return np.clip(out, 0, 255).astype(np.uint8)


def probe_video(path: Path) -> dict:
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "quiet",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def encode_webp_batch(src_dir: Path, out_dir: Path, width: int) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    for f in out_dir.glob("*.webp"):
        f.unlink()
    cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-framerate",
        str(FPS),
        "-start_number",
        "0",
        "-i",
        str(src_dir / "%04d.png"),
        "-vf",
        f"scale={width}:-2:flags=lanczos",
        "-c:v",
        "libwebp",
        "-q:v",
        str(WEBP_QUALITY),
        "-compression_level",
        "5",
        "-start_number",
        "0",
        str(out_dir / "%04d.webp"),
    ]
    subprocess.run(cmd, check=True)


def save_before_after(before_arr: np.ndarray, after_arr: np.ndarray, out_path: Path, samples: list[tuple[str, np.ndarray, np.ndarray]]) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    # Build a 3-row before/after zoomed comparison strip (0s, 4.5s, 8.5s)
    crop_box = (3240, 1640, 3760, 1980)  # 520x340
    cw = crop_box[2] - crop_box[0]
    ch = crop_box[3] - crop_box[1]
    pad = 12
    header_h = 34
    canvas = Image.new("RGB", (cw * 2 + pad * 3, header_h + (ch + pad) * len(samples) + pad), (15, 21, 17))
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 10), "BEFORE (original baked-in delogo smear)", fill=(230, 224, 206))
    draw.text((cw + pad * 2, 10), "AFTER (repaired marble texture & vein)", fill=(214, 188, 122))

    for i, (label, b_arr, a_arr) in enumerate(samples):
        y = header_h + pad + i * (ch + pad)
        b_im = Image.fromarray(b_arr).crop(crop_box)
        a_im = Image.fromarray(a_arr).crop(crop_box)
        canvas.paste(b_im, (pad, y))
        canvas.paste(a_im, (cw + pad * 2, y))
        draw.text((pad + 8, y + 8), label, fill=(255, 255, 255))
    canvas.save(out_path)


def dir_size_bytes(path: Path) -> int:
    return sum(p.stat().st_size for p in path.glob("*.webp") if p.is_file())


def main() -> None:
    if not INPUT_VIDEO.exists():
        raise FileNotFoundError(f"Missing input video: {INPUT_VIDEO}")

    info = probe_video(INPUT_VIDEO)
    vstream = next(s for s in info["streams"] if s["codec_type"] == "video")
    print(
        f"Source: {vstream['codec_name']} {vstream['width']}x{vstream['height']} "
        f"@ {vstream['r_frame_rate']} fps, {info['format']['duration']} s, "
        f"{int(info['format']['size']):,} bytes"
    )

    OUT_ROOT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="masaliq-frames-") as tmp:
        tmp_path = Path(tmp)
        raw_dir = tmp_path / "raw"
        clean_dir = tmp_path / "clean"
        raw_dir.mkdir()
        clean_dir.mkdir()

        print(f"Extracting {FPS} fps frames (0.00s to ~{TRIM_END_SEC:.2f}s) from source...")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                str(INPUT_VIDEO),
                "-t",
                f"{EXTRACT_DURATION_SEC:.2f}",
                "-vf",
                f"fps={FPS}",
                "-start_number",
                "0",
                str(raw_dir / "%04d.png"),
            ],
            check=True,
        )

        raw_files = sorted(raw_dir.glob("*.png"))
        frame_count = len(raw_files)
        print(f"Extracted {frame_count} 4K frames. Repairing bottom-right smear patch...")

        sample_indices = {0: "0.00 s (empty counter)", min(90, frame_count - 1): "4.50 s (falling seeds)", frame_count - 1: f"{(frame_count - 1)/FPS:.2f} s (final frame)"}
        samples: list[tuple[str, np.ndarray, np.ndarray]] = []

        def process_one(idx_path: tuple[int, Path]) -> None:
            idx, src_path = idx_path
            arr = np.array(Image.open(src_path).convert("RGB"))
            repaired = repair_delogo_patch(arr)
            Image.fromarray(repaired).save(clean_dir / src_path.name, compress_level=1)
            if idx in sample_indices:
                samples.append((sample_indices[idx], arr, repaired))

        with ThreadPoolExecutor(max_workers=min(8, os.cpu_count() or 4)) as ex:
            list(ex.map(process_one, enumerate(raw_files)))

        samples.sort(key=lambda item: item[0])
        save_before_after(samples[0][1], samples[0][2], ARTIFACTS_DIR / "watermark-before-after.png", samples)
        print(f"Saved before/after comparison: {ARTIFACTS_DIR / 'watermark-before-after.png'}")

        # Encode all three WebP widths via ffmpeg
        sizes: dict[str, dict[str, int | float]] = {}
        for w in WIDTHS:
            out_dir = OUT_ROOT / str(w)
            print(f"Encoding {w}px WebP (q={WEBP_QUALITY}) via ffmpeg...")
            encode_webp_batch(clean_dir, out_dir, w)
            b = dir_size_bytes(out_dir)
            h = round(w * 9 / 16)
            sizes[str(w)] = {
                "width": w,
                "height": h,
                "bytes": b,
                "megabytes": round(b / (1024 * 1024), 2),
                "avgFrameKB": round((b / frame_count) / 1024, 1),
            }
            print(f"  {w}x{h}: {b:,} bytes ({b / (1024 * 1024):.2f} MiB, avg {b / frame_count / 1024:.1f} KiB/frame)")

        manifest = {
            "sourceVideo": INPUT_VIDEO.name,
            "sourceWidth": int(vstream["width"]),
            "sourceHeight": int(vstream["height"]),
            "sourceFps": 60,
            "sourceDurationSec": float(info["format"]["duration"]),
            "trimmedEndSec": round((frame_count - 1) / FPS, 2),
            "fps": FPS,
            "frameCount": frame_count,
            "aspectRatio": 16 / 9,
            "format": "webp",
            "quality": WEBP_QUALITY,
            "pattern": "/frames/{width}/{index}.webp",
            "padLength": 4,
            "widths": WIDTHS,
            "sizes": sizes,
            "watermarkRepair": {
                "found": True,
                "description": "Pre-existing baked-in rectangular delogo blur smear on bottom-right marble countertop repaired via Coons border illumination + neighboring marble texture.",
                "sourceBox": [PATCH_X1, PATCH_Y1, PATCH_X2, PATCH_Y2],
                "beforeAfterImage": "artifacts/watermark-before-after.png",
            },
            "backgroundColor": "#101712",
        }
        manifest_path = OUT_ROOT / "manifest.json"
        manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {manifest_path}")


if __name__ == "__main__":
    main()

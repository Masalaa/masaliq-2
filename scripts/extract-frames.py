"""
Build the watermark-free, full-1080p, scroll-scrubbable hero MP4 + crisp WebP
start/end posters from video/Spice_product_reveal_commercial_bf4a1589_1080p.mp4.

- Leaves source video untouched.
- Removes the bottom-right Veo sparkle star + "Veo" wordmark across ALL 192 frames
  using a connected-component mask, multi-scale harmonic fill, adjacent dark-stone
  micro-grain, and dark-pod occluder preservation.
- Replaces the subtle dark flicker on frame 189 with frame 188 for a rock-steady hold.
- Encodes a crisp 1920x1080, 24 fps, B-frame-free, short-GOP (-g 12 -bf 0) H.264 MP4
  strictly under 5.6 MB (so MP4 + start poster stays strictly < 6.0 MB total).
- Saves crisp 1920x1080 WebP posters:
    public/hero/poster-start.webp   (frame 0, instant first paint)
    public/hero/poster-end.webp     (frame 191, reduced-motion static view)
    public/hero/masaliq-hero-1080.mp4
- Runs gently (sequential Python + ffmpeg -threads 2) to keep CPU & RAM low.
"""

from __future__ import annotations

import json
import subprocess
import tempfile
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
INPUT_VIDEO = ROOT / "video" / "Spice_product_reveal_commercial_bf4a1589_1080p.mp4"
OUT_DIR = ROOT / "public" / "hero"
OUT_MP4 = OUT_DIR / "masaliq-hero-1080.mp4"
OUT_POSTER_START = OUT_DIR / "poster-start.webp"
OUT_POSTER_END = OUT_DIR / "poster-end.webp"
OUT_MANIFEST = OUT_DIR / "manifest.json"
ARTIFACTS_DIR = ROOT / "artifacts"

FPS = 24
FRAME_COUNT = 192
MAX_TOTAL_BYTES = 5_850_000  # Strict headroom under 6,000,000 bytes (MP4 + poster-start)
VIDEO_BITRATE = "5200k"
VIDEO_MAXRATE = "5800k"
VIDEO_BUFSIZE = "10400k"
FFMPEG_THREADS = "2"

# Tight ROI covering the bottom-right Veo sparkle icon + "Veo" wordmark in 1920x1080
ROI_X1, ROI_Y1, ROI_X2, ROI_Y2 = 1796, 964, 1906, 1076
QUIET_IDS = [0, 4, 8, 12, 16, 20, 160, 164, 168, 172, 176, 180, 184, 188, 191]
BG_HEX = "#111714"


def largest_cc(mask_bool: np.ndarray) -> np.ndarray:
    h, w = mask_bool.shape
    vis = np.zeros((h, w), dtype=bool)
    best: list[tuple[int, int]] = []
    for y in range(h):
        for x in range(w):
            if mask_bool[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                comp = [(y, x)]
                while q:
                    cy, cx = q.popleft()
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask_bool[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                            comp.append((ny, nx))
                if len(comp) > len(best):
                    best = comp
    out = np.zeros((h, w), dtype=bool)
    for y, x in best:
        out[y, x] = True
    return out


def filter_ccs(mask_bool: np.ndarray, min_area: int = 18) -> np.ndarray:
    h, w = mask_bool.shape
    vis = np.zeros((h, w), dtype=bool)
    out = np.zeros((h, w), dtype=bool)
    for y in range(h):
        for x in range(w):
            if mask_bool[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                comp = [(y, x)]
                while q:
                    cy, cx = q.popleft()
                    for dy, dx in (
                        (-1, 0), (1, 0), (0, -1), (0, 1),
                        (-1, -1), (-1, 1), (1, -1), (1, 1),
                    ):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask_bool[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                            comp.append((ny, nx))
                if len(comp) >= min_area:
                    for py, px in comp:
                        out[py, px] = True
    return out


class WatermarkRemover:
    def __init__(self, raw_dir: Path) -> None:
        med = np.median(
            [
                np.array(Image.open(raw_dir / f"{i:04d}.png").convert("RGB"), dtype=np.float32)[
                    ROI_Y1:ROI_Y2, ROI_X1:ROI_X2
                ]
                for i in QUIET_IDS
            ],
            axis=0,
        )
        luma = med.mean(axis=2)

        star_cand = np.zeros(luma.shape, dtype=bool)
        star_cand[1:84, 4:90] = luma[1:84, 4:90] > 100
        star_core = largest_cc(star_cand).astype(np.uint8) * 255
        star_dil = np.array(Image.fromarray(star_core).filter(ImageFilter.MaxFilter(7))) > 0
        self.star_fill_bool = (
            np.array(Image.fromarray(star_core).filter(ImageFilter.MinFilter(7))) > 0
        )

        veo_cand = np.zeros(luma.shape, dtype=bool)
        veo_cand[78:108, 48:102] = luma[78:108, 48:102] > 95
        veo_core = filter_ccs(veo_cand, min_area=18).astype(np.uint8) * 255
        veo_dil = np.array(Image.fromarray(veo_core).filter(ImageFilter.MaxFilter(5))) > 0

        full_bin = (star_dil | veo_dil).astype(np.uint8) * 255
        self.mask_alpha = np.clip(
            np.array(
                Image.fromarray(full_bin).filter(ImageFilter.GaussianBlur(radius=1.0)),
                dtype=np.float32,
            )
            / 255.0
            * 1.15,
            0.0,
            1.0,
        )
        core_strict = np.array(Image.fromarray(full_bin).filter(ImageFilter.MinFilter(3))) > 0
        self.mask_alpha[core_strict] = 1.0
        self.valid = self.mask_alpha < 0.05
        self.star_expected_luma = luma

    def _harmonic_fill(self, img_roi: np.ndarray) -> np.ndarray:
        illum = img_roi.copy()
        illum[~self.valid] = img_roi[self.valid].mean(axis=0)
        for radius in (22, 14, 9, 5, 3, 2):
            blurred = np.array(
                Image.fromarray(np.clip(illum, 0, 255).astype(np.uint8)).filter(
                    ImageFilter.GaussianBlur(radius=radius)
                ),
                dtype=np.float32,
            )
            illum = np.where(self.valid[:, :, None], img_roi, blurred)
        return np.array(
            Image.fromarray(np.clip(illum, 0, 255).astype(np.uint8)).filter(
                ImageFilter.GaussianBlur(radius=2.5)
            ),
            dtype=np.float32,
        )

    def clean(self, arr: np.ndarray) -> np.ndarray:
        out = arr.copy()
        roi = arr[ROI_Y1:ROI_Y2, ROI_X1:ROI_X2].astype(np.float32)
        h = roi.shape[0]

        src_a = arr[ROI_Y1:ROI_Y2, ROI_X1 - 125 : ROI_X2 - 125].astype(np.float32)
        src_b = arr[ROI_Y1:ROI_Y2, ROI_X1 - 245 : ROI_X2 - 245].astype(np.float32)[:, ::-1, :]
        src_a_high = src_a - np.array(
            Image.fromarray(np.clip(src_a, 0, 255).astype(np.uint8)).filter(
                ImageFilter.GaussianBlur(radius=12)
            ),
            dtype=np.float32,
        )
        src_b_high = src_b - np.array(
            Image.fromarray(np.clip(src_b, 0, 255).astype(np.uint8)).filter(
                ImageFilter.GaussianBlur(radius=12)
            ),
            dtype=np.float32,
        )

        base_low = self._harmonic_fill(roi)
        local_luma = base_low.mean(axis=2, keepdims=True)
        local_chroma = base_low.max(axis=2, keepdims=True) - base_low.min(axis=2, keepdims=True)
        bright_bg = np.clip(
            np.maximum((local_luma - 72.0) / 40.0, (local_chroma - 22.0) / 30.0),
            0.0,
            1.0,
        )

        yy = np.arange(h, dtype=np.float32)[:, None, None]
        veo_mix = np.clip((yy - 76.0) / 10.0, 0.0, 1.0)
        tex_high = src_a_high * (1.0 - veo_mix) + src_b_high * veo_mix
        grain_w = 1.0 - 0.68 * bright_bg
        synth = np.clip(base_low + tex_high * grain_w, 0, 255)

        curr_luma = roi.mean(axis=2)
        occluder = (
            self.star_fill_bool & (curr_luma < (self.star_expected_luma - 42.0))
        ).astype(np.float32)
        occluder = (
            np.array(
                Image.fromarray((occluder * 255).astype(np.uint8)).filter(
                    ImageFilter.GaussianBlur(radius=1.5)
                ),
                dtype=np.float32,
            )
            / 255.0
        )

        alpha = (self.mask_alpha * (1.0 - occluder))[:, :, None]
        out[ROI_Y1:ROI_Y2, ROI_X1:ROI_X2] = np.clip(
            roi * (1.0 - alpha) + synth * alpha, 0, 255
        ).astype(np.uint8)
        return out


def encode_poster(src_png: Path, out_webp: Path, quality: int = 76) -> None:
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-threads", "1",
            "-i", str(src_png),
            "-c:v", "libwebp", "-q:v", str(quality), "-compression_level", "6",
            str(out_webp),
        ],
        check=True,
    )


def save_before_after(out_path: Path, samples: list[tuple[str, np.ndarray, np.ndarray]]) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    crop_box = (1700, 950, 1920, 1080)
    cw, ch = crop_box[2] - crop_box[0], crop_box[3] - crop_box[1]
    pad, header_h = 12, 34
    canvas = Image.new(
        "RGB", (cw * 2 + pad * 3, header_h + (ch + pad) * len(samples) + pad), (17, 23, 20)
    )
    draw = ImageDraw.Draw(canvas)
    draw.text((pad, 10), "BEFORE (original Veo star + text)", fill=(235, 228, 210))
    draw.text((cw + pad * 2, 10), "AFTER (clean stone & glow)", fill=(216, 188, 120))
    for i, (label, b_arr, a_arr) in enumerate(samples):
        y = header_h + pad + i * (ch + pad)
        canvas.paste(Image.fromarray(b_arr).crop(crop_box), (pad, y))
        canvas.paste(Image.fromarray(a_arr).crop(crop_box), (cw + pad * 2, y))
        draw.text((pad + 6, y + 6), label, fill=(255, 255, 255))
    canvas.save(out_path)


def main() -> None:
    if not INPUT_VIDEO.exists():
        raise FileNotFoundError(f"Missing input video: {INPUT_VIDEO}")
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="masaliq-mp4-") as tmp:
        tmp_path = Path(tmp)
        raw_dir = tmp_path / "raw"
        clean_dir = tmp_path / "clean"
        raw_dir.mkdir()
        clean_dir.mkdir()

        print(f"Extracting {FRAME_COUNT} source frames (ffmpeg -threads {FFMPEG_THREADS})...")
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-threads", FFMPEG_THREADS,
                "-i", str(INPUT_VIDEO),
                "-start_number", "0",
                str(raw_dir / "%04d.png"),
            ],
            check=True,
        )

        print("Cleaning Veo watermark sequentially across all 192 frames...")
        remover = WatermarkRemover(raw_dir)
        sample_map = {
            0: "0.00 s (start)",
            72: "3.00 s (golden streak)",
            144: "6.00 s (passing pod)",
            191: "7.96 s (final logo)",
        }
        samples: list[tuple[str, np.ndarray, np.ndarray]] = []
        last_good: np.ndarray | None = None

        for idx in range(FRAME_COUNT):
            src_arr = np.array(Image.open(raw_dir / f"{idx:04d}.png").convert("RGB"))
            # Replace subtle dark flicker on frame 189 with steady frame 188
            if idx == 189 and last_good is not None:
                repaired = last_good
            else:
                repaired = remover.clean(src_arr)
                last_good = repaired
            Image.fromarray(repaired).save(clean_dir / f"{idx:04d}.png", compress_level=1)
            if idx in sample_map:
                samples.append((sample_map[idx], src_arr, repaired))

        samples.sort(key=lambda item: item[0])
        save_before_after(ARTIFACTS_DIR / "watermark-before-after.png", samples)

        print("Encoding 1920x1080 WebP posters...")
        encode_poster(clean_dir / "0000.png", OUT_POSTER_START, quality=76)
        encode_poster(clean_dir / f"{FRAME_COUNT - 1:04d}.png", OUT_POSTER_END, quality=78)
        poster_start_b = OUT_POSTER_START.stat().st_size
        poster_end_b = OUT_POSTER_END.stat().st_size

        print(
            f"Encoding 1920x1080 short-GOP H.264 MP4 (-g 12 -bf 0, {VIDEO_BITRATE}, ffmpeg -threads {FFMPEG_THREADS})..."
        )
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-threads", FFMPEG_THREADS,
                "-framerate", str(FPS),
                "-start_number", "0",
                "-i", str(clean_dir / "%04d.png"),
                "-an",
                "-vf", "hqdn3d=1.0:1.0:2:2",
                "-c:v", "libx264",
                "-threads", FFMPEG_THREADS,
                "-preset", "medium",
                "-b:v", VIDEO_BITRATE,
                "-maxrate", VIDEO_MAXRATE,
                "-bufsize", VIDEO_BUFSIZE,
                "-g", "12",
                "-keyint_min", "12",
                "-bf", "0",
                "-pix_fmt", "yuv420p",
                "-movflags", "+faststart",
                str(OUT_MP4),
            ],
            check=True,
        )

        mp4_b = OUT_MP4.stat().st_size
        total_b = mp4_b + poster_start_b
        print(f"MP4: {mp4_b:,} bytes ({mp4_b/1e6:.2f} MB)")
        print(f"Poster start: {poster_start_b:,} bytes ({poster_start_b/1e3:.1f} KB)")
        print(f"Poster end (reduced-motion): {poster_end_b:,} bytes ({poster_end_b/1e3:.1f} KB)")
        print(f"Active total (MP4 + start poster): {total_b:,} bytes ({total_b/1e6:.2f} MB)")
        if total_b > MAX_TOTAL_BYTES:
            raise RuntimeError(f"Exceeded {MAX_TOTAL_BYTES:,} byte ceiling: {total_b:,}")

        manifest = {
            "videoSrc": "/hero/masaliq-hero-1080.mp4",
            "posterStart": "/hero/poster-start.webp",
            "posterEnd": "/hero/poster-end.webp",
            "width": 1920,
            "height": 1080,
            "fps": FPS,
            "frameCount": FRAME_COUNT,
            "durationSec": FRAME_COUNT / FPS,
            "gop": 12,
            "bFrames": 0,
            "mp4Bytes": mp4_b,
            "posterStartBytes": poster_start_b,
            "posterEndBytes": poster_end_b,
            "totalDesktopBytes": total_b,
            "totalDesktopMB": round(total_b / 1e6, 2),
            "backgroundColor": BG_HEX,
            "watermarkRepair": {
                "found": True,
                "roiBox": [ROI_X1, ROI_Y1, ROI_X2, ROI_Y2],
                "beforeAfterImage": "artifacts/watermark-before-after.png",
            },
        }
        OUT_MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        print(f"Wrote {OUT_MANIFEST}")


if __name__ == "__main__":
    main()

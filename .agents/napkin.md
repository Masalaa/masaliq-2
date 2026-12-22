# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-22] Source video has Veo sparkle + text watermark**
   Do instead: never modify `video/Spice_product_reveal_commercial_bf4a1589_1080p.mp4`; remove the bottom-right Veo icon/text in ROI `[1796, 964, 1906, 1076]` via `scripts/extract-frames.py` (preserving occluding dark spice pods and replacing frame 189 flicker with frame 188) and keep `artifacts/watermark-before-after.png`.
2. **[2026-12-22] Use short-GOP 1080p MP4 (< 6 MB) instead of compressed WebP frames**
   Do instead: intra-frame WebP at < 6 MB looks soft/jaggy mid-scroll on this high-grain clip. Ship `public/hero/masaliq-hero-1080.mp4` (`1920x1080`, `24 fps`, `-g 12 -bf 0`, `+faststart`, `5.56 MB`) + `poster-start.webp` (`151 KB`) = `5.71 MB` total active delivery.
3. **[2026-12-22] Avoid CPU/RAM spikes on this machine**
   Do instead: keep frame processing sequential with `ffmpeg -threads 2`, avoid `libsvtav1` / multi-core fan-out.
4. **[2026-12-22] Verify in Microsoft Edge instead of Chrome**
   Do instead: run `python scripts/verify_site.py` (serves HTTP 206 Range requests, uses `channel="msedge"`, requires `BypassSandbox: true` on Windows due to named pipes).

## Shell & Command Reliability
1. **[2026-12-22] Windows PowerShell 5.1 shell rules**
   Do instead: use `;` instead of `&&`, use `python` instead of `python3`, and use `npx.cmd` when invoking npm CLIs. Use `-fps_mode vfr` (not `-vsync`) on ffmpeg 9.

## Domain Behavior Guardrails
1. **[2026-12-22] No invented brand facts**
   Do instead: keep all copy in `src/content/siteContent.ts` and mark Products, About, and Contact details as explicit placeholders with zero invented prices, claims, addresses, or testimonials.
2. **[2026-12-22] Full-bleed laptop hero framing**
   Do instead: use `object-fit: cover; object-position: 50% 0%;` on laptop/desktop (`>= 11/10` aspect) so there are zero dark sidebars and the top gold emblem (`y=58`) stays clear of the `44px` navbar; use `object-fit: contain` on portrait phones (`max-aspect-ratio: 11/10`). Coalesce `<video>` seeks via `!video.seeking` + `seeked` chaining inside `rAF`.

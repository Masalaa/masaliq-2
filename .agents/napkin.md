# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-22] Source video has a baked-in bottom-right delogo smear**
   Do instead: never modify `masala_4k60.mp4`; repair the rectangle `[3404, 1716, 3578, 1898]` during frame extraction in `scripts/extract-frames.py` and keep `artifacts/watermark-before-after.png`.
2. **[2026-12-22] Static ending starts at 8.5 s**
   Do instead: trim extracted frames to `0.00 s .. 8.50 s` (171 frames at 20 fps) and verify against `public/frames/manifest.json`.

## Shell & Command Reliability
1. **[2026-12-22] Windows PowerShell 5.1 shell rules**
   Do instead: use `;` instead of `&&`, use `python` instead of `python3`, and use `npx.cmd` when invoking npm CLIs.

## Domain Behavior Guardrails
1. **[2026-12-22] No invented brand facts**
   Do instead: keep all copy in `src/content/siteContent.ts` and mark Products, About, and Contact details as explicit placeholders with zero invented prices, claims, addresses, or testimonials.
2. **[2026-12-22] Scroll animation constraints**
   Do instead: use Canvas 2D with `ImageBitmap` LRU (~30 decoded frames), passive scroll listener + `rAF`, zero React state updates per scroll event, `prefers-reduced-motion` static final frame, and no video scrubbing element or scroll-hijacking library.

## User Directives
1. **[2026-12-22] Keep deliverables self-contained**
   Do instead: package source, frames, and built `dist` into `masaliq-site.zip`, preserve `masala_4k60.mp4` unchanged, and include Cloudflare Pages headers + deployment steps in `README.md`.

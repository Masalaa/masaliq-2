# MASALIQ — Scroll-Driven Landing Page

A lightweight, production-ready React + Vite + Canvas 2D scroll-driven landing page for **MASALIQ**, built from `masala_4k60.mp4` without a video element for scrubbing, Rust/WebAssembly, or scroll-hijacking libraries.

## Stack & Architecture

- **React 19 + TypeScript + Vite 6**
- **Plain CSS** (`src/styles/main.css`)
- **Canvas 2D scroll player** (`src/components/ScrollHero.tsx`)
  - 400vh scroll container with a sticky full-viewport canvas (`100dvh`).
  - Time-based exponential smoothing inside `requestAnimationFrame`.
  - Passive scroll & resize listeners; zero React state updates per scroll event.
  - `"contain"` image fitting with edge blending into `#0f1712` so no packet or logo is cut off.
  - Respects `devicePixelRatio` without upscaling past the selected frame's native width.
  - Pauses the loop automatically via `IntersectionObserver` when scrolled off-screen.
- **Progressive frame loader** (`src/lib/frameLoader.ts`)
  - Immediate poster draw (`0000.webp`) so the canvas is never blank.
  - Loads endpoints, then every 8th frame, 4th, 2nd, and remaining frames (capped at 6 parallel requests, prioritizing frames near the current scroll position).
  - Keeps up to ~30 decoded `ImageBitmap`s near the playhead and calls `.close()` on evicted bitmaps.
  - Retries failed requests twice; falls back to the nearest loaded frame if a frame is missing.
  - On `Save-Data` or slow connections (`slow-2g`, `2g`, `3g`), caps width at `1280px` (or smaller) and stops loading at every 4th frame.
- **Reduced motion**: Under `prefers-reduced-motion: reduce`, renders the settled final frame as a static `<img>` and shows the navigation bar and sections immediately.
- **Single content file**: All editable text lives in `src/content/siteContent.ts`.

## Local Development

```bash
npm install
npm run dev
```

Build and preview production output:

```bash
npm run build
npm run preview
```

## Re-extracting Frames

The pre-extracted frame sets are already committed in `public/frames/`. To regenerate them from `masala_4k60.mp4` (requires `ffmpeg`, `ffprobe`, Python 3, `numpy`, and `Pillow`):

```bash
npm run extract-frames
```

`scripts/extract-frames.py`:
- Leaves `masala_4k60.mp4` untouched.
- Trims the static ending at **8.5 s** (171 frames at 20 fps: `0000.webp`–`0170.webp`).
- Repairs a pre-existing baked-in rectangular `delogo` smear on the bottom-right marble countertop before downscaling (before/after saved to `artifacts/watermark-before-after.png`).
- Encodes WebP quality `75` via `ffmpeg` (`libwebp`) at widths `1920`, `1280`, and `768`, and writes `public/frames/manifest.json`.

## Editing Content

Edit **`src/content/siteContent.ts`** — every string on the site (page title, meta description, nav labels, hero aria/alt text, products, about copy, contact details, form labels, and footer) is stored there.

All **Products**, **About**, and **Contact** details are currently marked as `[Placeholder: ...]`. No prices, weights, claims, addresses, or testimonials have been invented. The contact form is a client-side preview only and must be wired to a real form service or backend endpoint before launch.

## Deploying to Cloudflare Pages

### Option 1: Git Integration (recommended)
1. Push this project to a GitHub/GitLab repository (ensure `public/frames/` is included).
2. In the **Cloudflare Dashboard**, open **Workers & Pages → Create → Pages → Connect to Git**.
3. Configure the build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Deploy. Cloudflare Pages automatically applies `public/_headers` (copied into `dist/_headers`).

### Option 2: Direct Upload (CLI)
```bash
npm run build
npx wrangler pages deploy dist --project-name masaliq
```

### Long-Term Caching Headers (`public/_headers`)

Included in both `public/_headers` and `dist/_headers`:

```text
/frames/*
  Cache-Control: public, max-age=31536000, immutable
  X-Content-Type-Options: nosniff

/frames/manifest.json
  Cache-Control: public, max-age=300, must-revalidate
  X-Content-Type-Options: nosniff

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
```

> If you ever replace the frame sequence in-place, either version the frame folder path (e.g., `/frames/v2/{width}/{index}.webp`) or purge the Cloudflare cache so returning visitors receive the updated frames immediately.

## Deliverables

- `masaliq-site.zip` — Source code, `public/frames/`, `dist/`, `scripts/`, `artifacts/`, and `README.md`.
- `masala_4k60.mp4` — Original source video, copied unchanged.
- `artifacts/watermark-before-after.png` — Zoomed before/after proof of the marble countertop smear repair.

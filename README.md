# MASALIQ — Scroll-Driven Landing Page

A lightweight, production-ready React + Vite + Canvas 2D scroll-driven landing page for **MASALIQ**, built from `masala_4k60.mp4` without a video element for scrubbing, Rust/WebAssembly, or scroll-hijacking libraries.

## Stack & Architecture

- **React 19 + TypeScript + Vite 6**
- **Plain CSS** (`src/styles/main.css`)
- **Scroll-driven 1080p `<video>` hero** (`src/components/ScrollHero.tsx`)
  - 400vh scroll container with a sticky full-viewport video (`100dvh`).
  - Full-bleed `object-fit: cover` (`object-position: 50% 0%`) on laptop/desktop screens (zero dark sidebars, top gold emblem kept clear of the navbar); `object-fit: contain` on portrait phones so all five pouches remain uncropped.
  - Watermark-free **1920×1080, 24 fps, 192-frame**, B-frame-free short-GOP (`-g 12 -bf 0`) H.264 MP4 (`5.56 MB`) + instant `1920×1080` WebP start poster (`151 KB`) = **`5.71 MB` total active delivery (< 6 MB)**.
  - Frame-rate-independent exponential smoothing inside `requestAnimationFrame` with seek coalescing (`!video.seeking` + `seeked` chaining), passive scroll & resize listeners, and zero React state updates per scroll event.
  - Pauses the loop automatically via `IntersectionObserver` when scrolled off-screen.
- **Reduced motion**: Under `prefers-reduced-motion: reduce`, renders the settled final frame (`public/hero/poster-end.webp`) as a static `<img>` and shows the navigation bar and sections immediately.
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

The pre-extracted frame sets are already committed in `public/frames/`. To regenerate them from `video/Spice_product_reveal_commercial_bf4a1589_1080p.mp4` (requires `ffmpeg`, `ffprobe`, Python 3, `numpy`, and `Pillow`):

```bash
npm run extract-frames
```

`scripts/extract-frames.py`:
- Leaves the source video untouched.
- Removes the bottom-right Veo sparkle star and `"Veo"` wordmark across all **192** frames using a connected-component mask, harmonic illumination fill, adjacent dark-stone micro-grain, and dark-pod occluder preservation (before/after saved to `artifacts/watermark-before-after.png`).
- Replaces the slight frame-189 dark flicker with frame 188.
- Runs gently (sequential Python + `ffmpeg -threads 2`) to keep CPU/RAM usage low.
- Encodes **`public/hero/masaliq-hero-1080.mp4`** (`1920×1080`, `24 fps`, `-g 12 -bf 0`, `5.56 MB`), **`public/hero/poster-start.webp`** (`151 KB`), **`public/hero/poster-end.webp`** (`205 KB`, reduced motion), and **`public/hero/manifest.json`**.

## Verification (Microsoft Edge)

```bash
python scripts/verify_site.py
```

Tests `dist/` (with HTTP Range request support) in headless Microsoft Edge across `1366×650`, `1440×900`, `1920×918`, `1920×1080`, and `390×844` (full-bleed cover fit, native 1920×1080 mid-scroll pause screenshots, FPS, refresh, resize, contact form preview, reduced motion, and `< 6 MB` media budget).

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

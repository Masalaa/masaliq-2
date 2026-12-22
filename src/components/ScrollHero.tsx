import { useEffect, useRef, type MutableRefObject } from 'react';
import { SITE_CONTENT } from '../content/siteContent';
import {
  FALLBACK_MANIFEST,
  formatFrameUrl,
  getNetworkConditions,
  loadManifest,
  pickFrameWidth,
  type FrameManifest,
} from '../lib/frameConfig';
import { FrameLoader } from '../lib/frameLoader';

const BG_HEX = '#0f1712';
const BG_RGB = '15, 23, 18';
const NAV_REVEAL_PROGRESS = 0.92;
const DESKTOP_NAV_SAFE_TOP = 44;
const SMOOTH_LAMBDA = 11; // Time-based exponential damping rate (per second)

interface ScrollHeroProps {
  reducedMotion: boolean;
  onNavVisibilityChange: (visible: boolean) => void;
  onBelowHeroChange: (below: boolean) => void;
}

interface EdgeBlendCache {
  key: string;
  drawX: number;
  drawY: number;
  dW: number;
  dH: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  fadeX: number;
  fadeY: number;
  left?: CanvasGradient;
  right?: CanvasGradient;
  top?: CanvasGradient;
  bottom?: CanvasGradient;
  corner?: CanvasGradient;
}

function getEdgeBlendCache(
  ctx: CanvasRenderingContext2D,
  prev: EdgeBlendCache | null,
  canvasW: number,
  canvasH: number,
  cssW: number,
  cssH: number,
  imgW: number,
  imgH: number,
  safeTopCss: number,
): EdgeBlendCache {
  const key = `${canvasW}:${canvasH}:${cssW}:${cssH}:${imgW}:${imgH}:${safeTopCss}`;
  if (prev && prev.key === key) return prev;

  const scaleX = canvasW / Math.max(1, cssW);
  const scaleY = canvasH / Math.max(1, cssH);

  const availTop = safeTopCss * scaleY;
  const availH = Math.max(1, canvasH - availTop);
  const imgAspect = imgW / Math.max(1, imgH);
  const boxAspect = canvasW / availH;

  let drawW: number;
  let drawH: number;
  if (imgAspect > boxAspect) {
    drawW = canvasW;
    drawH = drawW / imgAspect;
  } else {
    drawH = availH;
    drawW = drawH * imgAspect;
  }

  // Never upscale past the source frame's native pixel dimensions
  if (drawW > imgW) {
    drawW = imgW;
    drawH = drawW / imgAspect;
  }
  if (drawH > imgH) {
    drawH = imgH;
    drawW = drawH * imgAspect;
  }

  const drawX = Math.round((canvasW - drawW) * 0.5);
  const drawY = Math.round(availTop + (availH - drawH) * 0.5);
  const dW = Math.round(drawW);
  const dH = Math.round(drawH);

  const padLeft = drawX;
  const padRight = canvasW - (drawX + dW);
  const padTop = drawY;
  const padBottom = canvasH - (drawY + dH);

  const fadeX = Math.max(24 * scaleX, dW * 0.085);
  const fadeY = Math.max(18 * scaleY, dH * (padTop > 40 * scaleY ? 0.14 : 0.075));

  const cache: EdgeBlendCache = {
    key,
    drawX,
    drawY,
    dW,
    dH,
    padLeft,
    padRight,
    padTop,
    padBottom,
    fadeX,
    fadeY,
  };

  if (padLeft > 1) {
    const g = ctx.createLinearGradient(drawX, 0, drawX + fadeX, 0);
    g.addColorStop(0, `rgba(${BG_RGB}, 1)`);
    g.addColorStop(0.5, `rgba(${BG_RGB}, 0.45)`);
    g.addColorStop(1, `rgba(${BG_RGB}, 0)`);
    cache.left = g;
  }

  if (padRight > 1) {
    const g = ctx.createLinearGradient(drawX + dW, 0, drawX + dW - fadeX, 0);
    g.addColorStop(0, `rgba(${BG_RGB}, 1)`);
    g.addColorStop(0.5, `rgba(${BG_RGB}, 0.55)`);
    g.addColorStop(1, `rgba(${BG_RGB}, 0)`);
    cache.right = g;
  }

  if (padTop > 1) {
    const g = ctx.createLinearGradient(0, drawY, 0, drawY + fadeY);
    g.addColorStop(0, `rgba(${BG_RGB}, 1)`);
    g.addColorStop(0.55, `rgba(${BG_RGB}, 0.4)`);
    g.addColorStop(1, `rgba(${BG_RGB}, 0)`);
    cache.top = g;
  }

  if (padBottom > 1) {
    const g = ctx.createLinearGradient(0, drawY + dH, 0, drawY + dH - fadeY);
    g.addColorStop(0, `rgba(${BG_RGB}, 1)`);
    g.addColorStop(0.5, `rgba(${BG_RGB}, 0.42)`);
    g.addColorStop(1, `rgba(${BG_RGB}, 0)`);
    cache.bottom = g;
  }

  if (padRight > 1 || padTop > 1) {
    const cx = drawX + dW;
    const cy = drawY;
    const r = Math.max(dW, dH) * 0.22;
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    cg.addColorStop(0, `rgba(${BG_RGB}, 0.55)`);
    cg.addColorStop(1, `rgba(${BG_RGB}, 0)`);
    cache.corner = cg;
  }

  return cache;
}

function drawContainedFrame(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  blend: EdgeBlendCache,
  bitmap: ImageBitmap,
): void {
  const { drawX, drawY, dW, dH, fadeX, fadeY } = blend;

  ctx.fillStyle = BG_HEX;
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, drawX, drawY, dW, dH);

  if (blend.left) {
    ctx.fillStyle = blend.left;
    ctx.fillRect(drawX - 1, drawY - 1, fadeX + 1, dH + 2);
  }
  if (blend.right) {
    ctx.fillStyle = blend.right;
    ctx.fillRect(drawX + dW - fadeX, drawY - 1, fadeX + 1, dH + 2);
  }
  if (blend.top) {
    ctx.fillStyle = blend.top;
    ctx.fillRect(drawX - 1, drawY - 1, dW + 2, fadeY + 1);
  }
  if (blend.bottom) {
    ctx.fillStyle = blend.bottom;
    ctx.fillRect(drawX - 1, drawY + dH - fadeY, dW + 2, fadeY + 1);
  }
  if (blend.corner) {
    ctx.fillStyle = blend.corner;
    ctx.fillRect(drawX, drawY, dW, dH);
  }
}

export function ScrollHero({
  reducedMotion,
  onNavVisibilityChange,
  onBelowHeroChange,
}: ScrollHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const promptRef = useRef<HTMLDivElement | null>(null);

  const navVisibleRef = useRef<boolean>(reducedMotion);
  const belowHeroRef = useRef<boolean>(false);
  const onNavRef = useRef(onNavVisibilityChange) as MutableRefObject<
    (visible: boolean) => void
  >;
  const onBelowRef = useRef(onBelowHeroChange) as MutableRefObject<
    (below: boolean) => void
  >;

  onNavRef.current = onNavVisibilityChange;
  onBelowRef.current = onBelowHeroChange;

  useEffect(() => {
    if (reducedMotion) {
      if (!navVisibleRef.current) {
        navVisibleRef.current = true;
        onNavRef.current(true);
      }
      return;
    }

    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let manifest: FrameManifest = FALLBACK_MANIFEST;
    let loader: FrameLoader | null = null;
    let disposed = false;
    let rafId: number | null = null;
    let lastTimestamp = 0;

    // All animation state kept strictly in closure refs (no React re-renders per scroll)
    let cssW = window.innerWidth;
    let cssH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let safeTopCss = cssW > 768 ? DESKTOP_NAV_SAFE_TOP : 0;

    let targetProgress = 0;
    let smoothProgress = 0;
    let lastDrawnFrameKey = '';
    let lastDrawnSizeKey = '';
    let heroVisible = true;
    let hasPaintedOnce = false;
    let blendCache: EdgeBlendCache | null = null;

    const getScrollProgress = (): { progress: number; below: boolean } => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const traveled = -rect.top;
      const progress = Math.max(0, Math.min(1, traveled / scrollable));
      const below = traveled >= scrollable + 12;
      return { progress, below };
    };

    const syncChromeState = (progress: number, below: boolean) => {
      const shouldShowNav = progress >= NAV_REVEAL_PROGRESS || below;
      if (shouldShowNav !== navVisibleRef.current) {
        navVisibleRef.current = shouldShowNav;
        onNavRef.current(shouldShowNav);
      }
      if (below !== belowHeroRef.current) {
        belowHeroRef.current = below;
        onBelowRef.current(below);
      }
      if (promptRef.current) {
        const promptOpacity = progress < 0.04 ? 1 : Math.max(0, 1 - (progress - 0.04) / 0.1);
        promptRef.current.style.opacity = String(promptOpacity);
        promptRef.current.style.visibility = promptOpacity > 0.01 ? 'visible' : 'hidden';
      }
    };

    const resizeCanvas = () => {
      const stageRect = canvas.getBoundingClientRect();
      cssW = Math.max(1, Math.round(stageRect.width || window.innerWidth));
      cssH = Math.max(1, Math.round(stageRect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      safeTopCss = cssW > 768 ? DESKTOP_NAV_SAFE_TOP : 0;

      const net = getNetworkConditions();
      const chosenWidth = pickFrameWidth(
        cssW,
        cssH - safeTopCss,
        dpr,
        manifest,
        net,
      );

      // Keep canvas backing size matched to DPR without exceeding the selected frame width
      const aspect = manifest.aspectRatio || 16 / 9;
      const containCssW = Math.min(cssW, (cssH - safeTopCss) * aspect);
      const maxDprForSource = containCssW > 0 ? chosenWidth / containCssW : dpr;
      const effectiveDpr = Math.max(1, Math.min(dpr, maxDprForSource));

      const backingW = Math.round(cssW * effectiveDpr);
      const backingH = Math.round(cssH * effectiveDpr);

      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      if (loader && loader.currentWidth !== chosenWidth) {
        loader.setWidth(chosenWidth);
      }

      lastDrawnSizeKey = '';
      drawCurrent(true);
    };

    const drawCurrent = (force = false) => {
      if (!loader) return;
      const maxIdx = Math.max(0, loader.frameCount - 1);
      const targetIdx = Math.max(0, Math.min(maxIdx, Math.round(smoothProgress * maxIdx)));
      const source = loader.getBestFrame(targetIdx);
      if (!source) return;

      const frameKey = `${source.width}:${source.index}`;
      const sizeKey = `${canvas.width}x${canvas.height}:${safeTopCss}`;
      if (!force && frameKey === lastDrawnFrameKey && sizeKey === lastDrawnSizeKey) {
        return;
      }

      blendCache = getEdgeBlendCache(
        ctx,
        blendCache,
        canvas.width,
        canvas.height,
        cssW,
        cssH,
        source.bitmap.width,
        source.bitmap.height,
        safeTopCss,
      );
      drawContainedFrame(ctx, canvas.width, canvas.height, blendCache, source.bitmap);
      lastDrawnFrameKey = frameKey;
      lastDrawnSizeKey = sizeKey;
      hasPaintedOnce = true;
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = 0;
    };

    const tick = (now: number) => {
      rafId = null;
      if (disposed || !heroVisible) return;

      if (lastTimestamp === 0) lastTimestamp = now;
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const delta = targetProgress - smoothProgress;
      const factor = 1 - Math.exp(-SMOOTH_LAMBDA * dt);

      if (Math.abs(delta) < 0.0005) {
        smoothProgress = targetProgress;
      } else {
        smoothProgress += delta * factor;
      }

      const maxIdx = Math.max(0, manifest.frameCount - 1);
      const focusIdx = Math.round(targetProgress * maxIdx);
      loader?.setFocusIndex(focusIdx);
      drawCurrent(false);

      if (Math.abs(targetProgress - smoothProgress) >= 0.0005) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastTimestamp = 0;
      }
    };

    const scheduleTick = () => {
      if (disposed || !heroVisible || rafId !== null) return;
      rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const { progress, below } = getScrollProgress();
      targetProgress = progress;
      syncChromeState(progress, below);
      if (heroVisible || !hasPaintedOnce) {
        scheduleTick();
      }
    };

    // Draw the very first poster immediately using an ImageBitmap before manifest returns
    const initialScroll = getScrollProgress();
    targetProgress = initialScroll.progress;
    smoothProgress = initialScroll.progress;
    syncChromeState(initialScroll.progress, initialScroll.below);

    const net = getNetworkConditions();
    const initialWidth = pickFrameWidth(
      window.innerWidth,
      window.innerHeight - (window.innerWidth > 768 ? DESKTOP_NAV_SAFE_TOP : 0),
      Math.min(window.devicePixelRatio || 1, 2),
      manifest,
      net,
    );

    const posterAbort = new AbortController();
    fetch(formatFrameUrl(manifest, initialWidth, 0), { signal: posterAbort.signal })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => (blob ? createImageBitmap(blob) : null))
      .then((bmp) => {
        if (!bmp || disposed || hasPaintedOnce) {
          bmp?.close();
          return;
        }
        const rect = canvas.getBoundingClientRect();
        cssW = Math.max(1, Math.round(rect.width || window.innerWidth));
        cssH = Math.max(1, Math.round(rect.height || window.innerHeight));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        safeTopCss = cssW > 768 ? DESKTOP_NAV_SAFE_TOP : 0;
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        blendCache = getEdgeBlendCache(
          ctx,
          blendCache,
          canvas.width,
          canvas.height,
          cssW,
          cssH,
          bmp.width,
          bmp.height,
          safeTopCss,
        );
        drawContainedFrame(ctx, canvas.width, canvas.height, blendCache, bmp);
        bmp.close();
        hasPaintedOnce = true;
      })
      .catch(() => {
        // Poster fetch fallback is handled by FrameLoader
      });

    // Load manifest & start progressive frame loader
    const manifestAbort = new AbortController();
    loadManifest(manifestAbort.signal).then((loaded) => {
      if (disposed) return;
      manifest = loaded;
      const latestScroll = getScrollProgress();
      targetProgress = latestScroll.progress;
      smoothProgress = latestScroll.progress;
      syncChromeState(latestScroll.progress, latestScroll.below);

      const width = pickFrameWidth(
        cssW,
        cssH - safeTopCss,
        Math.min(window.devicePixelRatio || 1, 2),
        manifest,
        getNetworkConditions(),
      );

      const initialFocus = Math.round(
        latestScroll.progress * Math.max(0, manifest.frameCount - 1),
      );

      loader = new FrameLoader({
        manifest,
        width,
        network: getNetworkConditions(),
        initialFocusIndex: initialFocus,
        onFrameReady: (readyIndex) => {
          if (disposed) return;
          const maxIdx = Math.max(0, manifest.frameCount - 1);
          const wantedIdx = Math.round(smoothProgress * maxIdx);
          // Redraw immediately when a closer frame finishes decoding
          if (
            !hasPaintedOnce ||
            readyIndex === wantedIdx ||
            Math.abs(readyIndex - wantedIdx) <= 8
          ) {
            drawCurrent(true);
          }
        },
      });

      resizeCanvas();
      scheduleTick();
    });

    // Pause animation loop while hero is scrolled off-screen
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          heroVisible = entry.isIntersecting;
          if (!heroVisible) {
            stopLoop();
          } else {
            const s = getScrollProgress();
            targetProgress = s.progress;
            syncChromeState(s.progress, s.below);
            drawCurrent(false);
            scheduleTick();
          }
        }
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(section);

    const onResize = () => {
      resizeCanvas();
      const s = getScrollProgress();
      targetProgress = s.progress;
      syncChromeState(s.progress, s.below);
      scheduleTick();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      disposed = true;
      posterAbort.abort();
      manifestAbort.abort();
      stopLoop();
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      loader?.destroy();
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <section id="home" className="hero-static" aria-label={SITE_CONTENT.accessibility.heroHeading}>
        <h1 className="visually-hidden">{SITE_CONTENT.accessibility.heroHeading}</h1>
        <div className="hero-static__frame">
          <img
            src="/frames/1280/0170.webp"
            srcSet="/frames/768/0170.webp 768w, /frames/1280/0170.webp 1280w, /frames/1920/0170.webp 1920w"
            sizes="(max-width: 768px) 100vw, 1920px"
            alt={SITE_CONTENT.accessibility.reducedMotionAlt}
            className="hero-static__img"
            width={1280}
            height={720}
            fetchPriority="high"
          />
        </div>
        <p className="hero-static__note">{SITE_CONTENT.hero.reducedMotionNote}</p>
      </section>
    );
  }

  return (
    <section
      id="home"
      ref={sectionRef}
      className="scroll-hero"
      aria-label={SITE_CONTENT.accessibility.heroHeading}
    >
      <h1 className="visually-hidden">{SITE_CONTENT.accessibility.heroHeading}</h1>
      <div className="scroll-hero__sticky">
        <canvas
          ref={canvasRef}
          className="scroll-hero__canvas"
          role="img"
          aria-label={SITE_CONTENT.accessibility.canvasAriaLabel}
        />
        <div ref={promptRef} className="scroll-hero__prompt" aria-hidden="true">
          <span>{SITE_CONTENT.hero.scrollPrompt}</span>
          <span className="scroll-hero__chevron" />
        </div>
      </div>
    </section>
  );
}

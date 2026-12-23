import { useEffect, useRef, type MutableRefObject } from 'react';
import { SITE_CONTENT } from '../content/siteContent';

const VIDEO_SRC = '/hero/masaliq-hero-1080.mp4';
const POSTER_START = '/hero/poster-start.webp';
const POSTER_END = '/hero/poster-end.webp';

const NAV_REVEAL_PROGRESS = 0.92;
const SMOOTH_LAMBDA = 11; // Time-based exponential damping rate (per second)
const SEEK_EPSILON_SEC = 0.012; // Avoid redundant seeks inside the same ~half-frame

interface ScrollHeroProps {
  reducedMotion?: boolean;
  onNavVisibilityChange?: (visible: boolean) => void;
  onBelowHeroChange?: (below: boolean) => void;
}

export function ScrollHero({
  reducedMotion = false,
  onNavVisibilityChange,
  onBelowHeroChange,
}: ScrollHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const promptRef = useRef<HTMLDivElement | null>(null);

  const navVisibleRef = useRef<boolean>(reducedMotion);
  const belowHeroRef = useRef<boolean>(false);
  const onNavRef = useRef(onNavVisibilityChange) as MutableRefObject<
    ((visible: boolean) => void) | undefined
  >;
  const onBelowRef = useRef(onBelowHeroChange) as MutableRefObject<
    ((below: boolean) => void) | undefined
  >;

  onNavRef.current = onNavVisibilityChange;
  onBelowRef.current = onBelowHeroChange;

  useEffect(() => {
    if (reducedMotion) {
      if (!navVisibleRef.current) {
        navVisibleRef.current = true;
        onNavRef.current?.(true);
      }
      return;
    }

    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    let disposed = false;
    let rafId: number | null = null;
    let lastTimestamp = 0;
    let heroVisible = true;
    let duration = 0;

    let targetProgress = 0;
    let smoothProgress = 0;
    let desiredTime: number | null = null;

    // Reserve 2 viewports after video finishes (300vh): Page 2 overlaps smoothly only once video hits 100%
    const getScrollProgress = (): { progress: number; below: boolean } => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight * 2);
      const traveled = -rect.top;
      const progress = Math.max(0, Math.min(1, traveled / scrollable));
      const below = traveled >= scrollable + 12;
      return { progress, below };
    };

    const syncChromeState = (progress: number, below: boolean) => {
      const shouldShowNav = progress >= NAV_REVEAL_PROGRESS || below;
      if (shouldShowNav !== navVisibleRef.current) {
        navVisibleRef.current = shouldShowNav;
        onNavRef.current?.(shouldShowNav);
      }
      if (below !== belowHeroRef.current) {
        belowHeroRef.current = below;
        onBelowRef.current?.(below);
      }
      if (promptRef.current) {
        const promptOpacity =
          progress < 0.04 ? 1 : Math.max(0, 1 - (progress - 0.04) / 0.1);
        promptRef.current.style.opacity = String(promptOpacity);
        promptRef.current.style.visibility =
          promptOpacity > 0.01 ? 'visible' : 'hidden';
      }
    };

    const applySeek = (timeSec: number) => {
      if (disposed || duration <= 0) return;
      const maxTime = Math.max(0, duration - 0.02);
      const clamped = Math.max(0, Math.min(maxTime, timeSec));
      desiredTime = clamped;

      if (video.seeking) return;
      if (Math.abs(video.currentTime - clamped) < SEEK_EPSILON_SEC) return;

      // Use fastSeek only never — exact currentTime gives crisp frame-accurate pauses
      try {
        video.currentTime = clamped;
      } catch {
        // Metadata may still be initializing
      }
    };

    const onSeeked = () => {
      if (disposed || desiredTime === null || video.seeking) return;
      if (Math.abs(video.currentTime - desiredTime) >= SEEK_EPSILON_SEC) {
        try {
          video.currentTime = desiredTime;
        } catch {
          // Ignore transient seek errors
        }
      }
    };

    const onMetadata = () => {
      if (disposed) return;
      duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const s = getScrollProgress();
      targetProgress = s.progress;
      smoothProgress = s.progress;
      syncChromeState(s.progress, s.below);
      if (duration > 0) {
        applySeek(smoothProgress * Math.max(0, duration - 0.02));
      }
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

      if (duration > 0) {
        applySeek(smoothProgress * Math.max(0, duration - 0.02));
      }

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
      scheduleTick();
    };

    const onResize = () => {
      const s = getScrollProgress();
      targetProgress = s.progress;
      syncChromeState(s.progress, s.below);
      scheduleTick();
    };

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
            scheduleTick();
          }
        }
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(section);

    // Ensure initial chrome state is correct immediately on mount / refresh
    const initial = getScrollProgress();
    targetProgress = initial.progress;
    smoothProgress = initial.progress;
    syncChromeState(initial.progress, initial.below);

    if (video.readyState >= 1) {
      onMetadata();
    }

    // Gentle prime so Edge keeps the hardware video decoder warm on first scroll
    video.pause();

    video.addEventListener('loadedmetadata', onMetadata);
    video.addEventListener('seeked', onSeeked);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      disposed = true;
      stopLoop();
      observer.disconnect();
      video.removeEventListener('loadedmetadata', onMetadata);
      video.removeEventListener('seeked', onSeeked);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <section
        id="home"
        className="hero-static"
        aria-label={SITE_CONTENT.accessibility.heroHeading}
      >
        <h1 className="visually-hidden">
          {SITE_CONTENT.accessibility.heroHeading}
        </h1>
        <div className="hero-static__frame">
          <img
            src={POSTER_END}
            alt={SITE_CONTENT.accessibility.reducedMotionAlt}
            className="hero-static__img"
            width={1920}
            height={1080}
            fetchPriority="high"
          />
        </div>
        <p className="hero-static__note">
          {SITE_CONTENT.hero.reducedMotionNote}
        </p>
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
      <h1 className="visually-hidden">
        {SITE_CONTENT.accessibility.heroHeading}
      </h1>
      <div className="scroll-hero__sticky">
        <video
          ref={videoRef}
          className="scroll-hero__media"
          src={VIDEO_SRC}
          poster={POSTER_START}
          preload="auto"
          muted
          playsInline
          disableRemotePlayback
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

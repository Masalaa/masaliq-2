import { useEffect, useId, useRef, useState } from 'react';

interface PerchItem {
  id: string;
  src: string;
  alt: string;
  recipe: string;
  spice: string;
  /** Percentage positions relative to the giant MASALIQ wordmark box */
  left: string;
  top: string;
  size: string;
  rotate: number;
  floatDelay: string;
  href: string;
}

const PERCHED_SPICES: PerchItem[] = [
  {
    id: 'cinnamon',
    src: '/spices/garam-masala/spice-1.webp',
    alt: 'Ceylon Cinnamon sticks',
    spice: 'Ceylon Cinnamon',
    recipe: 'Biryani & Spiced Chai',
    left: '6%',
    top: '-18%',
    size: 'clamp(56px, 8.2vw, 122px)',
    rotate: -14,
    floatDelay: '0s',
    href: '#products',
  },
  {
    id: 'turmeric',
    src: '/spices/turmeric/spice-1.webp',
    alt: 'Raw Alleppey Turmeric root',
    spice: 'Alleppey Turmeric',
    recipe: 'Golden Milk & Dal Tadka',
    left: '23%',
    top: '-22%',
    size: 'clamp(52px, 7.6vw, 112px)',
    rotate: 8,
    floatDelay: '0.6s',
    href: '#products',
  },
  {
    id: 'star-anise',
    src: '/spices/garam-masala/spice-2.webp',
    alt: 'Whole Star Anise',
    spice: 'Star Anise',
    recipe: 'Slow-Simmered Curries',
    left: '41%',
    top: '-24%',
    size: 'clamp(48px, 6.8vw, 102px)',
    rotate: 16,
    floatDelay: '1.1s',
    href: '#products',
  },
  {
    id: 'chilli',
    src: '/spices/chilli/spice-1.webp',
    alt: 'Whole Dried Red Chillies',
    spice: 'Kashmiri Chillies',
    recipe: 'Rogan Josh & Tandoori',
    left: '58%',
    top: '-20%',
    size: 'clamp(54px, 7.8vw, 116px)',
    rotate: -10,
    floatDelay: '0.4s',
    href: '#products',
  },
  {
    id: 'coriander',
    src: '/spices/coriander/spice-1.webp',
    alt: 'Roasted Coriander Seeds',
    spice: 'Coriander Seeds',
    recipe: 'Fresh Sabzi & Chutneys',
    left: '74%',
    top: '-16%',
    size: 'clamp(46px, 6.6vw, 98px)',
    rotate: 12,
    floatDelay: '1.5s',
    href: '#products',
  },
  {
    id: 'cardamom',
    src: '/spices/cardamom/spice-1.webp',
    alt: 'Idukki Green Cardamom Pods',
    spice: 'Green Cardamom',
    recipe: 'Masala Chai & Kheer',
    left: '89%',
    top: '-20%',
    size: 'clamp(50px, 7.2vw, 106px)',
    rotate: -8,
    floatDelay: '0.9s',
    href: '#products',
  },
];

function MiniLotus() {
  const gradId = useId();
  return (
    <svg viewBox="0 0 64 44" width="28" height="19" aria-hidden="true">
      <path
        d="M32 3c5 11 7 19 0 30-7-11-5-19 0-30zM16 14c9 3 14 9 15 19-10-1-15-8-15-19zm32 0c0 11-5 18-15 19 1-10 6-16 15-19zM5 27c8-1 16 2 24 8-10 2-18-1-24-8zm54 0c-6 7-14 10-24 8 8-6 16-9 24-8z"
        fill={`url(#${gradId})`}
      />
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F3DC9E" />
          <stop offset="55%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C23" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Delicate hand-drawn golden spice & recipe line doodles drifting softly */
function RecipeDoodles() {
  return (
    <div className="mf-doodles" aria-hidden="true">
      {/* Mortar & Pestle sketch */}
      <svg className="mf-doodle mf-doodle--mortar" viewBox="0 0 80 80" fill="none">
        <path
          d="M16 40c2 18 12 26 24 26s22-8 24-26H16Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M48 39 62 16c2-3-2-6-5-3L40 39"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M26 66h28"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {/* Simmering aroma steam curls */}
      <svg className="mf-doodle mf-doodle--steam" viewBox="0 0 70 70" fill="none">
        <path
          d="M22 52c-6-8 6-14 0-22-4-6 2-10 4-14M36 56c-6-9 6-16 0-25-4-6 2-11 4-15M50 50c-5-8 5-13 0-21"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Hand-drawn star anise outline */}
      <svg className="mf-doodle mf-doodle--anise" viewBox="0 0 64 64" fill="none">
        <path
          d="M32 8 36 25 53 20 40 32 53 44 36 39 32 56 28 39 11 44 24 32 11 20 28 25Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="32" r="3" stroke="currentColor" strokeWidth="1.4" />
      </svg>

      {/* Floating spice spoon sketch */}
      <svg className="mf-doodle mf-doodle--spoon" viewBox="0 0 90 40" fill="none">
        <ellipse cx="22" cy="20" rx="14" ry="8" stroke="currentColor" strokeWidth="1.5" />
        <path d="M36 20h44" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function MasalaFooter() {
  const footerRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [activeTip, setActiveTip] = useState<string | null>(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      ref={footerRef}
      className={`masala-footer${revealed ? ' is-revealed' : ''}`}
      aria-label="MASALIQ Footer"
    >
      <RecipeDoodles />

      <div className="page-container mf-inner">
        {/* Top Row: Tagline + Pill CTAs | Navigation Columns */}
        <div className="mf-top">
          <div className="mf-brand-col mf-reveal" style={{ '--d': '0ms' } as React.CSSProperties}>
            <a href="#home" className="mf-brand-lockup" aria-label="MASALIQ home">
              <MiniLotus />
              <span>MASALIQ</span>
            </a>
            <p className="mf-tagline">
              Single-origin Indian spices sourced directly from Kerala estates and tailored for US culinary brands, foodservice, and specialty importers.
            </p>
            <div className="mf-ctas">
              <a href="#enquire" className="btn-gold mf-cta-btn">
                Enquire to Order &rarr;
              </a>
              <a href="#supply" className="btn-outline-gold mf-cta-btn">
                Supply Specifications
              </a>
            </div>
          </div>

          <div className="mf-cols mf-reveal" style={{ '--d': '120ms' } as React.CSSProperties}>
            <div className="mf-col">
              <p className="mf-col__title">Explore</p>
              <a href="#home">Home</a>
              <a href="#products">Spices</a>
              <a href="#kerala-to-us">Kerala Source</a>
              <a href="#supply">Supply</a>
              <a href="#process">Process</a>
            </div>

            <div className="mf-col">
              <p className="mf-col__title">Signature Spices</p>
              <a href="#products">Garam Masala</a>
              <a href="#products">Turmeric Powder</a>
              <a href="#products">Chilli Powder</a>
              <a href="#products">Coriander Powder</a>
              <a href="#products">Green Cardamom</a>
            </div>

            <div className="mf-col">
              <p className="mf-col__title">Export Desk</p>
              <a href="mailto:export@masaliqspices.com">export@masaliqspices.com</a>
              <span>Kerala &rarr; US Direct Supply</span>
              <span>Mon&ndash;Fri, 9 AM &ndash; 6 PM EST</span>
              <span className="mf-col__highlight">24-Hour Quote Response</span>
            </div>
          </div>
        </div>

        {/* Centerpiece Giant Wordmark with Perched Masala Spices & Recipe Hints */}
        <div className="mf-stage mf-reveal" style={{ '--d': '220ms' } as React.CSSProperties}>
          <div className="mf-wordmark-wrap">
            <div className="mf-wordmark" aria-hidden="true">
              MASALIQ
            </div>

            <div className="mf-perches">
              {PERCHED_SPICES.map((item, idx) => {
                const isActive = activeTip === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    className={`mf-perch${isActive ? ' is-active' : ''}`}
                    style={
                      {
                        left: item.left,
                        top: item.top,
                        width: item.size,
                        '--rot': `${item.rotate}deg`,
                        '--float-delay': item.floatDelay,
                        '--perch-d': `${280 + idx * 70}ms`,
                      } as React.CSSProperties
                    }
                    aria-label={`${item.spice} — great for ${item.recipe}`}
                    onMouseEnter={() => setActiveTip(item.id)}
                    onMouseLeave={() => setActiveTip(null)}
                    onFocus={() => setActiveTip(item.id)}
                    onBlur={() => setActiveTip(null)}
                  >
                    <img src={item.src} alt={item.alt} loading="lazy" />
                    <span className="mf-perch__tip">
                      <strong>{item.spice}</strong>
                      <em>{item.recipe}</em>
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          <p className="mf-stage__hint" aria-hidden="true">
            Hover any spice above for its classic recipe pairing
          </p>
        </div>

        {/* Bottom Utility Bar */}
        <div className="mf-bottom mf-reveal" style={{ '--d': '340ms' } as React.CSSProperties}>
          <p className="mf-bottom__copy">
            &copy; 2026 MASALIQ Spices. All rights reserved.
          </p>
          <p className="mf-bottom__origin">
            Small-Batch Roasted in Kerala &bull; Distributed Across the US
          </p>
          <button
            type="button"
            className="mf-top-btn"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
          >
            Back to top &uarr;
          </button>
        </div>
      </div>
    </footer>
  );
}

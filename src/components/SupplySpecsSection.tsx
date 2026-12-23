import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SpecItem {
  num: string;
  label: string;
  description: string;
  glow: string;
}

const SPECS: SpecItem[] = [
  {
    num: '01',
    label: 'FORMATS',
    description:
      'Whole raw botanicals, crushed flakes, or cold-ground powders milled to custom US mesh sizes.',
    glow: '#C98A2E',
  },
  {
    num: '02',
    label: 'GRADES',
    description:
      'Export Grade-A lots selected for high essential-oil content, vibrant natural color, and verified purity.',
    glow: '#E8A317',
  },
  {
    num: '03',
    label: 'PACK SIZES',
    description:
      'US retail-ready stand-up pouches, foodservice packs, and 10 kg / 25 kg multi-wall export bags.',
    glow: '#B5281C',
  },
  {
    num: '04',
    label: 'MINIMUM ORDER',
    description:
      'Flexible trial lots for testing through full container loads (LCL & FCL) with direct port delivery.',
    glow: '#A88446',
  },
  {
    num: '05',
    label: 'PRIVATE LABELLING',
    description:
      'Custom signature blending, contract packing, and bespoke US retail packaging under your brand.',
    glow: '#2E7D4F',
  },
];

export function SupplySpecsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const visualImgRef = useRef<HTMLImageElement | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  const [activeIdx, setActiveIdx] = useState<number>(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();

    // Desktop >= 900px: pinned showcase scrubbing through 01 -> 05
    mm.add('(min-width: 900px)', () => {
      const st = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=220%',
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleY(${Math.max(0.08, p)})`;
          }
          if (visualImgRef.current) {
            const sc = 0.96 + p * 0.1;
            const rot = -2 + p * 4;
            visualImgRef.current.style.transform = `scale(${sc.toFixed(4)}) rotate(${rot.toFixed(3)}deg)`;
          }
          const idx = Math.min(SPECS.length - 1, Math.floor(p * SPECS.length));
          setActiveIdx((prev) => (prev === idx ? prev : idx));
        },
      });
      triggerRef.current = st;

      return () => {
        triggerRef.current = null;
        st.kill();
      };
    });

    // Mobile < 900px: subtle unpinned parallax on macro visual
    mm.add('(max-width: 899px)', () => {
      if (!visualImgRef.current) return;
      gsap.fromTo(
        visualImgRef.current,
        { yPercent: -6, scale: 0.98 },
        {
          yPercent: 6,
          scale: 1.04,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  const handleSelectSpec = (idx: number) => {
    setActiveIdx(idx);
    const st = triggerRef.current;
    if (st && window.innerWidth >= 900) {
      const targetProgress = (idx + 0.5) / SPECS.length;
      const y = st.start + (st.end - st.start) * targetProgress;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const activeGlow = SPECS[activeIdx].glow;

  const handleEnquireClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById('enquire');
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="supply"
      ref={sectionRef}
      className="supply-section"
      aria-labelledby="supply-heading"
      style={{ '--supply-glow': activeGlow } as React.CSSProperties}
    >
      <div className="trade-container supply-inner">
        <header className="supply-header">
          <p className="trade-eyebrow">Direct India-to-US Supply</p>
          <h2 id="supply-heading" className="trade-heading">
            Tailored Supply Specifications
          </h2>
        </header>

        <div className="supply-grid">
          {/* Left: Vertical Illuminated Spec Rail (NO boxy cards) */}
          <div className="supply-rail-col">
            <div className="supply-rail">
              <div className="supply-rail__track" aria-hidden="true">
                <span
                  ref={progressBarRef}
                  className="supply-rail__progress"
                />
              </div>

              <ol className="supply-list">
                {SPECS.map((spec, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <li
                      key={spec.num}
                      className={`supply-item${isActive ? ' is-active' : ''}`}
                    >
                      <button
                        type="button"
                        className="supply-item__btn"
                        aria-expanded={isActive}
                        onClick={() => handleSelectSpec(idx)}
                      >
                        <span className="supply-item__num">{spec.num}</span>
                        <span className="supply-item__label">{spec.label}</span>
                      </button>
                      <div className="supply-item__desc-wrap">
                        <p className="supply-item__desc">{spec.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <a
              href="#enquire"
              className="supply-spec-link"
              onClick={handleEnquireClick}
            >
              Enquire for Spec Sheet &rarr;
            </a>
          </div>

          {/* Right: Borderless Macro Visual Seamlessly Blended Into #0F1311 */}
          <div className="supply-visual">
            <div className="supply-visual__glow" aria-hidden="true" />
            <div className="supply-visual__mask">
              <img
                ref={visualImgRef}
                src="/images/supply-spices-dark.webp"
                alt="Macro arrangement of turmeric powder, red chilli powder, garam masala, cinnamon sticks, star anise, and green cardamom pods on obsidian slate"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
